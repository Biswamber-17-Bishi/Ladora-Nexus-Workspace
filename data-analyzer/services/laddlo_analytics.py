"""Deterministic analytics and business insights for the Laddlo module.

Everything in this module is computed from the actual dataframe. Gemini is
never asked for numbers; it may only explain the computed payload elsewhere.
"""

from __future__ import annotations

import math
from datetime import datetime, timezone

import numpy as np
import pandas as pd

MAX_STAT_COLUMNS = 40
MAX_CORR_COLUMNS = 18
MAX_FREQUENCY_COLUMNS = 12
MAX_GROUP_ROWS = 25
MAX_SCATTER_POINTS = 900


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _number(value) -> float | None:
    """Convert numpy/pandas numbers to JSON-safe floats."""

    if value is None:
        return None

    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    if math.isnan(number) or math.isinf(number):
        return None

    return number


def _integer(value) -> int | None:
    number = _number(value)
    return int(number) if number is not None else None


def _scalar(value):
    """JSON-safe scalar for table cells and frequency labels."""

    if value is None:
        return None

    if isinstance(value, (np.integer,)):
        return int(value)

    if isinstance(value, (np.floating,)):
        return _number(value)

    if isinstance(value, (np.bool_,)):
        return bool(value)

    if isinstance(value, (pd.Timestamp, datetime)):
        return value.isoformat()

    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass

    if isinstance(value, (str, int, float, bool)):
        return value

    return str(value)


def numeric_columns(dataframe: pd.DataFrame) -> list[str]:
    return [str(column) for column in dataframe.select_dtypes(include="number").columns]


def text_columns(dataframe: pd.DataFrame) -> list[str]:
    return [
        str(column)
        for column in dataframe.select_dtypes(
            include=["object", "string", "category", "bool"]
        ).columns
    ]


def _date_series(series: pd.Series) -> pd.Series:
    return pd.to_datetime(series, errors="coerce", format="mixed")


def date_columns(dataframe: pd.DataFrame) -> list[str]:
    found: list[str] = []

    for column in dataframe.columns:
        series = dataframe[column]

        if pd.api.types.is_datetime64_any_dtype(series):
            found.append(str(column))
            continue

        if not (pd.api.types.is_object_dtype(series) or pd.api.types.is_string_dtype(series)):
            continue

        sample = series.dropna().astype("string").head(200)

        if len(sample) < 3:
            continue

        # Only consider values that actually look like dates, otherwise
        # pandas will happily parse product codes and version strings.
        looks_dated = sample.str.contains(
            r"\d{4}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}",
            regex=True,
            na=False,
        ).mean()

        if looks_dated < 0.5:
            continue

        parsed = _date_series(sample)

        if parsed.notna().mean() >= 0.8:
            found.append(str(column))

    return found


def dataset_shape(dataframe: pd.DataFrame) -> dict:
    return {
        "rows": int(dataframe.shape[0]),
        "columns": int(dataframe.shape[1]),
        "cells": int(dataframe.shape[0] * dataframe.shape[1]),
        "memoryBytes": int(dataframe.memory_usage(deep=True).sum()),
        "numericColumns": numeric_columns(dataframe),
        "textColumns": text_columns(dataframe),
        "dateColumns": date_columns(dataframe),
    }


def descriptive_statistics(dataframe: pd.DataFrame) -> list[dict]:
    rows: list[dict] = []
    total = max(int(dataframe.shape[0]), 1)

    for column in list(dataframe.columns)[:MAX_STAT_COLUMNS]:
        series = dataframe[column]
        numeric = pd.to_numeric(series, errors="coerce")
        is_numeric = pd.api.types.is_numeric_dtype(series)

        item = {
            "column": str(column),
            "dtype": str(series.dtype),
            "count": int(series.notna().sum()),
            "missing": int(series.isna().sum()),
            "missingPct": round(float(series.isna().sum()) / total * 100, 2),
            "unique": int(series.nunique(dropna=True)),
        }

        if is_numeric and numeric.notna().any():
            clean = numeric.dropna()
            item.update(
                {
                    "mean": _number(clean.mean()),
                    "median": _number(clean.median()),
                    "std": _number(clean.std()),
                    "min": _number(clean.min()),
                    "max": _number(clean.max()),
                    "q1": _number(clean.quantile(0.25)),
                    "q3": _number(clean.quantile(0.75)),
                    "sum": _number(clean.sum()),
                    "skew": _number(clean.skew()),
                }
            )
        else:
            counts = series.dropna().astype("string").value_counts()

            if not counts.empty:
                item.update(
                    {
                        "top": _scalar(counts.index[0]),
                        "topFrequency": int(counts.iloc[0]),
                    }
                )

        rows.append(item)

    return rows


