"""Chart-ready aggregation for the Laddlo visualization studio.

The browser uses Recharts, so this service returns computed series data —
never a rendered image — for bar/line/area/pie/scatter/histogram/box charts.
A correlation heatmap is returned as a matrix.
"""

from __future__ import annotations

import math

import numpy as np
import pandas as pd

from services.laddlo_analytics import _number, _scalar, correlation_matrix

MAX_CATEGORIES = 30
MAX_LINE_POINTS = 180
MAX_SCATTER_POINTS = 900
MAX_BOX_GROUPS = 12

AGGREGATIONS = {"sum", "mean", "median", "count", "min", "max"}


class VisualizationError(ValueError):
    """Raised when a chart request cannot be computed."""


def _require_column(dataframe: pd.DataFrame, name: str, label: str) -> str:
    name = str(name or "").strip()

    if not name:
        raise VisualizationError(f"Choose a {label} column.")

    if name not in dataframe.columns:
        raise VisualizationError(f'Column "{name}" does not exist.')

    return name


def _numeric(dataframe: pd.DataFrame, column: str) -> pd.Series:
    return pd.to_numeric(dataframe[column], errors="coerce")


def _aggregate(series: pd.Series, aggregation: str) -> float | None:
    values = pd.to_numeric(series, errors="coerce").dropna()

    if values.empty:
        return None

    aggregation = str(aggregation or "sum").lower()

    if aggregation not in AGGREGATIONS:
        aggregation = "sum"

    if aggregation == "count":
        return float(values.count())

    try:
        return _number(getattr(values, aggregation)())
    except Exception:  # noqa: BLE001
        return _number(values.sum())


def _grouped_series(
    dataframe: pd.DataFrame,
    x: str,
    y: str | None,
    aggregation: str,
) -> list[dict]:
    frame = dataframe[[x]].copy()

    if y:
        frame["__value"] = _numeric(dataframe, y)
        frame = frame.dropna(subset=[x])
        grouped = frame.groupby(x, dropna=False)["__value"]
    else:
        frame["__value"] = 1.0
        frame = frame.dropna(subset=[x])
        grouped = frame.groupby(x, dropna=False)["__value"]

    aggregation = str(aggregation or "sum").lower()

    if aggregation not in AGGREGATIONS:
        aggregation = "sum"

    values = getattr(grouped, aggregation)()
    counts = grouped.count()
    rows: list[dict] = []

    for key, value in values.items():
        rows.append(
            {
                "name": str(_scalar(key)) if _scalar(key) is not None else "(missing)",
                "value": _number(value),
                "count": int(counts.get(key, 0)),
            }
        )

    return rows


def _bar_like(
    dataframe: pd.DataFrame,
    spec: dict,
    *,
    limit: int = MAX_CATEGORIES,
) -> dict:
    x = _require_column(dataframe, spec.get("x"), "category")
    y_raw = str(spec.get("y") or "").strip()
    y = _require_column(dataframe, y_raw, "value") if y_raw else None
    aggregation = str(spec.get("aggregation") or ("count" if not y else "sum")).lower()

    rows = _grouped_series(dataframe, x, y, aggregation)
    rows = [row for row in rows if row["value"] is not None]

    if not rows:
        raise VisualizationError("No numeric values were available for this chart.")

    rows.sort(key=lambda row: abs(row["value"] or 0), reverse=True)
    truncated = len(rows) > limit
    rows = rows[:limit]

    return {
        "data": rows,
        "note": (
            f"Showing the top {limit} of {len(rows)} categories."
            if truncated
            else f"Aggregated {x} across {int(dataframe.shape[0])} rows."
        ),
    }


def _line_like(dataframe: pd.DataFrame, spec: dict) -> dict:
    x = _require_column(dataframe, spec.get("x"), "x")
    y_raw = str(spec.get("y") or "").strip()
    y = _require_column(dataframe, y_raw, "value") if y_raw else None
    aggregation = str(spec.get("aggregation") or ("count" if not y else "sum")).lower()

    rows = _grouped_series(dataframe, x, y, aggregation)
    rows = [row for row in rows if row["value"] is not None]

    # Keep periods in chronological order where possible.
    try:
        ordered = sorted(rows, key=lambda row: pd.to_datetime(row["name"], errors="coerce"))
        if all(pd.notna(pd.to_datetime(row["name"], errors="coerce")) for row in rows):
            rows = ordered
    except Exception:  # noqa: BLE001
        pass

    if len(rows) > MAX_LINE_POINTS:
        step = max(1, math.ceil(len(rows) / MAX_LINE_POINTS))
        rows = rows[::step]

    return {
        "data": rows,
        "note": f"{len(rows)} points from {int(dataframe.shape[0])} rows.",
    }


