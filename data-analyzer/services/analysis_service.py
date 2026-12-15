import math

import numpy as np
import pandas as pd


def clean_value(value):
    """
    Convert NumPy/Pandas values into JSON-safe Python values.
    """

    if pd.isna(value):
        return None

    if isinstance(value, (np.integer,)):
        return int(value)

    if isinstance(value, (np.floating,)):
        value = float(value)

        if math.isnan(value) or math.isinf(value):
            return None

        return value

    if isinstance(value, (np.bool_,)):
        return bool(value)

    if isinstance(value, (pd.Timestamp,)):
        return value.isoformat()

    return value


def get_basic_statistics(dataframe: pd.DataFrame) -> dict:
    """
    Generate descriptive statistics for numeric columns.
    """

    numeric_columns = dataframe.select_dtypes(
        include="number"
    )

    if numeric_columns.empty:
        return {
            "message": "No numeric columns found.",
            "statistics": {},
        }

    description = numeric_columns.describe()

    statistics = {}

    for column in description.columns:
        statistics[str(column)] = {
            str(stat): clean_value(value)
            for stat, value in description[column].items()
        }

    return {
        "message": "Statistics generated successfully.",
        "statistics": statistics,
    }


def get_missing_value_analysis(
    dataframe: pd.DataFrame,
) -> dict:
    """
    Analyze missing values for every column.
    """

    total_rows = len(dataframe)

    columns = []

    for column in dataframe.columns:
        missing_count = int(
            dataframe[column].isna().sum()
        )

        missing_percentage = (
            (missing_count / total_rows) * 100
            if total_rows > 0
            else 0
        )

        columns.append(
            {
                "column": str(column),
                "missingCount": missing_count,
                "missingPercentage": round(
                    missing_percentage,
                    2,
                ),
            }
        )

    return {
        "totalMissingValues": int(
            dataframe.isna().sum().sum()
        ),
        "columns": columns,
    }


def get_correlation_analysis(
    dataframe: pd.DataFrame,
) -> dict:
    """
    Calculate correlations between numeric columns.
    """

    numeric_dataframe = dataframe.select_dtypes(
        include="number"
    )

    if numeric_dataframe.shape[1] < 2:
        return {
            "message": (
                "At least two numeric columns are required "
                "for correlation analysis."
            ),
            "matrix": {},
        }

    correlation = numeric_dataframe.corr()

    matrix = {}

    for column in correlation.columns:
        matrix[str(column)] = {
            str(index): clean_value(value)
            for index, value in correlation[column].items()
        }

    return {
        "message": "Correlation analysis completed.",
        "matrix": matrix,
    }


def get_categorical_analysis(
    dataframe: pd.DataFrame,
    limit: int = 10,
) -> dict:
    """
    Analyze text/category columns and their most common values.
    """

    categorical_columns = dataframe.select_dtypes(
        include=["object", "category", "string"]
    )

    result = {}

    for column in categorical_columns.columns:
        series = dataframe[column]

        value_counts = (
            series
            .dropna()
            .astype(str)
            .value_counts()
            .head(limit)
        )

        result[str(column)] = {
            "uniqueValues": int(
                series.nunique(dropna=True)
            ),
            "topValues": [
                {
                    "value": str(value),
                    "count": int(count),
                }
                for value, count in value_counts.items()
            ],
        }

    return {
        "message": (
            "Categorical analysis completed."
            if result
            else "No categorical columns found."
        ),
        "columns": result,
    }


def analyze_dataset(dataframe: pd.DataFrame) -> dict:
    """
    Run the standard Ladora Nexus dataset analysis.
    """

    return {
        "statistics": get_basic_statistics(
            dataframe
        ),
        "missingValues": get_missing_value_analysis(
            dataframe
        ),
        "correlations": get_correlation_analysis(
            dataframe
        ),
        "categorical": get_categorical_analysis(
            dataframe
        ),
    }