def frequency_table(dataframe: pd.DataFrame, column: str, limit: int = 15) -> dict:
    if column not in dataframe.columns:
        raise ValueError(f'Column "{column}" does not exist.')

    series = dataframe[column]
    total = max(int(series.notna().sum()), 1)
    counts = series.astype("string").fillna("(missing)").value_counts().head(limit)

    return {
        "column": column,
        "values": [
            {
                "value": _scalar(index),
                "count": int(count),
                "pct": round(float(count) / total * 100, 2),
            }
            for index, count in counts.items()
        ],
        "unique": int(series.nunique(dropna=True)),
        "missing": int(series.isna().sum()),
    }


def categorical_summary(dataframe: pd.DataFrame) -> list[dict]:
    rows: list[dict] = []
    candidates = [
        column
        for column in dataframe.columns
        if str(column) in text_columns(dataframe)
        and 1 < dataframe[column].nunique(dropna=True) <= 500
    ]

    # Prefer low-cardinality columns: they make better summaries and charts.
    candidates.sort(key=lambda column: dataframe[column].nunique(dropna=True))
    total = max(int(dataframe.shape[0]), 1)

    for column in candidates[:MAX_FREQUENCY_COLUMNS]:
        series = dataframe[column]
        counts = series.astype("string").fillna("(missing)").value_counts().head(10)

        rows.append(
            {
                "column": str(column),
                "unique": int(series.nunique(dropna=True)),
                "missing": int(series.isna().sum()),
                "top": [
                    {
                        "value": _scalar(index),
                        "count": int(count),
                        "pct": round(float(count) / total * 100, 2),
                    }
                    for index, count in counts.items()
                ],
            }
        )

    return rows


def correlation_matrix(dataframe: pd.DataFrame, method: str = "pearson") -> dict:
    numeric = dataframe.select_dtypes(include="number")

    # Drop columns with no variation; their correlation is undefined.
    numeric = numeric.loc[:, numeric.nunique(dropna=True) > 1]
    numeric = numeric.iloc[:, :MAX_CORR_COLUMNS]

    if numeric.empty or numeric.shape[1] < 2:
        return {"columns": [], "matrix": [], "method": method}

    matrix = numeric.corr(method=method).round(4)

    return {
        "columns": [str(column) for column in matrix.columns],
        "matrix": [
            [_number(value) for value in row] for row in matrix.to_numpy().tolist()
        ],
        "method": method,
    }


def covariance_matrix(dataframe: pd.DataFrame) -> dict:
    numeric = dataframe.select_dtypes(include="number")
    numeric = numeric.loc[:, numeric.nunique(dropna=True) > 1]
    numeric = numeric.iloc[:, :MAX_CORR_COLUMNS]

    if numeric.empty or numeric.shape[1] < 2:
        return {"columns": [], "matrix": []}

    matrix = numeric.cov().round(4)

    return {
        "columns": [str(column) for column in matrix.columns],
        "matrix": [
            [_number(value) for value in row] for row in matrix.to_numpy().tolist()
        ],
    }


