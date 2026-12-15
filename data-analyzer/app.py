from pathlib import Path
import os
import shutil
import uuid

import pandas as pd

from fastapi import (
    Depends,
    FastAPI,
    File,
    HTTPException,
    UploadFile,
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from services.dataset_service import (
    get_dataset_preview,
    get_dataset_summary,
    load_dataset,
)

from services.analysis_service import analyze_dataset
from services.chart_service import generate_chart
from services.query_service import ask_dataset

from services import cleaning_service, gemini_client, ingest_service, ladora_service
from services.cleaning_service import CleaningError
from services.ingest_service import IngestionError
from services.laddlo_security import optional_owner
from laddlo_routes import router as laddlo_router


# ==========================================
# Application
# ==========================================

app = FastAPI(
    title="Ladora Nexus Data Analyzer",
    description="Python data analysis service for Ladora Nexus",
    version="1.0.0",
)

# Laddlo analytics, ML, merge, workflow and report endpoints.
app.include_router(laddlo_router)


# ==========================================
# CORS
# ==========================================

# Browser origins allowed to call this service. Local dev is allowed on any
# port for both localhost and 127.0.0.1 (browsers treat them as different
# origins, and Vite may pick another port). Extend via ALLOWED_ORIGINS,
# comma-separated, e.g. ALLOWED_ORIGINS=https://app.example.com
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

extra_origins = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=default_origins + extra_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# Directories
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "uploads"
GENERATED_DIR = BASE_DIR / "generated"

UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

GENERATED_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


# ==========================================
# Static Generated Files
# ==========================================

app.mount(
    "/generated",
    StaticFiles(directory=GENERATED_DIR),
    name="generated",
)


# ==========================================
# Allowed Dataset Files
# ==========================================

ALLOWED_EXTENSIONS = {
    ".csv",
    ".xlsx",
    ".xls",
}


# ==========================================
# Request Models
# ==========================================

class ChartRequest(BaseModel):
    datasetId: str
    chartType: str
    xColumn: str
    yColumn: str | None = None


class AskDataRequest(BaseModel):
    datasetId: str
    question: str


class VisualizationRequest(BaseModel):
    datasetId: str
    xColumn: str
    yColumn: str | None = None
    aggregation: str = "sum"


# ==========================================
# Helper Functions
# ==========================================

def find_dataset(dataset_id: str) -> Path:
    """
    Find an uploaded dataset using its UUID.
    """

    for extension in ALLOWED_EXTENSIONS:

        file_path = (
            UPLOAD_DIR
            / f"{dataset_id}{extension}"
        )

        if file_path.exists():
            return file_path

    raise HTTPException(
        status_code=404,
        detail="Dataset not found.",
    )


# ==========================================
# Root
# ==========================================

@app.get("/")
def root():

    return {
        "success": True,
        "application": "Ladora Nexus Data Analyzer",
        "message": (
            "Data Analyzer API is running successfully."
        ),
        "version": "1.0.0",
    }


# ==========================================
# Health Check
# ==========================================

@app.get("/health")
def health_check():

    return {
        "success": True,
        "status": "healthy",
        "ai": {
            "configured": gemini_client.is_configured(),
            "model": gemini_client.MODEL,
        },
        "cleaning": True,
    }


# ==========================================
# Upload + Analyze Dataset
# ==========================================

@app.post("/api/data/upload")
async def upload_dataset(
    file: UploadFile = File(...),
):

    saved_file_path = None

    try:

        # ----------------------------------
        # Validate Filename
        # ----------------------------------

        if not file.filename:

            raise HTTPException(
                status_code=400,
                detail="File name is missing.",
            )

        extension = Path(
            file.filename
        ).suffix.lower()

        # ----------------------------------
        # Validate Extension
        # ----------------------------------

        if extension not in ALLOWED_EXTENSIONS:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Unsupported file type. "
                    "Please upload CSV or Excel."
                ),
            )

        # ----------------------------------
        # Generate Dataset ID
        # ----------------------------------

        file_id = str(
            uuid.uuid4()
        )

        saved_filename = (
            f"{file_id}{extension}"
        )

        saved_file_path = (
            UPLOAD_DIR
            / saved_filename
        )

        # ----------------------------------
        # Save Uploaded File
        # ----------------------------------

        with saved_file_path.open(
            "wb"
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer,
            )

        # ----------------------------------
        # Load Dataset
        # ----------------------------------

        dataframe = load_dataset(
            str(saved_file_path)
        )

        # ----------------------------------
        # Dataset Summary
        # ----------------------------------

        summary = get_dataset_summary(
            dataframe
        )

        # ----------------------------------
        # Dataset Preview
        # ----------------------------------

        preview = get_dataset_preview(
            dataframe,
            limit=10,
        )

        # ----------------------------------
        # Dataset Analysis
        # ----------------------------------

        analysis = analyze_dataset(
            dataframe
        )

        # ----------------------------------
        # Response
        # ----------------------------------

        return {
            "success": True,

            "message": (
                "Dataset uploaded and "
                "analyzed successfully."
            ),

            "dataset": {
                "id": file_id,
                "originalName": file.filename,
                "storedName": saved_filename,
                "extension": extension,
            },

            "summary": summary,

            "preview": preview,

            "analysis": analysis,
        }

    except HTTPException:
        raise

    except ValueError as error:

        if (
            saved_file_path
            and saved_file_path.exists()
        ):
            saved_file_path.unlink()

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:

        print(
            "Dataset Upload Error:",
            error,
        )

        if (
            saved_file_path
            and saved_file_path.exists()
        ):
            saved_file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Failed to analyze dataset.",
        )

    finally:
        await file.close()


