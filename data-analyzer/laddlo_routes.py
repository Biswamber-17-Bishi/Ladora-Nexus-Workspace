"""Laddlo API router: analytics, ML, merge, workflows, reports and ask.

Mounted at ``/api/laddlo`` by ``app.py``. Every route is owner-scoped and
intended to be reached through the Express gateway, which supplies the
authenticated user id and the optional internal shared secret.
"""

from __future__ import annotations

import json
import uuid
from pathlib import Path

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from services import (
    cleaning_service,
    gemini_client,
    ladora_service,
    laddlo_analytics,
    laddlo_merge,
    laddlo_ml,
    laddlo_report,
    laddlo_visuals,
)
from services.laddlo_security import require_laddlo_access
from services.query_service import ask_dataset

router = APIRouter(prefix="/api/laddlo", tags=["laddlo"])

BASE_DIR = Path(__file__).resolve().parent.parent
REPORT_DIR = BASE_DIR / "uploads" / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)


# ==========================================
# Request models
# ==========================================

class AnalysisRequest(BaseModel):
    groupBy: str | None = None
    metric: str | None = None
    aggregation: str = "mean"
    method: str = "pearson"


class VisualizeRequest(BaseModel):
    type: str = "bar"
    x: str | None = None
    y: str | None = None
    aggregation: str = "sum"
    bins: int | None = 20


class InsightsRequest(BaseModel):
    explain: bool = False


class AskRequest(BaseModel):
    question: str


class MLPrepareRequest(BaseModel):
    target: str | None = None
    features: list[str] | None = None
    problem: str = "auto"
    testSize: float = 0.2
    scale: bool = True
    handleMissing: str = "median"
    seed: int = 42


class MLTrainRequest(MLPrepareRequest):
    confirm: bool = False
    algorithm: str | None = None
    k: int = 3


class MergeRequest(BaseModel):
    datasetIds: list[str] = Field(min_length=2)
    mode: str = "join"
    how: str = "inner"
    leftKey: str | list[str] | None = None
    rightKey: str | list[str] | None = None
    axis: str = "rows"
    dropDuplicates: bool = False
    name: str | None = None
    previewOnly: bool = False


class WorkflowRequest(BaseModel):
    operations: list[dict] | None = None
    instruction: str | None = None
    explanation: str | None = None


# ==========================================
# Helpers
# ==========================================

def _owner_or_401(owner: str | None) -> str:
    if not owner:
        raise HTTPException(status_code=401, detail="Sign in to use Laddlo.")

    return owner


def _load(dataset_id: str, owner: str | None) -> dict:
    owner = _owner_or_401(owner)

    try:
        record = cleaning_service.get_dataset(dataset_id, owner)
    except cleaning_service.CleaningError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error

    # Laddlo only exposes datasets created for an authenticated owner. Legacy
    # owner-less uploads remain available to the original Data Analyzer.
    if record.get("owner") != owner:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    return record


def _frame(record: dict) -> pd.DataFrame:
    try:
        return cleaning_service.read_dataframe(record)
    except cleaning_service.CleaningError as error:
        raise HTTPException(status_code=410, detail=str(error)) from error


def _serialize_dataset(record: dict) -> dict:
    try:
        dataframe = cleaning_service.read_dataframe(record)
    except cleaning_service.CleaningError:
        dataframe = None

    profile = record.get("profile") or {}

    return {
        "id": record["id"],
        "originalName": record.get("originalName"),
        "extension": record.get("extension"),
        "kind": record.get("kind"),
        "note": record.get("note"),
        "extraction": record.get("extraction") or {},
        "rows": int(dataframe.shape[0]) if dataframe is not None else record.get("rows", 0),
        "columns": int(dataframe.shape[1]) if dataframe is not None else len(record.get("columns") or []),
        "columnNames": [str(column) for column in dataframe.columns] if dataframe is not None else record.get("columns") or [],
        "columnTypes": profile.get("columnTypes") or {},
        "createdAt": record.get("createdAt"),
        "updatedAt": record.get("updatedAt"),
        "hasText": bool(record.get("sourceTextPath")),
        "profile": profile,
        "preview": cleaning_service.records_to_json(dataframe, 15) if dataframe is not None else [],
        "history": record.get("history") or [],
    }


def _trim(value, depth: int = 0):
    """Bound nested prompt payloads so the AI context stays small."""

    if depth > 5:
        return "…"

    if isinstance(value, dict):
        return {str(key): _trim(item, depth + 1) for key, item in list(value.items())[:24]}

    if isinstance(value, list):
        return [_trim(item, depth + 1) for item in value[:12]]

    if isinstance(value, str):
        return value[:600]

    return value