def group_summary(
    dataframe: pd.DataFrame,
    by: str,
    metric: str | None = None,
    aggregation: str = "mean",
) -> dict:
    if by not in dataframe.columns:
        raise ValueError(f'Column "{by}" does not exist.')

    aggregation = str(aggregation or "mean").lower()
    allowed = {"sum", "mean", "median", "count", "min", "max", "std"}
    aggregation = aggregation if aggregation in allowed else "mean"

    frame = dataframe[[by]].copy()

    if metric:
        if metric not in dataframe.columns:
            raise ValueError(f'Column "{metric}" does not exist.')

        frame["__value"] = pd.to_numeric(dataframe[metric], errors="coerce")
    else:
        frame["__value"] = 1.0

    frame = frame.dropna(subset=[by])
    grouped = frame.groupby(by, dropna=False)["__value"]

    values = getattr(grouped, aggregation)()
    counts = grouped.count()
    values = values.sort_values(ascending=False).head(MAX_GROUP_ROWS)

    data = []

    for key, value in values.items():
        data.append(
            {
                "group": _scalar(key),
                "value": _number(value),
                "count": int(counts.get(key, 0)),
            }
        )

    return {
        "by": by,
        "metric": metric,
        "aggregation": aggregation,
        "groups": int(frame[by].nunique(dropna=True)),
        "data": data,
    }


def _period_series(series: pd.Series, frequency: str) -> pd.Series:
    parsed = _date_series(series)

    mapping = {
        "day": "D",
        "daily": "D",
        "week": "W",
        "weekly": "W",
        "month": "M",
        "monthly": "M",
        "quarter": "Q",
        "quarterly": "Q",
        "year": "Y",
        "yearly": "Y",
        "annual": "Y",
    }

    code = mapping.get(str(frequency or "month").lower(), "M")

    return parsed.dt.to_period(code).astype(str)


def time_series(
    dataframe: pd.DataFrame,
    date_column: str,
    value_column: str | None = None,
    frequency: str = "month",
    aggregation: str = "sum",
) -> dict:
    if date_column not in dataframe.columns:
        raise ValueError(f'Column "{date_column}" does not exist.')

    aggregation = str(aggregation or "sum").lower()
    allowed = {"sum", "mean", "median", "count", "min", "max"}
    aggregation = aggregation if aggregation in allowed else "sum"

    frame = pd.DataFrame(
        {"period": _period_series(dataframe[date_column], frequency)}
    )

    if value_column:
        if value_column not in dataframe.columns:
            raise ValueError(f'Column "{value_column}" does not exist.')

        frame["value"] = pd.to_numeric(dataframe[value_column], errors="coerce")
    else:
        frame["value"] = 1.0

    frame = frame.dropna(subset=["period"])
    grouped = frame.groupby("period")["value"]
    values = getattr(grouped, aggregation)().sort_index()

    data = [
        {"period": str(period), "value": _number(value)}
        for period, value in values.items()
    ]

    growth = None

    if len(values) >= 2:
        first, last = _number(values.iloc[0]), _number(values.iloc[-1])

        if first not in (None, 0) and last is not None:
            growth = round((last - first) / abs(first) * 100, 2)

    return {
        "dateColumn": date_column,
        "valueColumn": value_column,
        "frequency": frequency,
        "aggregation": aggregation,
        "points": len(data),
        "growthPct": growth,
        "data": data,
    }


def _auto_time_series(dataframe: pd.DataFrame) -> dict | None:
    dates = date_columns(dataframe)

    if not dates:
        return None

    numeric = numeric_columns(dataframe)
    magnitude = dataframe[numeric].abs().mean().sort_values(ascending=False) if numeric else None
    metric = str(magnitude.index[0]) if magnitude is not None and not magnitude.empty else None

    try:
        result = time_series(dataframe, dates[0], metric, "month", "sum" if metric else "count")
    except ValueError:
        return None

    if result["points"] < 2:
        return None

    return result


def analyze_dataset(dataframe: pd.DataFrame, options: dict | None = None) -> dict:
    options = options or {}
    by = (options.get("groupBy") or "").strip()
    metric = (options.get("metric") or "").strip() or None
    aggregation = options.get("aggregation") or "mean"

    report = {
        "generatedAt": now_iso(),
        "shape": dataset_shape(dataframe),
        "statistics": descriptive_statistics(dataframe),
        "categorical": categorical_summary(dataframe),
        "correlation": correlation_matrix(dataframe, str(options.get("method") or "pearson")),
        "covariance": covariance_matrix(dataframe),
        "timeSeries": _auto_time_series(dataframe),
    }

    if by:
        try:
            report["group"] = group_summary(dataframe, by, metric, aggregation)
        except ValueError as error:
            report["groupError"] = str(error)

    return report


