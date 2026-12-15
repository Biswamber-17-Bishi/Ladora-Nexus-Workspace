"""Dataset registry, profiling and the safe cleaning-operation engine.

AI output is never executed as code. Gemini returns a JSON plan made of the
operations implemented here; each one is validated and applied with pandas.
"""

from __future__ import annotations

import json
import math
import re
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
CLEAN_DIR = BASE_DIR / "uploads" / "clean"
SOURCE_DIR = CLEAN_DIR / "source"
SNAPSHOT_DIR = CLEAN_DIR / "snapshots"

CLEAN_DIR.mkdir(parents=True, exist_ok=True)
SOURCE_DIR.mkdir(parents=True, exist_ok=True)
SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True)

# Re-entrant lock: endpoints read + write the registry from worker threads.
_lock = threading.RLock()


class CleaningError(Exception):
    """Raised when a dataset or operation is invalid."""


# ==========================================
# Serialization helpers
# ==========================================

def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def now_iso() -> str:
    return _now()


def absolute_path(relative_path: str | None) -> Path | None:
    return _absolute(relative_path)


def _relative(path: Path | None) -> str | None:
    if path is None:
        return None

    try:
        return str(Path(path).resolve().relative_to(BASE_DIR))
    except ValueError:
        return str(path)


def _absolute(relative_path: str | None) -> Path | None:
    if not relative_path:
        return None

    path = Path(relative_path)

    return path if path.is_absolute() else BASE_DIR / path


def records_to_json(dataframe: pd.DataFrame, limit: int = 15) -> list[dict]:
    """Serialize a dataframe slice as JSON-safe records (NaN -> null)."""

    if dataframe is None or dataframe.empty:
        return []

    sample = dataframe.head(limit)

    return json.loads(
        sample.to_json(orient="records", date_format="iso", force_ascii=False)
    )


def _python_scalar(value):
    if value is None:
        return None

    if isinstance(value, (np.integer,)):
        return int(value)

    if isinstance(value, (np.floating,)):
        if math.isnan(float(value)) or math.isinf(float(value)):
            return None

        return float(value)

    if isinstance(value, (np.bool_,)):
        return bool(value)

    if pd.isna(value):
        return None

    return value


# ==========================================
# Registry
# ==========================================

def create_dataset(
    *,
    dataframe: pd.DataFrame,
    original_name: str,
    extension: str,
    kind: str,
    note: str,
    extraction: dict | None,
    source_text: str | None,
    source_path: Path | None,
    owner: str | None = None,
) -> dict:
    dataset_id = str(uuid.uuid4())
    table_path = CLEAN_DIR / f"{dataset_id}.csv"
    original_path = CLEAN_DIR / f"{dataset_id}.original.csv"
    text_path = None

    dataframe.to_csv(table_path, index=False)
    dataframe.to_csv(original_path, index=False)

    if source_text:
        text_path = CLEAN_DIR / f"{dataset_id}.txt"
        text_path.write_text(source_text, encoding="utf-8", errors="ignore")

    profile = profile_dataframe(dataframe)

    record = {
        "id": dataset_id,
        "originalName": original_name,
        "extension": extension,
        "kind": kind,
        "note": note,
        "extraction": extraction or {},
        "createdAt": _now(),
        "updatedAt": _now(),
        "tablePath": _relative(table_path),
        "originalTablePath": _relative(original_path),
        "sourceTextPath": _relative(text_path),
        "sourcePath": _relative(source_path),
        "columns": list(map(str, dataframe.columns)),
        "rows": int(dataframe.shape[0]),
        "profile": profile,
        "history": [],
        "owner": owner,
    }

    with _lock:
        _write_meta(dataset_id, record)

    return record