# ==========================================
# Visualization Data
# Uses ENTIRE Dataset
# ==========================================

@app.post("/api/data/visualize")
def visualize_dataset(
    request: VisualizationRequest,
):

    try:

        # ----------------------------------
        # Find Dataset
        # ----------------------------------

        dataset_path = find_dataset(
            request.datasetId
        )

        # ----------------------------------
        # Load Entire Dataset
        # ----------------------------------

        dataframe = load_dataset(
            str(dataset_path)
        )

        # ----------------------------------
        # Validate X Column
        # ----------------------------------

        if request.xColumn not in dataframe.columns:

            raise ValueError(
                f"Column '{request.xColumn}' does not exist."
            )

        aggregation = (
            request.aggregation
            .strip()
            .lower()
        )

        allowed_aggregations = {
            "sum",
            "average",
            "mean",
            "count",
            "min",
            "max",
        }

        if aggregation not in allowed_aggregations:

            raise ValueError(
                "Unsupported aggregation. "
                "Use sum, average, count, min or max."
            )

        # ----------------------------------
        # COUNT
        # Y Column is not required
        # ----------------------------------

        if aggregation == "count":

            grouped = (
                dataframe
                .groupby(
                    request.xColumn,
                    dropna=False,
                )
                .size()
                .reset_index(
                    name="value"
                )
            )

        else:

            # ------------------------------
            # Validate Y Column
            # ------------------------------

            if not request.yColumn:

                raise ValueError(
                    "Y-axis column is required "
                    "for this aggregation."
                )

            if request.yColumn not in dataframe.columns:

                raise ValueError(
                    f"Column '{request.yColumn}' "
                    "does not exist."
                )

            # ------------------------------
            # Convert Y to Numeric
            # ------------------------------

            working_dataframe = (
                dataframe[
                    [
                        request.xColumn,
                        request.yColumn,
                    ]
                ]
                .copy()
            )

            working_dataframe[
                request.yColumn
            ] = pd.to_numeric(
                working_dataframe[
                    request.yColumn
                ],
                errors="coerce",
            )

            working_dataframe = (
                working_dataframe.dropna(
                    subset=[
                        request.yColumn
                    ]
                )
            )

            if working_dataframe.empty:

                raise ValueError(
                    f"Column '{request.yColumn}' "
                    "does not contain usable numeric values."
                )

            # ------------------------------
            # Group Dataset
            # ------------------------------

            grouped_object = (
                working_dataframe
                .groupby(
                    request.xColumn,
                    dropna=False,
                )[
                    request.yColumn
                ]
            )

            if aggregation == "sum":

                grouped = (
                    grouped_object
                    .sum()
                    .reset_index(
                        name="value"
                    )
                )

            elif aggregation in {
                "average",
                "mean",
            }:

                grouped = (
                    grouped_object
                    .mean()
                    .reset_index(
                        name="value"
                    )
                )

            elif aggregation == "min":

                grouped = (
                    grouped_object
                    .min()
                    .reset_index(
                        name="value"
                    )
                )

            elif aggregation == "max":

                grouped = (
                    grouped_object
                    .max()
                    .reset_index(
                        name="value"
                    )
                )

        # ----------------------------------
        # Convert to Recharts Format
        # ----------------------------------

        visualization_data = []

        for _, row in grouped.iterrows():

            x_value = row[
                request.xColumn
            ]

            if pd.isna(x_value):
                x_value = "Missing"

            value = row["value"]

            if pd.isna(value):
                continue

            visualization_data.append(
                {
                    "name": str(x_value),
                    "value": float(value),
                }
            )

        if not visualization_data:

            raise ValueError(
                "No visualization data could be generated."
            )

        # ----------------------------------
        # Response
        # ----------------------------------

        return {
            "success": True,

            "message": (
                "Visualization data generated successfully."
            ),

            "datasetId": request.datasetId,

            "xColumn": request.xColumn,

            "yColumn": request.yColumn,

            "aggregation": (
                "average"
                if aggregation == "mean"
                else aggregation
            ),

            "totalRowsAnalyzed": int(
                len(dataframe)
            ),

            "data": visualization_data,
        }

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:

        print(
            "Visualization Error:",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to generate visualization data."
            ),
        )