# ==========================================
# Business insights
# ==========================================

def _severity_rank(severity: str) -> int:
    return {"high": 0, "medium": 1, "low": 2, "info": 3}.get(severity, 4)


def _top_category_insights(dataframe: pd.DataFrame) -> list[dict]:
    insights: list[dict] = []
    numeric = numeric_columns(dataframe)

    for column in text_columns(dataframe):
        series = dataframe[column]
        unique = int(series.nunique(dropna=True))

        if unique < 2 or unique > 40 or int(series.notna().sum()) < 10:
            continue

        counts = series.astype("string").dropna().value_counts()
        share = float(counts.iloc[0]) / max(int(counts.sum()), 1)

        if share >= 0.45:
            insights.append(
                {
                    "id": f"concentration:{column}",
                    "category": "concentration",
                    "title": f'"{column}" is dominated by one value',
                    "detail": (
                        f'"{counts.index[0]}" accounts for {share * 100:.1f}% of '
                        f"the {int(counts.sum())} non-empty rows in “{column}”. "
                        "Check that this reflects the real population and not a "
                        "data-entry or filtering artefact."
                    ),
                    "severity": "medium",
                    "evidence": {
                        "column": str(column),
                        "topValue": _scalar(counts.index[0]),
                        "sharePct": round(share * 100, 2),
                        "groups": unique,
                    },
                }
            )

        if numeric:
            metric = numeric[0]

            try:
                grouped = (
                    dataframe.assign(__metric=pd.to_numeric(dataframe[metric], errors="coerce"))
                    .dropna(subset=[column, "__metric"])
                    .groupby(column)["__metric"]
                    .mean()
                    .sort_values(ascending=False)
                )
            except Exception:  # noqa: BLE001
                continue

            if len(grouped) >= 2 and len(grouped) <= 15:
                high_group, high_value = grouped.index[0], _number(grouped.iloc[0])
                low_group, low_value = grouped.index[-1], _number(grouped.iloc[-1])

                if high_value is not None and low_value is not None:
                    insights.append(
                        {
                            "id": f"segment:{column}:{metric}",
                            "category": "segments",
                            "title": f'“{column}” segments differ on “{metric}”',
                            "detail": (
                                f'Average “{metric}” is {high_value:,.2f} for '
                                f'"{high_group}" versus {low_value:,.2f} for '
                                f'"{low_group}". This is a description of the '
                                "data, not evidence that the segment causes the "
                                "difference."
                            ),
                            "severity": "info",
                            "evidence": {
                                "column": str(column),
                                "metric": metric,
                                "highGroup": _scalar(high_group),
                                "highValue": high_value,
                                "lowGroup": _scalar(low_group),
                                "lowValue": low_value,
                            },
                        }
                    )

    return insights


def _correlation_insights(dataframe: pd.DataFrame) -> list[dict]:
    matrix = correlation_matrix(dataframe)
    columns = matrix["columns"]
    values = matrix["matrix"]
    insights: list[dict] = []

    for row_index, left in enumerate(columns):
        for column_index in range(row_index + 1, len(columns)):
            right = columns[column_index]
            value = values[row_index][column_index]

            if value is None or abs(value) < 0.6:
                continue

            direction = "positive" if value > 0 else "negative"
            insights.append(
                {
                    "id": f"correlation:{left}:{right}",
                    "category": "correlation",
                    "title": f"Strong {direction} relationship: {left} ↔ {right}",
                    "detail": (
                        f"Pearson correlation is {value:.2f}. The two columns "
                        "move together in this dataset, but correlation does "
                        "not prove that one causes the other."
                    ),
                    "severity": "info",
                    "evidence": {
                        "left": left,
                        "right": right,
                        "correlation": value,
                    },
                }
            )

    return insights