def _ai_text(prompt: str, fallback: str, *, temperature: float = 0.3) -> tuple[str, str]:
    """Return (text, source); never fail the endpoint if Gemini is offline."""

    if not gemini_client.is_configured():
        return fallback, "computed"

    try:
        text = gemini_client.generate_text(
            prompt,
            system_instruction=(
                "You explain data-analysis results. Use only the numbers and "
                "findings in the supplied JSON. Never invent values, never claim "
                "causation from correlation, and keep the answer concise."
            ),
            temperature=temperature,
        ).strip()
    except Exception:  # noqa: BLE001
        return fallback, "computed"

    if not text:
        return fallback, "computed"

    return text, "computed+ai"


def _compact_analysis(dataframe: pd.DataFrame) -> dict:
    analysis = laddlo_analytics.analyze_dataset(dataframe)
    analysis["statistics"] = analysis.get("statistics", [])[:15]
    analysis["categorical"] = analysis.get("categorical", [])[:6]

    correlation = analysis.get("correlation") or {}
    columns = correlation.get("columns") or []

    if columns:
        pairs = []

        for row in range(len(columns)):
            for column in range(row + 1, len(columns)):
                value = correlation["matrix"][row][column]

                if value is not None and abs(value) >= 0.5:
                    pairs.append(
                        {
                            "left": columns[row],
                            "right": columns[column],
                            "correlation": value,
                        }
                    )

        analysis["correlation"] = {"pairs": pairs[:12]}

    return analysis


# ==========================================
# Datasets
# ==========================================

@router.get("/datasets")
async def list_datasets(
    owner: str | None = Depends(require_laddlo_access),
):
    owner = _owner_or_401(owner)
    datasets = await run_in_threadpool(cleaning_service.list_datasets, owner)

    return {"success": True, "datasets": datasets}


@router.get("/datasets/{dataset_id}")
async def get_dataset(
    dataset_id: str,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    payload = await run_in_threadpool(_serialize_dataset, record)

    return {"success": True, "dataset": payload}


@router.get("/datasets/{dataset_id}/rows")
async def get_rows(
    dataset_id: str,
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=25, ge=5, le=200),
    search: str = Query(default=""),
    sortBy: str | None = Query(default=None),
    sortDir: str = Query(default="asc"),
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)

    try:
        rows = await run_in_threadpool(
            cleaning_service.preview_rows,
            record,
            page=page,
            page_size=pageSize,
            search=search,
            sort_by=sortBy,
            sort_dir=sortDir,
        )
    except cleaning_service.CleaningError as error:
        raise HTTPException(status_code=410, detail=str(error)) from error

    return {"success": True, **rows}


@router.post("/datasets/{dataset_id}/analysis")
async def analyze(
    dataset_id: str,
    request: AnalysisRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)

    result = await run_in_threadpool(
        laddlo_analytics.analyze_dataset,
        dataframe,
        request.model_dump(),
    )
    insights = await run_in_threadpool(
        laddlo_analytics.build_insights,
        dataframe,
        record.get("profile") or {},
    )

    return {"success": True, "analysis": result, "insights": insights}