# ==========================================
# Generate Static Chart
# Existing Endpoint
# ==========================================

@app.post("/api/data/chart")
def create_chart(
    request: ChartRequest,
):

    try:

        # ----------------------------------
        # Find Dataset
        # ----------------------------------

        dataset_path = find_dataset(
            request.datasetId
        )

        # ----------------------------------
        # Load Dataset
        # ----------------------------------

        dataframe = load_dataset(
            str(dataset_path)
        )

        # ----------------------------------
        # Generate Chart
        # ----------------------------------

        chart = generate_chart(
            dataframe=dataframe,
            chart_type=request.chartType,
            x_column=request.xColumn,
            y_column=request.yColumn,
            generated_dir=GENERATED_DIR,
        )

        # ----------------------------------
        # Build Browser URL
        # ----------------------------------

        chart["url"] = (
            f"http://127.0.0.1:8000"
            f"{chart['url']}"
        )

        return {
            "success": True,

            "message": (
                "Chart generated successfully."
            ),

            "chart": chart,
        }

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:

        print(
            "Chart Generation Error:",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to generate chart.",
        )


# ==========================================
# Ask Dataset
# ==========================================

@app.post("/api/data/ask")
def ask_data(
    request: AskDataRequest,
):

    try:

        # ----------------------------------
        # Find Dataset
        # ----------------------------------

        dataset_path = find_dataset(
            request.datasetId
        )

        # ----------------------------------
        # Load Dataset
        # ----------------------------------

        dataframe = load_dataset(
            str(dataset_path)
        )

        # ----------------------------------
        # Ask Question
        # ----------------------------------

        result = ask_dataset(
            dataframe=dataframe,
            question=request.question,
        )

        return {
            "success": True,
            "question": request.question,
            "result": result,
        }

    except HTTPException:
        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:

        print(
            "Dataset Query Error:",
            error,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to query dataset.",
        )
# ==========================================
# Data Cleaning Workspace
# ==========================================

CLEAN_MAX_DOCUMENT_BYTES = 50 * 1024 * 1024
CLEAN_MAX_VIDEO_BYTES = 200 * 1024 * 1024
CLEAN_PREVIEW_ROWS = 15


class CleanPlanRequest(BaseModel):
    datasetId: str
    instruction: str


class CleanApplyRequest(BaseModel):
    datasetId: str
    instruction: str | None = None
    operations: list[dict] | None = None
    explanation: str | None = None


class CleanChatRequest(BaseModel):
    datasetId: str
    message: str
    history: list[dict] | None = None
    language: str | None = None


def _public_dataset(
    record: dict,
    dataframe=None,
) -> dict:
    """Shape a dataset record for the browser (no filesystem paths)."""

    if dataframe is None:
        try:
            dataframe = cleaning_service.read_dataframe(record)
        except CleaningError:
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
        "columns": (
            int(dataframe.shape[1])
            if dataframe is not None
            else len(record.get("columns") or [])
        ),
        "columnNames": list(dataframe.columns) if dataframe is not None else record.get("columns", []),
        "createdAt": record.get("createdAt"),
        "updatedAt": record.get("updatedAt"),
        "hasText": bool(record.get("sourceTextPath")),
        "profile": profile,
        "preview": cleaning_service.records_to_json(dataframe, CLEAN_PREVIEW_ROWS)
        if dataframe is not None
        else [],
        "history": record.get("history") or [],
    }