def _outlier_insights(dataframe: pd.DataFrame) -> list[dict]:
    insights: list[dict] = []

    for column in numeric_columns(dataframe):
        values = pd.to_numeric(dataframe[column], errors="coerce").dropna()

        if len(values) < 12:
            continue

        q1, q3 = values.quantile(0.25), values.quantile(0.75)
        iqr = q3 - q1

        if iqr <= 0:
            continue

        low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        count = int(((values < low) | (values > high)).sum())

        if count == 0:
            continue

        insights.append(
            {
                "id": f"outliers:{column}",
                "category": "outliers",
                "title": f"{count} potential outlier(s) in “{column}”",
                "detail": (
                    f"Values outside {low:,.2f}–{high:,.2f} (1.5×IQR rule). "
                    "Review them before removing: extreme values can be real "
                    "and business-critical."
                ),
                "severity": "low",
                "evidence": {
                    "column": str(column),
                    "count": count,
                    "lowerBound": _number(low),
                    "upperBound": _number(high),
                },
            }
        )

    return insights


def _missing_insights(dataframe: pd.DataFrame) -> list[dict]:
    insights: list[dict] = []
    rows = max(int(dataframe.shape[0]), 1)

    for column in dataframe.columns:
        missing = int(dataframe[column].isna().sum())

        if missing == 0:
            continue

        share = missing / rows

        if share < 0.2:
            continue

        insights.append(
            {
                "id": f"missing:{column}",
                "category": "missing",
                "title": f'“{column}” is {share * 100:.0f}% empty',
                "detail": (
                    f"{missing} of {rows} rows have no value. Filling more than "
                    "half a column can distort statistics; consider dropping "
                    "the column or collecting the missing values."
                ),
                "severity": "high" if share >= 0.5 else "medium",
                "evidence": {
                    "column": str(column),
                    "missing": missing,
                    "missingPct": round(share * 100, 2),
                },
            }
        )

    return insights


def _trend_insights(series: dict | None) -> list[dict]:
    if not series or series.get("points", 0) < 2:
        return []

    growth = series.get("growthPct")
    metric = series.get("valueColumn") or "row count"

    if growth is None:
        return []

    direction = "increased" if growth > 0 else "decreased"

    return [
        {
            "id": "trend:auto",
            "category": "trend",
            "title": f"“{metric}” {direction} by {abs(growth):.1f}% over the period",
            "detail": (
                f"From {series['data'][0]['period']} to "
                f"{series['data'][-1]['period']}, the monthly aggregate "
                f"{direction} by {abs(growth):.1f}% (first vs last period). "
                "Confirm the direction with a longer window before acting."
            ),
            "severity": "info",
            "evidence": {
                "dateColumn": series["dateColumn"],
                "metric": metric,
                "growthPct": growth,
                "firstPeriod": series["data"][0]["period"],
                "lastPeriod": series["data"][-1]["period"],
            },
        }
    ]


def build_insights(
    dataframe: pd.DataFrame,
    profile: dict | None = None,
) -> dict:
    profile = profile or {}
    insights: list[dict] = []

    insights.extend(_missing_insights(dataframe))
    insights.extend(_top_category_insights(dataframe))
    insights.extend(_correlation_insights(dataframe))
    insights.extend(_outlier_insights(dataframe))
    insights.extend(_trend_insights(_auto_time_series(dataframe)))

    duplicates = profile.get("duplicateRows")

    if duplicates:
        insights.append(
            {
                "id": "duplicates",
                "category": "duplicates",
                "title": f"{duplicates} duplicate row(s)",
                "detail": (
                    "Identical rows inflate counts and can bias averages. "
                    "Preview them before removing in case they are legitimate "
                    "repeated events."
                ),
                "severity": "medium",
                "evidence": {"duplicateRows": int(duplicates)},
            }
        )

    quality = profile.get("qualityScore")

    if quality is not None:
        insights.append(
            {
                "id": "quality",
                "category": "quality",
                "title": f"Data quality score: {quality}/100",
                "detail": (
                    f"Profiling rates this dataset as “{profile.get('verdict', 'Unknown')}”. "
                    "The cleaning workspace can fix missing values, duplicates, "
                    "types and whitespace before analysis."
                ),
                "severity": "info",
                "evidence": {
                    "qualityScore": quality,
                    "verdict": profile.get("verdict"),
                    "issues": profile.get("issuesTotal", 0),
                },
            }
        )

    insights.sort(key=lambda item: _severity_rank(item.get("severity", "info")))

    return {
        "generatedAt": now_iso(),
        "count": len(insights),
        "insights": insights[:24],
    }