def get_dataset(dataset_id: str, owner: str | None = None) -> dict:
    """Load a dataset record, enforcing ownership when it is set.

    Legacy datasets created before owner tracking have ``owner`` unset and
    remain reachable so the existing Data Analyzer keeps working. Once a
    record has an owner, a different (or missing) caller is treated as a
    404 — never revealing that the dataset exists.
    """

    meta_path = CLEAN_DIR / f"{dataset_id}.json"

    if not meta_path.exists():
        raise CleaningError("Dataset not found. Upload the file again.")

    try:
        record = json.loads(meta_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise CleaningError("Dataset metadata is corrupt. Upload again.") from error

    stored_owner = record.get("owner")

    if stored_owner and stored_owner != owner:
        raise CleaningError("Dataset not found. Upload the file again.")

    return record


def list_datasets(owner: str) -> list[dict]:
    """Return owner-scoped dataset summaries, newest first.

    Only metadata is read here; the data file is not loaded, so listing stays
    cheap even with many datasets or large files.
    """

    summaries: list[dict] = []

    for meta_path in CLEAN_DIR.glob("*.json"):
        try:
            record = json.loads(meta_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue

        if record.get("owner") != owner:
            continue

        profile = record.get("profile") or {}

        summaries.append(
            {
                "id": record.get("id"),
                "originalName": record.get("originalName"),
                "extension": record.get("extension"),
                "kind": record.get("kind"),
                "rows": int(record.get("rows") or 0),
                "columns": int(len(record.get("columns") or [])),
                "qualityScore": profile.get("qualityScore"),
                "verdict": profile.get("verdict"),
                "issues": profile.get("issuesTotal", 0),
                "createdAt": record.get("createdAt"),
                "updatedAt": record.get("updatedAt"),
                "steps": len(record.get("history") or []),
            }
        )

    summaries.sort(
        key=lambda item: str(item.get("updatedAt") or item.get("createdAt") or ""),
        reverse=True,
    )

    return summaries


def preview_rows(
    record: dict,
    *,
    page: int = 1,
    page_size: int = 25,
    search: str = "",
    sort_by: str | None = None,
    sort_dir: str = "asc",
) -> dict:
    """Paginated, optionally filtered rows for the data table."""

    dataframe = read_dataframe(record)
    total = int(dataframe.shape[0])
    columns = [str(column) for column in dataframe.columns]

    if search and search.strip():
        needle = search.strip().lower()
        mask = pd.Series(False, index=dataframe.index)

        for column in dataframe.columns:
            try:
                mask |= (
                    dataframe[column]
                    .astype("string")
                    .str.lower()
                    .str.contains(needle, na=False, regex=False)
                )
            except Exception:  # noqa: BLE001
                continue

        dataframe = dataframe[mask]
        total = int(dataframe.shape[0])

    if sort_by and sort_by in columns:
        try:
            dataframe = dataframe.sort_values(
                by=sort_by,
                ascending=str(sort_dir).lower() != "desc",
                kind="mergesort",
            )
        except Exception:  # noqa: BLE001
            pass

    try:
        page = max(1, int(page))
    except (TypeError, ValueError):
        page = 1

    try:
        page_size = min(200, max(5, int(page_size)))
    except (TypeError, ValueError):
        page_size = 25

    start = (page - 1) * page_size
    window = dataframe.iloc[start : start + page_size]

    return {
        "columns": columns,
        "rows": records_to_json(window, limit=page_size),
        "total": total,
        "page": page,
        "pageSize": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }


def read_dataframe(record: dict) -> pd.DataFrame:
    path = _absolute(record.get("tablePath"))

    if path is None or not path.exists():
        raise CleaningError("Dataset file is missing. Upload the file again.")

    try:
        return pd.read_csv(path, low_memory=False)
    except Exception as error:  # noqa: BLE001
        raise CleaningError(f"Could not read the stored dataset: {error}") from error


def create_snapshot(record: dict, dataframe: pd.DataFrame, keep: int = 10) -> str:
    """Persist a CSV snapshot so the last cleaning steps can be undone."""

    dataset_id = str(record.get("id") or "dataset")
    path = SNAPSHOT_DIR / f"{dataset_id}-{uuid.uuid4().hex[:10]}.csv"
    dataframe.to_csv(path, index=False)

    snapshots = sorted(
        SNAPSHOT_DIR.glob(f"{dataset_id}-*.csv"),
        key=lambda item: item.stat().st_mtime,
        reverse=True,
    )

    for stale in snapshots[max(1, keep) :]:
        try:
            stale.unlink()
        except OSError:
            continue

    return str(path)


def save_record(record: dict) -> dict:
    """Persist an existing record (used after an undo)."""

    record = {**record, "updatedAt": _now()}

    with _lock:
        _write_meta(record["id"], record)

    return record


def save_cleaned_dataframe(record: dict, dataframe: pd.DataFrame) -> dict:
    path = _absolute(record.get("tablePath"))

    if path is None:
        raise CleaningError("Dataset storage path is missing.")

    dataframe.to_csv(path, index=False)

    profile = profile_dataframe(dataframe)

    record = {
        **record,
        "columns": list(map(str, dataframe.columns)),
        "rows": int(dataframe.shape[0]),
        "updatedAt": _now(),
        "profile": profile,
    }

    with _lock:
        _write_meta(record["id"], record)

    return record


def append_history(record: dict, entry: dict) -> dict:
    history = list(record.get("history") or [])
    history.append(entry)

    record = {**record, "history": history[-20:], "updatedAt": _now()}

    with _lock:
        _write_meta(record["id"], record)

    return record


def reset_dataset(record: dict) -> dict:
    original = _absolute(record.get("originalTablePath"))

    if original is None or not original.exists():
        raise CleaningError("Original dataset is not available.")

    dataframe = pd.read_csv(original)
    path = _absolute(record.get("tablePath"))

    if path is None:
        raise CleaningError("Dataset storage path is missing.")

    dataframe.to_csv(path, index=False)

    record = {
        **record,
        "columns": list(map(str, dataframe.columns)),
        "rows": int(dataframe.shape[0]),
        "updatedAt": _now(),
        "profile": profile_dataframe(dataframe),
        "history": [],
    }

    with _lock:
        _write_meta(record["id"], record)

    return record


def _write_meta(dataset_id: str, record: dict) -> None:
    meta_path = CLEAN_DIR / f"{dataset_id}.json"
    temp_path = CLEAN_DIR / f"{dataset_id}.json.tmp"
    temp_path.write_text(
        json.dumps(record, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    temp_path.replace(meta_path)


# ==========================================
# Profiling
# ==========================================

def profile_dataframe(dataframe: pd.DataFrame) -> dict:
    rows = int(dataframe.shape[0])
    columns = [str(column) for column in dataframe.columns]

    missing_by_column = {
        str(column): int(dataframe[column].isna().sum()) for column in dataframe.columns
    }
    missing_total = int(sum(missing_by_column.values()))
    cells = max(rows * max(len(columns), 1), 1)

    try:
        duplicate_rows = int(dataframe.duplicated().sum())
    except Exception:  # noqa: BLE001
        duplicate_rows = 0

    issues: list[dict] = []

    # Duplicates
    if duplicate_rows:
        issues.append(
            {
                "type": "duplicates",
                "severity": "high" if duplicate_rows > rows * 0.05 else "medium",
                "message": f"{duplicate_rows} duplicate row(s)",
                "count": duplicate_rows,
                "suggestion": "Drop duplicate rows",
            }
        )

    # Missing values (top offenders only)
    missing_columns = sorted(
        (
            (column, count)
            for column, count in missing_by_column.items()
            if count > 0
        ),
        key=lambda item: item[1],
        reverse=True,
    )

    for column, count in missing_columns[:6]:
        percentage = count / rows * 100 if rows else 0
        issues.append(
            {
                "type": "missing",
                "severity": "high" if percentage >= 40 else "medium",
                "column": column,
                "message": f"{count} missing value(s) in “{column}” ({percentage:.0f}%)",
                "count": count,
                "suggestion": "Fill or drop missing values",
            }
        )

    # Whitespace and casing
    whitespace_columns = []

    for column in dataframe.columns:
        series = dataframe[column]

        if not _is_text_series(series):
            continue

        try:
            stripped = series.astype("string").str.strip()
            dirty = int((series.astype("string") != stripped).fillna(False).sum())
        except Exception:  # noqa: BLE001
            dirty = 0

        if dirty:
            whitespace_columns.append((str(column), dirty))

    for column, count in whitespace_columns[:4]:
        issues.append(
            {
                "type": "whitespace",
                "severity": "low",
                "column": column,
                "message": f"{count} value(s) with stray spaces in “{column}”",
                "count": count,
                "suggestion": "Trim whitespace",
            }
        )

    # Empty rows / columns
    try:
        empty_rows = int(dataframe.isna().all(axis=1).sum())
    except Exception:  # noqa: BLE001
        empty_rows = 0

    if empty_rows:
        issues.append(
            {
                "type": "empty_rows",
                "severity": "medium",
                "message": f"{empty_rows} completely empty row(s)",
                "count": empty_rows,
                "suggestion": "Drop empty rows",
            }
        )

    empty_columns = [
        str(column)
        for column in dataframe.columns
        if dataframe[column].isna().all()
    ]

    if empty_columns:
        issues.append(
            {
                "type": "empty_columns",
                "severity": "medium",
                "message": f"{len(empty_columns)} empty column(s): {', '.join(empty_columns[:4])}",
                "count": len(empty_columns),
                "suggestion": "Drop empty columns",
            }
        )

    # Constant columns
    constant_columns = []

    for column in dataframe.columns:
        try:
            if dataframe[column].nunique(dropna=True) <= 1:
                constant_columns.append(str(column))
        except Exception:  # noqa: BLE001
            continue

    if constant_columns:
        issues.append(
            {
                "type": "constant",
                "severity": "low",
                "message": f"{len(constant_columns)} column(s) hold a single value",
                "count": len(constant_columns),
                "columns": constant_columns[:6],
                "suggestion": "Drop constant columns",
            }
        )

    # Headers that need normalising
    messy_headers = [
        column
        for column in columns
        if re.search(r"[^0-9a-z_]", column.strip().lower()) or column != column.strip()
    ]

    if messy_headers:
        issues.append(
            {
                "type": "headers",
                "severity": "low",
                "message": f"{len(messy_headers)} column name(s) are not clean",
                "count": len(messy_headers),
                "columns": [column.strip() for column in messy_headers[:6]],
                "suggestion": "Normalise column names",
            }
        )

    # Mixed types and numeric-looking text
    mixed_columns = []
    numeric_text_columns = []

    for column in dataframe.columns:
        series = dataframe[column]

        if not _is_text_series(series):
            continue

        try:
            non_null = series.dropna().astype("string")
            types_found = {
                type(value).__name__ for value in non_null.head(200).tolist()
            }

            if len(types_found) > 1:
                mixed_columns.append(str(column))

            if len(non_null) >= 3:
                numeric = pd.to_numeric(
                    non_null.str.replace(",", "", regex=False).str.strip(),
                    errors="coerce",
                )

                if numeric.notna().mean() >= 0.8:
                    numeric_text_columns.append(str(column))
        except Exception:  # noqa: BLE001
            continue

    if mixed_columns:
        issues.append(
            {
                "type": "mixed_types",
                "severity": "medium",
                "message": f"{len(mixed_columns)} column(s) mix numbers and text",
                "count": len(mixed_columns),
                "columns": mixed_columns[:6],
                "suggestion": "Convert to a consistent type",
            }
        )

    if numeric_text_columns:
        issues.append(
            {
                "type": "numeric_text",
                "severity": "medium",
                "message": f"{len(numeric_text_columns)} text column(s) look numeric",
                "count": len(numeric_text_columns),
                "columns": numeric_text_columns[:6],
                "suggestion": "Convert text to numbers",
            }
        )

    # Outliers
    outlier_columns = []

    for column in dataframe.columns:
        if not pd.api.types.is_numeric_dtype(dataframe[column]):
            continue

        try:
            values = dataframe[column].dropna()

            if len(values) < 8:
                continue

            q1, q3 = values.quantile(0.25), values.quantile(0.75)
            iqr = q3 - q1

            if iqr <= 0:
                continue

            low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
            count = int(((values < low) | (values > high)).sum())

            if count:
                outlier_columns.append((str(column), count))
        except Exception:  # noqa: BLE001
            continue

    for column, count in outlier_columns[:4]:
        issues.append(
            {
                "type": "outliers",
                "severity": "low",
                "column": column,
                "message": f"{count} outlier(s) in “{column}”",
                "count": count,
                "suggestion": "Clip outliers to the IQR range",
            }
        )

    # Quality score
    missing_ratio = missing_total / cells
    duplicate_ratio = duplicate_rows / rows if rows else 0
    penalty = (
        min(missing_ratio * 100, 40)
        + min(duplicate_ratio * 100, 20)
        + min(len(constant_columns) * 2, 10)
        + min(len(whitespace_columns) * 2, 10)
        + min(len(mixed_columns) * 3, 10)
        + min(len(outlier_columns) * 2, 10)
    )
    score = int(max(0, min(100, round(100 - penalty))))

    if score >= 90:
        verdict = "Clean"
    elif score >= 75:
        verdict = "Good"
    elif score >= 55:
        verdict = "Needs work"
    else:
        verdict = "Messy"

    column_types = {
        str(column): _friendly_dtype(dataframe[column]) for column in dataframe.columns
    }

    return {
        "rows": rows,
        "columns": len(columns),
        "columnNames": columns,
        "columnTypes": column_types,
        "missingTotal": missing_total,
        "missingByColumn": missing_by_column,
        "duplicateRows": duplicate_rows,
        "emptyRows": empty_rows,
        "qualityScore": score,
        "verdict": verdict,
        "issues": issues[:20],
        "issuesTotal": len(issues),
    }


def _is_text_series(series: pd.Series) -> bool:
    return (
        pd.api.types.is_object_dtype(series)
        or pd.api.types.is_string_dtype(series)
        or isinstance(series.dtype, pd.CategoricalDtype)
    ) and not pd.api.types.is_numeric_dtype(series)


def _friendly_dtype(series: pd.Series) -> str:
    if pd.api.types.is_bool_dtype(series):
        return "boolean"

    if pd.api.types.is_integer_dtype(series):
        return "integer"

    if pd.api.types.is_float_dtype(series):
        return "number"

    if pd.api.types.is_datetime64_any_dtype(series):
        return "date"

    return "text"


# ==========================================
# Cleaning operations
# ==========================================

def apply_operations(dataframe: pd.DataFrame, operations: list[dict]) -> dict:
    """Apply a validated list of operations.

    Returns ``{"dataframe", "results", "warnings"}``.
    """

    warnings: list[str] = []
    results: list[dict] = []
    working = dataframe.copy()

    if not isinstance(operations, list):
        raise CleaningError("The cleaning plan must be a list of operations.")

    for index, operation in enumerate(operations, start=1):
        if not isinstance(operation, dict):
            warnings.append(f"Step {index} ignored: not an operation object.")
            continue

        name = str(operation.get("op") or operation.get("operation") or "").strip()

        if not name:
            warnings.append(f"Step {index} ignored: missing operation name.")
            continue

        handler = _OPERATIONS.get(name)

        if handler is None:
            warnings.append(f"Step {index}: unknown operation “{name}” was skipped.")
            continue

        before = working
        rows_before = int(working.shape[0])
        columns_before = [str(column) for column in working.columns]

        try:
            working, note = handler(working, operation, warnings)
        except CleaningError as error:
            warnings.append(f"Step {index} ({name}) skipped: {error}")
            continue
        except Exception as error:  # noqa: BLE001
            warnings.append(f"Step {index} ({name}) failed: {error}")
            continue

        if not isinstance(working, pd.DataFrame):
            working = before
            warnings.append(f"Step {index} ({name}) produced no data and was skipped.")
            continue

        rows_after = int(working.shape[0])
        columns_after = [str(column) for column in working.columns]

        added = [column for column in columns_after if column not in columns_before]
        removed = [column for column in columns_before if column not in columns_after]
        common = [
            column
            for column in columns_after
            if column in columns_before
        ]

        cells_changed = 0

        if rows_after == rows_before and working.index.equals(before.index):
            for column in common:
                left = before[column]
                right = working[column]

                try:
                    different = (left.fillna("__NA__") != right.fillna("__NA__"))
                    cells_changed += int(different.sum())
                except Exception:  # noqa: BLE001
                    continue

        results.append(
            {
                "step": index,
                "op": name,
                "label": OPERATION_LABELS.get(name, name),
                "note": note,
                "rowsBefore": rows_before,
                "rowsAfter": rows_after,
                "rowsChanged": rows_before - rows_after,
                "columnsAdded": added,
                "columnsRemoved": removed,
                "cellsChanged": cells_changed,
            }
        )

    return {
        "dataframe": working,
        "results": results,
        "warnings": warnings,
    }


def _columns(dataframe: pd.DataFrame, operation: dict, warnings: list[str]) -> list[str]:
    raw = operation.get("columns")

    if raw is None and operation.get("column") is not None:
        raw = [operation.get("column")]

    if isinstance(raw, (str, int, float)):
        raw = [raw]

    if not isinstance(raw, list):
        return []

    requested = [str(value).strip() for value in raw if str(value).strip()]
    existing = [str(column) for column in dataframe.columns]
    resolved: list[str] = []
    missing = []

    for column in requested:
        if column in existing:
            resolved.append(column)
        else:
            missing.append(column)

    if missing:
        warnings.append(
            "Column(s) not found: " + ", ".join(missing[:5])
        )

    return resolved


def _op_normalize_headers(dataframe, operation, warnings):
    mapping = {}
    used: set[str] = set()

    for column in dataframe.columns:
        original = str(column)
        cleaned = re.sub(r"[^0-9a-zA-Z]+", "_", original.strip().lower())
        cleaned = re.sub(r"_+", "_", cleaned).strip("_") or "column"

        candidate = cleaned
        suffix = 2

        while candidate in used:
            candidate = f"{cleaned}_{suffix}"
            suffix += 1

        used.add(candidate)
        mapping[original] = candidate

    dataframe = dataframe.rename(columns=mapping)

    return dataframe, f"Renamed {len(mapping)} column(s) to clean snake_case."


def _op_rename_columns(dataframe, operation, warnings):
    mapping = operation.get("mapping") or operation.get("columns_map") or {}

    if not isinstance(mapping, dict) or not mapping:
        raise CleaningError("No rename mapping was provided.")

    effective = {}

    for old, new in mapping.items():
        old = str(old)
        new = str(new).strip()

        if old in dataframe.columns and new:
            effective[old] = new
        elif old not in dataframe.columns:
            warnings.append(f"Rename target “{old}” does not exist.")

    if not effective:
        raise CleaningError("None of the rename targets exist.")

    dataframe = dataframe.rename(columns=effective)

    return dataframe, f"Renamed {len(effective)} column(s)."


def _op_drop_columns(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings)

    if not columns:
        raise CleaningError("No valid columns to drop.")

    dataframe = dataframe.drop(columns=columns)

    return dataframe, f"Dropped {len(columns)} column(s)."


def _op_keep_columns(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings)

    if not columns:
        raise CleaningError("No valid columns to keep.")

    dataframe = dataframe[columns]

    return dataframe, f"Kept {len(columns)} column(s)."


def _text_transform(transform, label):
    def handler(dataframe, operation, warnings):
        columns = _columns(dataframe, operation, warnings) or list(dataframe.columns)
        touched = 0

        for column in columns:
            if not _is_text_series(dataframe[column]):
                continue

            try:
                dataframe[column] = transform(
                    dataframe[column].astype("string")
                ).astype("object")
                touched += 1
            except Exception:  # noqa: BLE001
                continue

        if not touched:
            raise CleaningError("No text columns were affected.")

        return dataframe, f"{label} applied to {touched} column(s)."

    return handler


def _op_replace_values(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    mapping = operation.get("mapping") or operation.get("values") or {}

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    if not isinstance(mapping, dict) or not mapping:
        raise CleaningError("No replacement values were provided.")

    series = dataframe[column]

    if pd.api.types.is_numeric_dtype(series):
        numeric_mapping = {}

        for key, value in mapping.items():
            try:
                numeric_mapping[float(key)] = value
            except (TypeError, ValueError):
                warnings.append(f"Replacement key “{key}” is not numeric and was skipped.")

        dataframe[column] = series.replace(numeric_mapping)
    else:
        normalized = {}

        for key, value in mapping.items():
            normalized[str(key).strip()] = value

        stripped = series.astype("string").str.strip()
        dataframe[column] = stripped.map(
            lambda value: normalized.get(str(value), value)
            if pd.notna(value)
            else value
        ).astype("object")

    return dataframe, f"Replaced {len(mapping)} value pattern(s) in “{column}”."


def _op_fill_missing(dataframe, operation, warnings):
    method = str(operation.get("method") or "constant").lower()
    value = operation.get("value")
    columns = _columns(dataframe, operation, warnings)

    if not columns:
        columns = list(dataframe.columns)

    filled_anything = False

    for column in columns:
        series = dataframe[column]

        if series.notna().all():
            continue

        if method in {"ffill", "forward", "forward_fill"}:
            dataframe[column] = series.ffill()
        elif method in {"bfill", "backward", "backward_fill"}:
            dataframe[column] = series.bfill()
        elif method in {"mean", "median"} and pd.api.types.is_numeric_dtype(series):
            fill = series.mean() if method == "mean" else series.median()
            dataframe[column] = series.fillna(fill)
        elif method in {"mode", "most_frequent"}:
            mode = series.mode(dropna=True)

            if not mode.empty:
                dataframe[column] = series.fillna(mode.iloc[0])
        elif method in {"zero", "0"}:
            dataframe[column] = series.fillna(0)
        elif method in {"unknown", "placeholder"}:
            dataframe[column] = series.fillna(
                value if value not in (None, "") else "Unknown"
            )
        else:
            if value is None:
                raise CleaningError(
                    "A fill value is required for constant filling."
                )

            dataframe[column] = series.fillna(value)

        filled_anything = True

    if not filled_anything:
        raise CleaningError("No missing values needed filling.")

    return dataframe, f"Filled missing values using {method} in {len(columns)} column(s)."


def _op_fill_missing_by_group(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    group = str(operation.get("group") or "").strip()
    method = str(operation.get("method") or "median").lower()

    for name in (column, group):
        if name not in dataframe.columns:
            raise CleaningError(f"Column “{name}” does not exist.")

    def fill(series: pd.Series) -> pd.Series:
        if series.notna().all():
            return series

        if method in {"mean", "median"} and pd.api.types.is_numeric_dtype(series):
            fill_value = series.mean() if method == "mean" else series.median()

            return series.fillna(fill_value)

        mode = series.mode(dropna=True)

        return series.fillna(mode.iloc[0]) if not mode.empty else series

    dataframe[column] = dataframe.groupby(group, dropna=False)[column].transform(fill)

    return dataframe, f"Filled “{column}” per group of “{group}” using {method}."


def _op_drop_missing(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings)
    how = str(operation.get("how") or "any").lower()

    if how not in {"any", "all"}:
        how = "any"

    if columns:
        dataframe = dataframe.dropna(subset=columns, how=how)
    else:
        dataframe = dataframe.dropna(how=how)

    return dataframe, f"Dropped rows with missing values ({how})."


def _op_drop_duplicates(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings) or None
    keep = operation.get("keep", "first")

    if keep not in {"first", "last", False}:
        keep = "first"

    dataframe = dataframe.drop_duplicates(subset=columns, keep=keep)

    return dataframe, "Dropped duplicate rows."


def _op_drop_empty_rows(dataframe, operation, warnings):
    dataframe = dataframe.dropna(how="all")

    return dataframe, "Dropped completely empty rows."


def _op_drop_empty_columns(dataframe, operation, warnings):
    empty = [column for column in dataframe.columns if dataframe[column].isna().all()]

    if not empty:
        raise CleaningError("No empty columns were found.")

    dataframe = dataframe.drop(columns=empty)

    return dataframe, f"Dropped {len(empty)} empty column(s)."


def _op_drop_constant_columns(dataframe, operation, warnings):
    constant = [
        column
        for column in dataframe.columns
        if dataframe[column].nunique(dropna=True) <= 1
    ]

    if not constant:
        raise CleaningError("No constant columns were found.")

    dataframe = dataframe.drop(columns=constant)

    return dataframe, f"Dropped {len(constant)} constant column(s)."


def _op_convert_type(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    target = str(operation.get("to") or operation.get("type") or "").lower()

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    series = dataframe[column]
    before_missing = int(series.isna().sum())

    if target in {"string", "text", "object"}:
        dataframe[column] = series.astype("string").astype("object")
    elif target in {"int", "integer", "int64"}:
        numeric = pd.to_numeric(series, errors="coerce")
        dataframe[column] = numeric.round().astype("Int64")
    elif target in {"float", "number", "numeric", "double", "decimal"}:
        dataframe[column] = pd.to_numeric(series, errors="coerce")
    elif target in {"date", "datetime", "timestamp"}:
        parsed = pd.to_datetime(series, errors="coerce", format="mixed", dayfirst=False)
        dataframe[column] = parsed.dt.strftime("%Y-%m-%d")
        dataframe[column] = dataframe[column].where(parsed.notna(), None)
    elif target in {"bool", "boolean"}:
        truthy = {"true", "1", "yes", "y", "t"}
        falsy = {"false", "0", "no", "n", "f"}

        def convert(value):
            if pd.isna(value):
                return None

            text = str(value).strip().lower()

            if text in truthy:
                return True

            if text in falsy:
                return False

            return None

        dataframe[column] = series.map(convert).astype("boolean")
    else:
        raise CleaningError(f"Unsupported target type “{target}”.")

    after_missing = int(pd.Series(dataframe[column]).isna().sum())
    gained = after_missing - before_missing

    note = f"Converted “{column}” to {target}."

    if gained > 0:
        note += f" {gained} value(s) could not be converted and are now empty."

    return dataframe, note


def _op_round_numbers(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    decimals = operation.get("decimals", 2)

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    if not pd.api.types.is_numeric_dtype(dataframe[column]):
        raise CleaningError(f"“{column}” is not numeric.")

    try:
        decimals = int(decimals)
    except (TypeError, ValueError):
        decimals = 2

    dataframe[column] = dataframe[column].round(decimals)

    return dataframe, f"Rounded “{column}” to {decimals} decimal(s)."


def _op_filter_rows(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    operator = str(operation.get("operator") or "eq").lower()
    value = operation.get("value")

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    series = dataframe[column]

    def comparable(candidate):
        if pd.api.types.is_numeric_dtype(series):
            try:
                return float(candidate)
            except (TypeError, ValueError):
                return None

        return str(candidate)

    if operator in {"eq", "equals", "=="}:
        mask = series == comparable(value)
    elif operator in {"ne", "not_equals", "!="}:
        mask = series != comparable(value)
    elif operator in {"gt", "greater_than", ">"}:
        mask = pd.to_numeric(series, errors="coerce") > comparable(value)
    elif operator in {"gte", "greater_or_equal", ">="}:
        mask = pd.to_numeric(series, errors="coerce") >= comparable(value)
    elif operator in {"lt", "less_than", "<"}:
        mask = pd.to_numeric(series, errors="coerce") < comparable(value)
    elif operator in {"lte", "less_or_equal", "<="}:
        mask = pd.to_numeric(series, errors="coerce") <= comparable(value)
    elif operator in {"contains", "includes"}:
        mask = series.astype("string").str.contains(
            str(value), case=False, na=False, regex=False
        )
    elif operator in {"not_contains", "excludes"}:
        mask = ~series.astype("string").str.contains(
            str(value), case=False, na=False, regex=False
        )
    elif operator in {"in", "one_of"}:
        values = value if isinstance(value, list) else [value]
        mask = series.isin(values)
    elif operator in {"not_in"}:
        values = value if isinstance(value, list) else [value]
        mask = ~series.isin(values)
    elif operator in {"is_null", "empty"}:
        mask = series.isna()
    elif operator in {"not_null", "not_empty"}:
        mask = series.notna()
    else:
        raise CleaningError(f"Unsupported filter operator “{operator}”.")

    if mask is None:
        raise CleaningError("The filter value could not be compared.")

    dataframe = dataframe[mask.fillna(False)]

    return dataframe, f"Filtered rows where “{column}” {operator} {value}."


def _op_sort_values(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    ascending = operation.get("ascending", True)

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    dataframe = dataframe.sort_values(
        by=column,
        ascending=bool(ascending),
        kind="mergesort",
    )

    return dataframe, f"Sorted by “{column}” ({'ascending' if ascending else 'descending'})."


def _op_outliers(dataframe, operation, warnings, *, drop: bool):
    column = str(operation.get("column") or "").strip()
    method = str(operation.get("method") or "iqr").lower()
    factor = operation.get("factor", 1.5)

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    if not pd.api.types.is_numeric_dtype(dataframe[column]):
        raise CleaningError(f"“{column}” is not numeric.")

    try:
        factor = float(factor)
    except (TypeError, ValueError):
        factor = 1.5

    values = pd.to_numeric(dataframe[column], errors="coerce")

    if method == "zscore":
        mean = values.mean()
        std = values.std(ddof=0)

        if not std or math.isnan(std):
            raise CleaningError("Not enough variation to detect outliers.")

        low, high = mean - factor * std, mean + factor * std
    else:
        q1, q3 = values.quantile(0.25), values.quantile(0.75)
        iqr = q3 - q1

        if not iqr:
            raise CleaningError("Not enough variation to detect outliers.")

        low, high = q1 - factor * iqr, q3 + factor * iqr

    if drop:
        mask = values.between(low, high) | values.isna()
        dataframe = dataframe[mask]
        label = "Removed"
    else:
        dataframe[column] = values.clip(lower=low, upper=high)
        label = "Clipped"

    return dataframe, f"{label} outliers in “{column}” ({method}, factor {factor})."


def _op_remove_special_characters(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings) or list(dataframe.columns)
    touched = 0

    for column in columns:
        if not _is_text_series(dataframe[column]):
            continue

        dataframe[column] = (
            dataframe[column]
            .astype("string")
            .str.replace(r"[^\w\s\-.,/@&()]", "", regex=True)
            .str.replace(r"\s+", " ", regex=True)
            .str.strip()
            .astype("object")
        )
        touched += 1

    if not touched:
        raise CleaningError("No text columns were affected.")

    return dataframe, f"Removed special characters in {touched} column(s)."


def _op_combine_columns(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings)
    name = str(operation.get("name") or "").strip()
    separator = str(operation.get("separator") or " ")

    if len(columns) < 2:
        raise CleaningError("At least two columns are required to combine.")

    if not name:
        raise CleaningError("A target column name is required.")

    dataframe[name] = (
        dataframe[columns]
        .astype("string")
        .apply(lambda row: separator.join(
            str(value) for value in row if pd.notna(value)
        ), axis=1)
    )

    return dataframe, f"Combined {len(columns)} columns into “{name}”."


def _op_split_column(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    separator = str(operation.get("separator") or " ")
    into = operation.get("into") or operation.get("columns")

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    if not isinstance(into, list) or not into:
        raise CleaningError("Provide the list of new column names in “into”.")

    into = [str(name).strip() for name in into]
    parts = dataframe[column].astype("string").str.split(separator, expand=True)

    for index, name in enumerate(into):
        dataframe[name] = parts[index] if index in parts.columns else None

    return dataframe, f"Split “{column}” into {len(into)} column(s)."


def _op_add_arithmetic_column(dataframe, operation, warnings):
    name = str(operation.get("name") or "").strip()
    operator = str(operation.get("operator") or operation.get("math") or "").lower()
    left = str(operation.get("left") or "").strip()
    right = str(operation.get("right") or "").strip()

    for column in (left, right):
        if column not in dataframe.columns:
            raise CleaningError(f"Column “{column}” does not exist.")

    if not name:
        raise CleaningError("A target column name is required.")

    left_values = pd.to_numeric(dataframe[left], errors="coerce")
    right_values = pd.to_numeric(dataframe[right], errors="coerce")

    if operator in {"add", "+", "sum"}:
        result = left_values + right_values
    elif operator in {"subtract", "-", "minus"}:
        result = left_values - right_values
    elif operator in {"multiply", "*", "times"}:
        result = left_values * right_values
    elif operator in {"divide", "/"}:
        result = left_values / right_values.replace(0, np.nan)
    else:
        raise CleaningError(f"Unsupported arithmetic operator “{operator}”.")

    dataframe[name] = result

    return dataframe, f"Added “{name}” = {left} {operator} {right}."


def _op_null_to_empty(dataframe, operation, warnings):
    columns = _columns(dataframe, operation, warnings) or list(dataframe.columns)

    for column in columns:
        dataframe[column] = dataframe[column].astype("object").where(
            dataframe[column].notna(), ""
        )

    return dataframe, f"Replaced empty cells in {len(columns)} column(s)."


def _op_standardize_dates(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    parsed = pd.to_datetime(
        dataframe[column],
        errors="coerce",
        format="mixed",
        dayfirst=bool(operation.get("dayFirst", False)),
    )

    dataframe[column] = parsed.dt.strftime("%Y-%m-%d")
    dataframe[column] = dataframe[column].where(parsed.notna(), None)

    converted = int(parsed.notna().sum())

    return dataframe, f"Standardised “{column}” dates ({converted} parsed)."


def _op_scale_column(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    method = str(operation.get("method") or "minmax").lower()

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    values = pd.to_numeric(dataframe[column], errors="coerce")

    if method in {"zscore", "standard", "standardize"}:
        mean = values.mean()
        std = values.std(ddof=0)

        if not std or math.isnan(std):
            raise CleaningError("Not enough variation to standardise this column.")

        dataframe[column] = (values - mean) / std
        label = "standardised (z-score)"
    else:
        low, high = values.min(), values.max()

        if pd.isna(low) or pd.isna(high) or high == low:
            raise CleaningError("Not enough variation to normalise this column.")

        dataframe[column] = (values - low) / (high - low)
        label = "normalised (min–max)"

    return dataframe, f"“{column}” {label}."


def _op_bin_numeric(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    name = str(operation.get("name") or f"{column}_bin").strip()

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    values = pd.to_numeric(dataframe[column], errors="coerce")

    if values.notna().sum() < 2:
        raise CleaningError("Not enough numeric values to bin.")

    try:
        bins = int(operation.get("bins") or 5)
    except (TypeError, ValueError):
        bins = 5

    bins = min(50, max(2, bins))
    binned = pd.cut(values, bins=bins, include_lowest=True, duplicates="drop")

    if operation.get("labels") == "range":
        dataframe[name] = binned.astype("string").astype("object")
    else:
        dataframe[name] = binned.cat.codes.where(binned.notna(), None).astype("Int64")

    return dataframe, f"Binned “{column}” into {bins} bins as “{name}”."


def _op_encode_categorical(dataframe, operation, warnings):
    column = str(operation.get("column") or "").strip()
    method = str(operation.get("method") or "label").lower()
    name = str(operation.get("name") or f"{column}_encoded").strip()

    if column not in dataframe.columns:
        raise CleaningError(f"Column “{column}” does not exist.")

    series = dataframe[column].astype("string").fillna("Unknown")

    if method in {"onehot", "one_hot", "dummies"}:
        categories = series.value_counts().head(20).index.tolist()
        base = re.sub(r"[^0-9a-zA-Z]+", "_", column).strip("_") or "value"

        for value in categories:
            safe = re.sub(r"[^0-9a-zA-Z]+", "_", str(value)).strip("_") or "value"
            target = f"{base}_{safe}"[:80]

            if target not in dataframe.columns:
                dataframe[target] = (series == str(value)).astype(int)

        dataframe[f"{base}_other"] = (~series.isin([str(value) for value in categories])).astype(int)

        return dataframe, f"One-hot encoded “{column}” ({len(categories)} categories)."

    codes = series.astype("category").cat.codes
    dataframe[name] = codes.where(codes >= 0, None).astype("Int64")

    return dataframe, f"Label-encoded “{column}” into “{name}”."


OPERATION_LABELS = {
    "normalize_headers": "Normalise column names",
    "rename_columns": "Rename columns",
    "drop_columns": "Drop columns",
    "keep_columns": "Keep only selected columns",
    "trim_text": "Trim whitespace",
    "lowercase_text": "Lowercase text",
    "uppercase_text": "Uppercase text",
    "title_case": "Title-case text",
    "remove_special_characters": "Remove special characters",
    "replace_values": "Replace values",
    "fill_missing": "Fill missing values",
    "fill_missing_by_group": "Fill missing values by group",
    "drop_missing": "Drop rows with missing values",
    "drop_duplicates": "Drop duplicate rows",
    "drop_empty_rows": "Drop empty rows",
    "drop_empty_columns": "Drop empty columns",
    "drop_constant_columns": "Drop constant columns",
    "convert_type": "Convert column type",
    "round_numbers": "Round numbers",
    "standardize_dates": "Standardise dates",
    "filter_rows": "Filter rows",
    "sort_values": "Sort rows",
    "clip_outliers": "Clip outliers",
    "remove_outlier_rows": "Remove outlier rows",
    "combine_columns": "Combine columns",
    "split_column": "Split a column",
    "add_arithmetic_column": "Add calculated column",
    "null_to_empty": "Empty cells to blank text",
    "scale_column": "Normalise / standardise a column",
    "bin_numeric": "Bin a numeric column",
    "encode_categorical": "Encode a categorical column",
}

_OPERATIONS = {
    "normalize_headers": _op_normalize_headers,
    "rename_columns": _op_rename_columns,
    "drop_columns": _op_drop_columns,
    "keep_columns": _op_keep_columns,
    "trim_text": _text_transform(
        lambda series: series.str.strip().str.replace(r"\s+", " ", regex=True),
        "Whitespace trim",
    ),
    "lowercase_text": _text_transform(lambda series: series.str.lower(), "Lowercase"),
    "uppercase_text": _text_transform(lambda series: series.str.upper(), "Uppercase"),
    "title_case": _text_transform(lambda series: series.str.title(), "Title case"),
    "remove_special_characters": _op_remove_special_characters,
    "replace_values": _op_replace_values,
    "fill_missing": _op_fill_missing,
    "fill_missing_by_group": _op_fill_missing_by_group,
    "drop_missing": _op_drop_missing,
    "drop_duplicates": _op_drop_duplicates,
    "drop_empty_rows": _op_drop_empty_rows,
    "drop_empty_columns": _op_drop_empty_columns,
    "drop_constant_columns": _op_drop_constant_columns,
    "convert_type": _op_convert_type,
    "round_numbers": _op_round_numbers,
    "standardize_dates": _op_standardize_dates,
    "filter_rows": _op_filter_rows,
    "sort_values": _op_sort_values,
    "clip_outliers": lambda df, op, w: _op_outliers(df, op, w, drop=False),
    "remove_outlier_rows": lambda df, op, w: _op_outliers(df, op, w, drop=True),
    "combine_columns": _op_combine_columns,
    "split_column": _op_split_column,
    "add_arithmetic_column": _op_add_arithmetic_column,
    "null_to_empty": _op_null_to_empty,
    "scale_column": _op_scale_column,
    "bin_numeric": _op_bin_numeric,
    "encode_categorical": _op_encode_categorical,
}

OPERATION_CATALOG = "\n".join(
    f"- {name}: {label}" for name, label in sorted(OPERATION_LABELS.items())
)