async def _store_upload(
    file: UploadFile,
    destination: Path,
    max_bytes: int,
) -> int:
    size = 0
    too_large = False

    with destination.open("wb") as buffer:
        while True:
            chunk = await file.read(1024 * 1024)

            if not chunk:
                break

            size += len(chunk)

            if size > max_bytes:
                too_large = True
                break

            buffer.write(chunk)

    if too_large:
        destination.unlink(missing_ok=True)

        raise HTTPException(
            status_code=413,
            detail=(
                "This file is larger than the cleaning workspace "
                f"allows ({max_bytes // (1024 * 1024)} MB)."
            ),
        )

    return size


@app.post("/api/data/clean/upload")
async def upload_for_cleaning(
    file: UploadFile = File(...),
    owner: str | None = Depends(optional_owner),
):
    """Universal upload: spreadsheets, documents, images and video."""

    if not file.filename:
        raise HTTPException(status_code=400, detail="File name is missing.")

    extension = Path(file.filename).suffix.lower()

    if extension not in ingest_service.SUPPORTED_EXTENSIONS:
        supported = ", ".join(sorted(ingest_service.SUPPORTED_EXTENSIONS))

        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported file type “{extension or 'unknown'}”. "
                f"Supported: {supported}."
            ),
        )

    is_video = extension in ingest_service.VIDEO_EXTENSIONS
    max_bytes = CLEAN_MAX_VIDEO_BYTES if is_video else CLEAN_MAX_DOCUMENT_BYTES

    upload_id = str(uuid.uuid4())
    stored_path = UPLOAD_DIR / f"clean-{upload_id}{extension}"

    try:
        await _store_upload(file, stored_path, max_bytes)
    except HTTPException:
        raise
    except Exception as error:  # noqa: BLE001
        stored_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Could not store the upload: {error}",
        ) from error
    finally:
        await file.close()

    try:
        ingested = await run_in_threadpool(
            ingest_service.ingest_file,
            stored_path,
            file.filename,
            allow_ai=gemini_client.is_configured(),
        )
    except IngestionError as error:
        stored_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001
        stored_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Could not read this file: {error}",
        ) from error

    dataframe = ingested.get("dataframe")

    if dataframe is None:
        stored_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=422,
            detail=(
                "No structured rows could be extracted from this file, so "
                "there is nothing to clean. Try a file that contains a table, "
                "or upload the pages/slides as images."
            ),
        )

    try:
        record = await run_in_threadpool(
            cleaning_service.create_dataset,
            dataframe=dataframe,
            original_name=file.filename,
            extension=extension,
            kind=ingested.get("kind") or "tabular",
            note=ingested.get("note") or "",
            extraction=ingested.get("extraction") or {},
            source_text=ingested.get("text"),
            source_path=stored_path,
            owner=owner,
        )
    except Exception as error:  # noqa: BLE001
        stored_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Could not prepare this dataset: {error}",
        ) from error

    return {
        "success": True,
        "dataset": _public_dataset(record, dataframe),
    }


@app.post("/api/data/clean/plan")
async def plan_cleaning(
    request: CleanPlanRequest,
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            request.datasetId,
            owner,
        )
        dataframe = await run_in_threadpool(
            cleaning_service.read_dataframe,
            record,
        )
        plan = await run_in_threadpool(
            ladora_service.plan_cleaning,
            record,
            dataframe,
            request.instruction,
        )

        plan["labels"] = [
            cleaning_service.OPERATION_LABELS.get(
                str(operation.get("op") or ""),
                str(operation.get("op") or ""),
            )
            for operation in plan["operations"]
        ]

        return {
            "success": True,
            "plan": plan,
        }
    except CleaningError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001
        print("Cleaning plan error:", error)
        raise HTTPException(
            status_code=500,
            detail="Ladora could not build a cleaning plan.",
        ) from error