@router.post("/datasets/{dataset_id}/visualize")
async def visualize(
    dataset_id: str,
    request: VisualizeRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)

    try:
        chart = await run_in_threadpool(
            laddlo_visuals.build_visualization,
            dataframe,
            request.model_dump(),
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    return {"success": True, "chart": chart}


@router.post("/datasets/{dataset_id}/insights")
async def insights(
    dataset_id: str,
    request: InsightsRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)
    result = await run_in_threadpool(
        laddlo_analytics.build_insights,
        dataframe,
        record.get("profile") or {},
    )
    narrative = None
    source = "computed"

    if request.explain:
        fallback = laddlo_report.default_ai_summary(record.get("profile") or {}, result)
        prompt = (
            "DATASET PROFILE\n"
            + json.dumps(_trim(record.get("profile") or {}), ensure_ascii=False)
            + "\n\nCOMPUTED INSIGHTS\n"
            + json.dumps(_trim(result), ensure_ascii=False)
            + "\n\nWrite a short executive summary (3-5 sentences) for a business "
            "reader. Mention the strongest finding and the most important caveat."
        )
        narrative, source = await run_in_threadpool(_ai_text, prompt, fallback)

    return {
        "success": True,
        **result,
        "narrative": narrative,
        "source": source,
    }


@router.post("/datasets/{dataset_id}/ask")
async def ask(
    dataset_id: str,
    request: AskRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)
    question = (request.question or "").strip()

    if not question:
        raise HTTPException(status_code=400, detail="Ask Laddlo a question first.")

    computed = None
    computed_error = None

    try:
        computed = await run_in_threadpool(ask_dataset, dataframe, question)
    except Exception as error:  # noqa: BLE001
        computed_error = str(error)

    analysis = await run_in_threadpool(_compact_analysis, dataframe)
    fallback = (
        (computed or {}).get("answer")
        or "I could not compute a direct answer for that phrasing. "
        "Try naming a column and asking for its average, total, ranking, "
        "distribution, correlation or missing values."
    )

    prompt = (
        "USER QUESTION\n"
        f"{question}\n\n"
        "COMPUTED RESULT (already calculated with pandas — trust these numbers)\n"
        + json.dumps(_trim(computed or {"error": computed_error}), ensure_ascii=False)
        + "\n\nCOMPUTED DATASET CONTEXT\n"
        + json.dumps(_trim(analysis), ensure_ascii=False)
        + "\n\nAnswer the question using only the supplied computed values. If the "
        "exact answer is not present, explain which analysis would compute it. "
        "Do not invent numbers. Keep it under 180 words."
    )
    answer, source = await run_in_threadpool(_ai_text, prompt, fallback)

    return {
        "success": True,
        "answer": answer,
        "computed": computed,
        "answerType": (computed or {}).get("type"),
        "source": source,
    }


# ==========================================
# ML preparation
# ==========================================

@router.post("/datasets/{dataset_id}/ml/prepare")
async def ml_prepare(
    dataset_id: str,
    request: MLPrepareRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)

    try:
        result = await run_in_threadpool(laddlo_ml.prepare, dataframe, request.model_dump())
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    return {"success": True, "preparation": result}


@router.post("/datasets/{dataset_id}/ml/train")
async def ml_train(
    dataset_id: str,
    request: MLTrainRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)

    try:
        result = await run_in_threadpool(laddlo_ml.train, dataframe, request.model_dump())
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    return {"success": True, "training": result}


# ==========================================
# Merge
# ==========================================

@router.post("/datasets/merge")
async def merge(
    request: MergeRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    owner = _owner_or_401(owner)
    frames: list[tuple[str, pd.DataFrame]] = []

    for dataset_id in request.datasetIds:
        record = _load(dataset_id, owner)
        dataframe = await run_in_threadpool(_frame, record)
        label = str(record.get("originalName") or dataset_id)
        frames.append((label, dataframe))

    try:
        result = await run_in_threadpool(
            laddlo_merge.merge_datasets,
            frames,
            request.model_dump(),
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    if request.previewOnly:
        return {
            "success": True,
            "preview": result["summary"],
            "dataset": None,
        }

    merged: pd.DataFrame = result["dataframe"]
    name = (request.name or "merged-dataset").strip() or "merged-dataset"

    if not name.lower().endswith(".csv"):
        name = f"{name}.csv"

    record = await run_in_threadpool(
        cleaning_service.create_dataset,
        dataframe=merged,
        original_name=name,
        extension=".csv",
        kind="merged",
        note=f"Merged {len(frames)} datasets ({request.mode}).",
        extraction={},
        source_text=None,
        source_path=None,
        owner=owner,
    )
    record = await run_in_threadpool(
        cleaning_service.append_history,
        record,
        {
            "instruction": f"Merged {len(frames)} datasets",
            "explanation": result["summary"].get("note"),
            "operations": [],
            "appliedAt": cleaning_service.now_iso(),
            "rowsBefore": sum(result["summary"].get("rowsBefore") or []),
            "rowsAfter": result["summary"].get("rowsAfter"),
            "steps": 1,
            "source": "merge",
            "datasetIds": request.datasetIds,
        },
    )

    return {
        "success": True,
        "merge": result["summary"],
        "dataset": await run_in_threadpool(_serialize_dataset, record),
    }


# ==========================================
# Workflow
# ==========================================

def _step_statuses(operations: list[dict], results: list[dict], warnings: list[str]) -> list[dict]:
    statuses: dict[int, dict] = {}
    labels = cleaning_service.OPERATION_LABELS

    for index, operation in enumerate(operations, start=1):
        name = str(operation.get("op") or operation.get("operation") or "").strip()
        statuses[index] = {
            "step": index,
            "op": name,
            "label": labels.get(name, name or "Unknown step"),
            "status": "pending",
            "note": None,
        }

    for result in results:
        step = int(result.get("step") or 0)

        if step in statuses:
            statuses[step].update(
                {
                    "status": "success",
                    "note": result.get("note"),
                    "rowsAfter": result.get("rowsAfter"),
                    "rowsChanged": result.get("rowsChanged"),
                }
            )

    for warning in warnings:
        text = str(warning)

        if not text.lower().startswith("step "):
            continue

        try:
            step = int(text.split(" ", 2)[1].rstrip(":"))
        except (IndexError, ValueError):
            continue

        if step in statuses and statuses[step]["status"] != "success":
            statuses[step]["status"] = "failed"
            statuses[step]["note"] = text

    return [statuses[index] for index in sorted(statuses)]


@router.post("/datasets/{dataset_id}/workflow")
async def workflow(
    dataset_id: str,
    request: WorkflowRequest,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)
    explanation = (request.explanation or "").strip()
    warnings: list[str] = []
    operations = request.operations or []

    if not operations and request.instruction:
        plan = await run_in_threadpool(
            ladora_service.plan_cleaning,
            record,
            dataframe,
            request.instruction,
        )
        operations = plan.get("operations") or []
        explanation = plan.get("explanation") or explanation
        warnings = plan.get("warnings") or []

    if not operations:
        raise HTTPException(status_code=400, detail="Add at least one workflow step.")

    try:
        outcome = await run_in_threadpool(
            cleaning_service.apply_operations,
            dataframe,
            operations,
        )
    except cleaning_service.CleaningError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    cleaned: pd.DataFrame = outcome["dataframe"]
    results = outcome["results"]
    warnings = [*warnings, *outcome["warnings"]]

    if not results:
        raise HTTPException(
            status_code=400,
            detail="None of the workflow steps could be applied safely. "
            + (" ".join(warnings) if warnings else ""),
        )

    before_profile = record.get("profile") or {}
    rows_before = int(dataframe.shape[0])

    try:
        snapshot_path = cleaning_service.create_snapshot(record, dataframe)
    except Exception:  # noqa: BLE001 - undo is best-effort
        snapshot_path = None

    record = await run_in_threadpool(cleaning_service.save_cleaned_dataframe, record, cleaned)
    record = await run_in_threadpool(
        cleaning_service.append_history,
        record,
        {
            "instruction": request.instruction or explanation or f"{len(operations)}-step workflow",
            "explanation": explanation,
            "operations": operations,
            "results": results,
            "warnings": warnings,
            "appliedAt": cleaning_service.now_iso(),
            "rowsBefore": rows_before,
            "rowsAfter": int(cleaned.shape[0]),
            "steps": len(results),
            "qualityBefore": before_profile.get("qualityScore"),
            "qualityAfter": (record.get("profile") or {}).get("qualityScore"),
            "source": "workflow",
            "snapshotPath": snapshot_path,
        },
    )

    return {
        "success": True,
        "explanation": explanation,
        "results": results,
        "warnings": warnings,
        "steps": _step_statuses(operations, results, warnings),
        "before": {"rows": rows_before, "columns": int(dataframe.shape[1])},
        "after": {"rows": int(cleaned.shape[0]), "columns": int(cleaned.shape[1])},
        "dataset": await run_in_threadpool(_serialize_dataset, record),
    }


@router.post("/datasets/{dataset_id}/undo")
async def undo_last_step(
    dataset_id: str,
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    history = list(record.get("history") or [])

    if not history:
        raise HTTPException(status_code=400, detail="There is no cleaning step to undo.")

    last = history[-1]
    snapshot = str(last.get("snapshotPath") or "").strip()

    if not snapshot:
        raise HTTPException(
            status_code=400,
            detail="This step predates undo snapshots. Use “Restore original” instead.",
        )

    path = Path(snapshot).resolve()
    root = cleaning_service.SNAPSHOT_DIR.resolve()

    if root not in path.parents:
        raise HTTPException(status_code=400, detail="Snapshot path is invalid.")

    if not path.exists():
        raise HTTPException(status_code=410, detail="The undo snapshot has expired.")

    try:
        dataframe = await run_in_threadpool(pd.read_csv, path, low_memory=False)
    except Exception as error:  # noqa: BLE001
        raise HTTPException(status_code=410, detail=f"Could not read the undo snapshot: {error}") from error

    record = await run_in_threadpool(cleaning_service.save_cleaned_dataframe, record, dataframe)
    record = await run_in_threadpool(
        cleaning_service.save_record,
        {**record, "history": history[:-1]},
    )

    return {
        "success": True,
        "undone": {
            "instruction": last.get("instruction"),
            "appliedAt": last.get("appliedAt"),
        },
        "dataset": await run_in_threadpool(_serialize_dataset, record),
    }


# ==========================================
# Reports and exports
# ==========================================
@router.get("/datasets/{dataset_id}/export")
async def export_dataset(
    dataset_id: str,
    format: str = Query(default="csv"),
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)
    fmt = str(format or "csv").lower()
    stem = Path(str(record.get("originalName") or "dataset")).stem
    safe = "".join(character for character in stem if character.isalnum() or character in {" ", "-", "_"}).strip() or "dataset"

    if fmt in {"csv", "text/csv"}:
        path = cleaning_service.absolute_path(record.get("tablePath"))

        if path is None or not path.exists():
            raise HTTPException(status_code=404, detail="Dataset file is missing.")

        return FileResponse(path, media_type="text/csv", filename=f"{safe}-cleaned.csv")

    if fmt in {"xlsx", "excel"}:
        target = REPORT_DIR / f"{dataset_id}-{uuid.uuid4().hex[:6]}.xlsx"
        await run_in_threadpool(dataframe.to_excel, target, index=False)
        return FileResponse(
            target,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            filename=f"{safe}-cleaned.xlsx",
        )

    if fmt == "json":
        target = REPORT_DIR / f"{dataset_id}-{uuid.uuid4().hex[:6]}.json"
        await run_in_threadpool(
            dataframe.to_json,
            target,
            orient="records",
            date_format="iso",
            force_ascii=False,
        )
        return FileResponse(target, media_type="application/json", filename=f"{safe}-cleaned.json")

    raise HTTPException(status_code=400, detail="Export format must be csv, xlsx or json.")


@router.get("/datasets/{dataset_id}/report")
async def report(
    dataset_id: str,
    format: str = Query(default="html"),
    explain: bool = Query(default=True),
    owner: str | None = Depends(require_laddlo_access),
):
    record = _load(dataset_id, owner)
    dataframe = await run_in_threadpool(_frame, record)
    analysis = await run_in_threadpool(laddlo_analytics.analyze_dataset, dataframe)
    insights = await run_in_threadpool(
        laddlo_analytics.build_insights,
        dataframe,
        record.get("profile") or {},
    )
    fallback = laddlo_report.default_ai_summary(record.get("profile") or {}, insights)
    ai_summary = fallback

    if explain:
        prompt = (
            "DATASET PROFILE\n"
            + json.dumps(_trim(record.get("profile") or {}), ensure_ascii=False)
            + "\n\nCOMPUTED STATISTICS (first rows)\n"
            + json.dumps(_trim(analysis.get("statistics", [])[:12]), ensure_ascii=False)
            + "\n\nCOMPUTED INSIGHTS\n"
            + json.dumps(_trim(insights), ensure_ascii=False)
            + "\n\nWrite a concise executive summary (3-6 sentences) for the report. "
            "Use only the supplied numbers; note that correlation is not causation."
        )
        ai_summary, _ = await run_in_threadpool(_ai_text, prompt, fallback)

    fmt = str(format or "html").lower()

    if fmt in {"json"}:
        payload = laddlo_report.build_payload(record, dataframe, analysis, insights)
        payload["aiSummary"] = ai_summary
        return payload

    if fmt in {"html", "htm"}:
        body = await run_in_threadpool(
            laddlo_report.build_html,
            record,
            dataframe,
            analysis,
            insights,
            ai_summary=ai_summary,
        )
        return HTMLResponse(body)

    if fmt in {"pdf"}:
        target = REPORT_DIR / f"{dataset_id}-{uuid.uuid4().hex[:6]}.pdf"
        await run_in_threadpool(
            laddlo_report.build_pdf,
            record,
            dataframe,
            analysis,
            insights,
            target,
            ai_summary=ai_summary,
        )
        return FileResponse(
            target,
            media_type="application/pdf",
            filename=laddlo_report.report_filename(record, "pdf"),
        )

    if fmt in {"xlsx", "excel"}:
        target = REPORT_DIR / f"{dataset_id}-{uuid.uuid4().hex[:6]}.xlsx"
        await run_in_threadpool(
            laddlo_report.build_excel,
            record,
            dataframe,
            analysis,
            insights,
            target,
        )
        return FileResponse(
            target,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            filename=laddlo_report.report_filename(record, "xlsx"),
        )

    raise HTTPException(status_code=400, detail="Report format must be html, pdf, xlsx or json.")