def _histogram(dataframe: pd.DataFrame, spec: dict) -> dict:
    x = _require_column(dataframe, spec.get("x"), "numeric")
    values = _numeric(dataframe, x).dropna()

    if len(values) < 2:
        raise VisualizationError("Not enough numeric values to build a histogram.")

    try:
        bins = int(spec.get("bins") or 20)
    except (TypeError, ValueError):
        bins = 20

    bins = min(60, max(5, bins))
    counts, edges = np.histogram(values.to_numpy(), bins=bins)
    data = []

    for index, count in enumerate(counts):
        low, high = float(edges[index]), float(edges[index + 1])
        data.append(
            {
                "name": f"{low:,.2f}–{high:,.2f}",
                "low": round(low, 4),
                "high": round(high, 4),
                "value": int(count),
            }
        )

    return {
        "data": data,
        "statistics": {
            "count": int(values.count()),
            "mean": _number(values.mean()),
            "median": _number(values.median()),
            "std": _number(values.std()),
            "min": _number(values.min()),
            "max": _number(values.max()),
        },
        "note": f"{bins} bins over {int(values.count())} numeric values.",
    }


def _scatter(dataframe: pd.DataFrame, spec: dict) -> dict:
    x = _require_column(dataframe, spec.get("x"), "x")
    y = _require_column(dataframe, spec.get("y"), "y")
    frame = pd.DataFrame(
        {
            "x": _numeric(dataframe, x),
            "y": _numeric(dataframe, y),
        }
    ).dropna()

    if frame.empty:
        raise VisualizationError("No rows have both x and y values.")

    correlation = _number(frame["x"].corr(frame["y"]))
    sample = frame

    if len(sample) > MAX_SCATTER_POINTS:
        sample = sample.sample(MAX_SCATTER_POINTS, random_state=42)

    data = [
        {"x": _number(row.x), "y": _number(row.y)}
        for row in sample.itertuples(index=False)
    ]

    return {
        "data": data,
        "correlation": correlation,
        "note": (
            f"Showing {len(data):,} of {len(frame):,} complete rows. "
            "Correlation does not imply causation."
        ),
    }


def _box(dataframe: pd.DataFrame, spec: dict) -> dict:
    y = _require_column(dataframe, spec.get("y") or spec.get("x"), "numeric")
    group_raw = str(spec.get("x") or "").strip()
    group = None

    if group_raw and group_raw != y and group_raw in dataframe.columns:
        if int(dataframe[group_raw].nunique(dropna=True)) <= MAX_BOX_GROUPS:
            group = group_raw

    frame = pd.DataFrame({"__value": _numeric(dataframe, y)})

    if group:
        frame["__group"] = dataframe[group].astype("string").fillna("(missing)")
    else:
        frame["__group"] = y

    frame = frame.dropna(subset=["__value"])
    data: list[dict] = []

    for name, values in frame.groupby("__group", dropna=False)["__value"]:
        clean = values.dropna()

        if clean.empty:
            continue

        q1, q3 = clean.quantile(0.25), clean.quantile(0.75)
        iqr = q3 - q1
        low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr

        data.append(
            {
                "name": str(_scalar(name)),
                "min": _number(clean.min()),
                "q1": _number(q1),
                "median": _number(clean.median()),
                "q3": _number(q3),
                "max": _number(clean.max()),
                "outliers": int(((clean < low) | (clean > high)).sum()),
                "count": int(clean.count()),
            }
        )

    if not data:
        raise VisualizationError("No numeric values were available for this box plot.")

    return {
        "data": data,
        "group": group,
        "note": f"Five-number summary for “{y}”" + (f" by “{group}”." if group else "."),
    }


def build_visualization(dataframe: pd.DataFrame, spec: dict | None = None) -> dict:
    spec = spec or {}
    chart_type = str(spec.get("type") or "bar").lower()

    payload = {
        "type": chart_type,
        "x": spec.get("x"),
        "y": spec.get("y"),
        "aggregation": spec.get("aggregation") or "sum",
        "rowsAnalyzed": int(dataframe.shape[0]),
        "generatedAt": pd.Timestamp.utcnow().isoformat(),
    }

    if chart_type in {"bar", "column"}:
        payload.update(_bar_like(dataframe, spec))
        payload["type"] = "bar"
    elif chart_type in {"line", "area"}:
        payload.update(_line_like(dataframe, spec))
        payload["type"] = chart_type
    elif chart_type == "pie":
        result = _bar_like(dataframe, spec, limit=12)
        result["data"] = [
            row for row in result["data"] if (row.get("value") or 0) > 0
        ]

        if not result["data"]:
            raise VisualizationError("Pie charts need at least one positive value.")

        payload.update(result)
        payload["type"] = "pie"
    elif chart_type == "histogram":
        payload.update(_histogram(dataframe, spec))
        payload["type"] = "histogram"
    elif chart_type == "scatter":
        payload.update(_scatter(dataframe, spec))
        payload["type"] = "scatter"
    elif chart_type == "box":
        payload.update(_box(dataframe, spec))
        payload["type"] = "box"
    elif chart_type in {"heatmap", "correlation"}:
        matrix = correlation_matrix(dataframe)
        payload.update(
            {
                "type": "heatmap",
                "columns": matrix["columns"],
                "matrix": matrix["matrix"],
                "note": "Pearson correlation between numeric columns.",
            }
        )
    else:
        raise VisualizationError(
            f'Unsupported chart type "{chart_type}". Choose bar, line, area, '
            "pie, scatter, histogram, box or heatmap."
        )

    return payload