@app.post("/api/data/clean/apply")
async def apply_cleaning(
    request: CleanApplyRequest,
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            request.datasetId,
            owner,
        )
        dataframe = await run_in_threadpool(
            cleaning_service.read_dataframe,
            record,
        )

        explanation = (request.explanation or "").strip()

        if request.operations:
            operations = request.operations
            warnings = []
        elif request.instruction and request.instruction.strip():
            plan = await run_in_threadpool(
                ladora_service.plan_cleaning,
                record,
                dataframe,
                request.instruction,
            )
            operations = plan["operations"]
            explanation = plan.get("explanation") or explanation
            warnings = plan.get("warnings") or []
        else:
            raise CleaningError(
                "Provide an instruction or a cleaning plan to apply."
            )

        outcome = await run_in_threadpool(
            cleaning_service.apply_operations,
            dataframe,
            operations,
        )

        cleaned = outcome["dataframe"]
        results = outcome["results"]
        warnings = [*warnings, *outcome["warnings"]]

        if not results:
            raise CleaningError(
                "None of the planned steps could be applied safely. "
                + (" ".join(warnings) if warnings else "")
            )

        rows_before = int(dataframe.shape[0])
        columns_before = [str(column) for column in dataframe.columns]
        before_profile = record.get("profile") or {}

        try:
            snapshot_path = cleaning_service.create_snapshot(record, dataframe)
        except Exception:  # noqa: BLE001 - undo is best-effort, never block cleaning
            snapshot_path = None

        record = await run_in_threadpool(
            cleaning_service.save_cleaned_dataframe,
            record,
            cleaned,
        )
        record = await run_in_threadpool(
            cleaning_service.append_history,
            record,
            {
                "instruction": (request.instruction or explanation or "Cleaning step"),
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
                "source": "clean",
                "snapshotPath": snapshot_path,
            },
        )

        return {
            "success": True,
            "explanation": explanation,
            "results": results,
            "warnings": warnings,
            "before": {
                "rows": rows_before,
                "columns": len(columns_before),
            },
            "after": {
                "rows": int(cleaned.shape[0]),
                "columns": int(cleaned.shape[1]),
            },
            "dataset": _public_dataset(record, cleaned),
        }
    except CleaningError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001
        print("Cleaning apply error:", error)
        raise HTTPException(
            status_code=500,
            detail="The cleaning step could not be applied.",
        ) from error


@app.post("/api/data/clean/chat")
async def cleaning_chat(
    request: CleanChatRequest,
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            request.datasetId,
            owner,
        )
        dataframe = await run_in_threadpool(
            cleaning_service.read_dataframe,
            record,
        )
        reply = await run_in_threadpool(
            ladora_service.chat,
            record,
            dataframe,
            request.message,
            request.history or [],
            language=request.language,
        )

        return {
            "success": True,
            **reply,
        }
    except CleaningError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except Exception as error:  # noqa: BLE001
        print("Ladora chat error:", error)
        raise HTTPException(
            status_code=500,
            detail="Ladora could not answer right now.",
        ) from error


@app.get("/api/data/clean/{dataset_id}/download")
async def download_cleaned_dataset(
    dataset_id: str,
    format: str = "csv",
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            dataset_id,
            owner,
        )
    except CleaningError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error

    stem = Path(record.get("originalName") or "dataset").stem
    safe_stem = "".join(
        character
        for character in stem
        if character.isalnum() or character in {" ", "-", "_"}
    ).strip() or "dataset"

    if format.lower() in {"xlsx", "excel"}:
        dataframe = await run_in_threadpool(
            cleaning_service.read_dataframe,
            record,
        )
        target = cleaning_service.CLEAN_DIR / f"{dataset_id}.xlsx"

        try:
            await run_in_threadpool(dataframe.to_excel, target, index=False)
        except Exception as error:  # noqa: BLE001
            raise HTTPException(
                status_code=500,
                detail=f"Could not build the Excel file: {error}",
            ) from error

        return FileResponse(
            target,
            media_type=(
                "application/vnd.openxmlformats-officedocument."
                "spreadsheetml.sheet"
            ),
            filename=f"{safe_stem}-cleaned.xlsx",
        )

    path = cleaning_service.absolute_path(record.get("tablePath"))

    if path is None or not path.exists():
        raise HTTPException(status_code=404, detail="Dataset file is missing.")

    return FileResponse(
        path,
        media_type="text/csv",
        filename=f"{safe_stem}-cleaned.csv",
    )


@app.get("/api/data/clean/{dataset_id}")
async def get_cleaning_dataset(
    dataset_id: str,
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            dataset_id,
            owner,
        )

        return {
            "success": True,
            "dataset": _public_dataset(record),
        }
    except CleaningError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@app.post("/api/data/clean/{dataset_id}/reset")
async def reset_cleaning_dataset(
    dataset_id: str,
    owner: str | None = Depends(optional_owner),
):
    try:
        record = await run_in_threadpool(
            cleaning_service.get_dataset,
            dataset_id,
            owner,
        )
        record = await run_in_threadpool(
            cleaning_service.reset_dataset,
            record,
        )

        return {
            "success": True,
            "dataset": _public_dataset(record),
        }
    except CleaningError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
