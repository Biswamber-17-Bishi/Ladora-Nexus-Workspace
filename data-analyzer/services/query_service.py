import re

import pandas as pd


# ==========================================
# Text Helpers
# ==========================================

def normalize_text(value: str) -> str:
    """
    Convert text into a normalized format
    for easier comparison.
    """

    value = str(value).lower()
    value = value.replace("_", " ")
    value = value.replace("-", " ")
    value = re.sub(r"\s+", " ", value)

    return value.strip()


# ==========================================
# Column Detection
# ==========================================

def detect_columns(
    dataframe: pd.DataFrame,
    question: str,
) -> list:
    """
    Detect all dataset columns mentioned
    in the user's question.
    """

    question_normalized = normalize_text(
        question
    )

    matches = []

    for column in dataframe.columns:

        column_normalized = normalize_text(
            column
        )

        if column_normalized in question_normalized:
            matches.append(
                (
                    len(column_normalized),
                    column,
                )
            )

            continue

        words = [
            word
            for word in column_normalized.split()
            if len(word) > 2
        ]

        if (
            words
            and all(
                word in question_normalized
                for word in words
            )
        ):
            matches.append(
                (
                    len(column_normalized),
                    column,
                )
            )

    matches.sort(
        key=lambda item: item[0],
        reverse=True,
    )

    return [
        item[1]
        for item in matches
    ]


def detect_column(
    dataframe: pd.DataFrame,
    question: str,
):
    """
    Detect the best matching column.
    """

    columns = detect_columns(
        dataframe,
        question,
    )

    if not columns:
        return None

    return columns[0]


# ==========================================
# Numeric Validation
# ==========================================

def require_numeric(
    series: pd.Series,
    column,
):
    """
    Ensure a column is numeric.
    """

    if not pd.api.types.is_numeric_dtype(
        series
    ):
        raise ValueError(
            f"'{column}' is not a numeric column."
        )


# ==========================================
# Name Column Detection
# ==========================================

def find_name_column(
    dataframe: pd.DataFrame,
):
    """
    Find a likely person/entity name column.
    """

    preferred_names = [
        "employee name",
        "full name",
        "employee",
        "name",
        "customer name",
        "product name",
        "student name",
    ]

    normalized_columns = {
        normalize_text(column): column
        for column in dataframe.columns
    }

    for candidate in preferred_names:

        if candidate in normalized_columns:
            return normalized_columns[
                candidate
            ]

    return None


# ==========================================
# Category Column Detection
# ==========================================

def find_category_column(
    dataframe: pd.DataFrame,
    question: str,
    excluded_columns=None,
):
    """
    Find a likely categorical column mentioned
    in the question.
    """

    excluded_columns = (
        excluded_columns or []
    )

    detected = detect_columns(
        dataframe,
        question,
    )

    for column in detected:

        if column in excluded_columns:
            continue

        if not pd.api.types.is_numeric_dtype(
            dataframe[column]
        ):
            return column

    return None


# ==========================================
# Number Extraction
# ==========================================

def extract_number(
    question: str,
):
    """
    Extract the first numeric value from
    the user's question.
    """

    match = re.search(
        r"-?\d+(?:,\d{3})*(?:\.\d+)?",
        question,
    )

    if not match:
        return None

    value = match.group(
        0
    ).replace(",", "")

    return float(value)


# ==========================================
# Top / Bottom N Extraction
# ==========================================

def extract_limit(
    question: str,
    default: int = 5,
):
    """
    Extract N from questions such as
    'top 5 employees'.
    """

    patterns = [
        r"\btop\s+(\d+)",
        r"\bbottom\s+(\d+)",
        r"\bhighest\s+(\d+)",
        r"\blowest\s+(\d+)",
        r"\bfirst\s+(\d+)",
    ]

    for pattern in patterns:

        match = re.search(
            pattern,
            question,
        )

        if match:
            return min(
                int(match.group(1)),
                50,
            )

    return default


# ==========================================
# JSON-safe Value
# ==========================================

def safe_value(value):
    """
    Convert Pandas / NumPy values into
    JSON-friendly Python values.
    """

    if pd.isna(value):
        return None

    if hasattr(
        value,
        "item",
    ):
        try:
            return value.item()
        except Exception:
            pass

    return value


# ==========================================
# Dataset Summary
# ==========================================

def dataset_summary(
    dataframe: pd.DataFrame,
):
    """
    Generate a useful overall dataset summary.
    """

    numeric_columns = (
        dataframe
        .select_dtypes(
            include="number"
        )
        .columns
        .tolist()
    )

    categorical_columns = [
        column
        for column in dataframe.columns
        if column not in numeric_columns
    ]

    missing_values = int(
        dataframe
        .isna()
        .sum()
        .sum()
    )

    duplicate_rows = int(
        dataframe
        .duplicated()
        .sum()
    )

    return {
        "answer": (
            f"The dataset contains "
            f"{len(dataframe)} rows and "
            f"{len(dataframe.columns)} columns. "
            f"It has {len(numeric_columns)} numeric "
            f"columns, {len(categorical_columns)} "
            f"non-numeric columns, "
            f"{missing_values} missing values and "
            f"{duplicate_rows} duplicate rows."
        ),

        "type": "dataset_summary",

        "rows": len(dataframe),

        "columns": len(
            dataframe.columns
        ),

        "numericColumns": [
            str(column)
            for column in numeric_columns
        ],

        "categoricalColumns": [
            str(column)
            for column
            in categorical_columns
        ],

        "missingValues":
            missing_values,

        "duplicateRows":
            duplicate_rows,
    }


# ==========================================
# Ask Dataset
# ==========================================

def ask_dataset(
    dataframe: pd.DataFrame,
    question: str,
) -> dict:

    # ==========================================
    # Validation
    # ==========================================

    if dataframe.empty:
        raise ValueError(
            "Dataset is empty."
        )

    if (
        not question
        or not question.strip()
    ):
        raise ValueError(
            "Question is required."
        )

    question_lower = normalize_text(
        question
    )

    # ==========================================
    # Dataset Summary
    # ==========================================

    if (
        "dataset summary" in question_lower
        or "summarize dataset" in question_lower
        or "summarise dataset" in question_lower
        or "summary of this dataset" in question_lower
        or "summary of the dataset" in question_lower
        or "overview of dataset" in question_lower
        or "overview of the dataset" in question_lower
    ):
        return dataset_summary(
            dataframe
        )

    # ==========================================
    # Row Count
    # ==========================================

    if (
        "how many rows" in question_lower
        or "number of rows" in question_lower
        or "total rows" in question_lower
        or "row count" in question_lower
    ):

        value = len(
            dataframe
        )

        return {
            "answer": (
                f"The dataset contains "
                f"{value} rows."
            ),
            "type": "count",
            "value": value,
        }

    # ==========================================
    # Column Count
    # ==========================================

    if (
        "how many columns" in question_lower
        or "number of columns" in question_lower
        or "total columns" in question_lower
        or "column count" in question_lower
    ):

        value = len(
            dataframe.columns
        )

        return {
            "answer": (
                f"The dataset contains "
                f"{value} columns."
            ),
            "type": "count",
            "value": value,
        }

    # ==========================================
    # List Columns
    # ==========================================

    if (
        "show columns" in question_lower
        or "list columns" in question_lower
        or "column names" in question_lower
        or "what columns" in question_lower
    ):

        columns = [
            str(column)
            for column in dataframe.columns
        ]

        return {
            "answer": (
                "The dataset contains these columns: "
                + ", ".join(columns)
                + "."
            ),
            "type": "columns",
            "columns": columns,
        }

    # ==========================================
    # Numeric Columns
    # ==========================================

    if (
        "numeric columns" in question_lower
        or "numerical columns" in question_lower
        or "number columns" in question_lower
    ):

        columns = (
            dataframe
            .select_dtypes(
                include="number"
            )
            .columns
            .astype(str)
            .tolist()
        )

        return {
            "answer": (
                "The numeric columns are: "
                + (
                    ", ".join(columns)
                    if columns
                    else "none"
                )
                + "."
            ),
            "type": "numeric_columns",
            "columns": columns,
        }

    # ==========================================
    # Employee Count
    # ==========================================

    if (
        "how many employees" in question_lower
        or "number of employees" in question_lower
        or "total employees" in question_lower
        or "employee count" in question_lower
    ):

        name_column = find_name_column(
            dataframe
        )

        if name_column is not None:

            count = int(
                dataframe[
                    name_column
                ]
                .dropna()
                .nunique()
            )

        else:
            count = len(
                dataframe
            )

        return {
            "answer": (
                f"The dataset contains "
                f"{count} employees."
            ),
            "type": "employee_count",
            "value": count,
        }

    # ==========================================
    # Missing Values
    # ==========================================

    if (
        "missing values" in question_lower
        or "missing data" in question_lower
        or "null values" in question_lower
        or "null data" in question_lower
    ):

        missing = (
            dataframe
            .isna()
            .sum()
        )

        result = {
            str(column):
                int(value)
            for column, value
            in missing.items()
        }

        total_missing = int(
            missing.sum()
        )

        if (
            "most" in question_lower
            or "highest" in question_lower
        ):

            column = missing.idxmax()

            value = int(
                missing.max()
            )

            return {
                "answer": (
                    f"'{column}' has the most "
                    f"missing values with {value}."
                ),
                "type": "missing_maximum",
                "column": str(column),
                "value": value,
                "missingByColumn":
                    result,
            }

        return {
            "answer": (
                f"The dataset contains "
                f"{total_missing} missing values "
                f"in total."
            ),
            "type": "missing_values",
            "total": total_missing,
            "missingByColumn":
                result,
        }

    # ==========================================
    # Duplicate Rows
    # ==========================================

    if (
        "duplicate rows" in question_lower
        or "duplicates" in question_lower
        or "duplicate records" in question_lower
    ):

        count = int(
            dataframe
            .duplicated()
            .sum()
        )

        return {
            "answer": (
                f"The dataset contains "
                f"{count} duplicate rows."
            ),
            "type": "duplicates",
            "value": count,
        }

    # ==========================================
    # Correlation
    # ==========================================

    if (
        "correlation" in question_lower
        or "correlated" in question_lower
        or "relationship between" in question_lower
    ):

        columns = detect_columns(
            dataframe,
            question_lower,
        )

        numeric_columns = [
            column
            for column in columns
            if pd.api.types.is_numeric_dtype(
                dataframe[column]
            )
        ]

        if len(
            numeric_columns
        ) < 2:

            return {
                "answer": (
                    "Please mention two numeric "
                    "columns to calculate correlation."
                ),
                "type": "unknown",
            }

        column_one = numeric_columns[0]
        column_two = numeric_columns[1]

        correlation = (
            dataframe[
                [
                    column_one,
                    column_two,
                ]
            ]
            .corr()
            .iloc[0, 1]
        )

        if pd.isna(
            correlation
        ):
            return {
                "answer": (
                    "Correlation could not be "
                    "calculated for these columns."
                ),
                "type":
                    "correlation",
                "columns": [
                    str(column_one),
                    str(column_two),
                ],
                "value": None,
            }

        correlation = float(
            correlation
        )

        strength = abs(
            correlation
        )

        if strength >= 0.7:
            description = "strong"

        elif strength >= 0.4:
            description = "moderate"

        elif strength >= 0.2:
            description = "weak"

        else:
            description = "very weak"

        direction = (
            "positive"
            if correlation > 0
            else "negative"
            if correlation < 0
            else "neutral"
        )

        return {
            "answer": (
                f"The correlation between "
                f"{column_one} and {column_two} "
                f"is {correlation:.3f}. "
                f"This indicates a {description} "
                f"{direction} relationship."
            ),
            "type": "correlation",
            "columns": [
                str(column_one),
                str(column_two),
            ],
            "value": correlation,
            "strength": description,
            "direction": direction,
        }

    # ==========================================
    # Detect Mentioned Columns
    # ==========================================

    detected_columns = detect_columns(
        dataframe,
        question_lower,
    )

    detected_column = (
        detected_columns[0]
        if detected_columns
        else None
    )

    # ==========================================
    # Top / Bottom N
    # ==========================================

    if (
        "top " in question_lower
        or "bottom " in question_lower
    ):

        numeric_column = None

        for column in detected_columns:

            if pd.api.types.is_numeric_dtype(
                dataframe[column]
            ):
                numeric_column = column
                break

        if numeric_column is None:

            return {
                "answer": (
                    "Please mention a numeric column "
                    "for the ranking."
                ),
                "type": "unknown",
            }

        limit = extract_limit(
            question_lower
        )

        ascending = (
            "bottom" in question_lower
        )

        ranked = (
            dataframe
            .dropna(
                subset=[
                    numeric_column
                ]
            )
            .sort_values(
                by=numeric_column,
                ascending=ascending,
            )
            .head(limit)
        )

        name_column = find_name_column(
            dataframe
        )

        records = []

        for _, row in ranked.iterrows():

            record = {
                "value": safe_value(
                    row[
                        numeric_column
                    ]
                )
            }

            if name_column is not None:

                record["name"] = str(
                    row[
                        name_column
                    ]
                )

            records.append(
                record
            )

        ranking_type = (
            "bottom"
            if ascending
            else "top"
        )

        if name_column is not None:

            text = ", ".join(
                f"{record['name']} "
                f"({record['value']})"
                for record in records
            )

        else:

            text = ", ".join(
                str(
                    record["value"]
                )
                for record in records
            )

        return {
            "answer": (
                f"The {ranking_type} {limit} "
                f"records by {numeric_column} are: "
                f"{text}."
            ),
            "type": (
                f"{ranking_type}_records"
            ),
            "column":
                str(numeric_column),
            "limit": limit,
            "records": records,
        }

    # ==========================================
    # Conditional Count
    #
    # Example:
    # how many employees have salary above 50000
    # ==========================================

    comparison_patterns = {
        "greater": [
            "above",
            "greater than",
            "more than",
            "over",
            "higher than",
        ],

        "less": [
            "below",
            "less than",
            "under",
            "lower than",
        ],

        "equal": [
            "equal to",
            "equals",
            "exactly",
        ],
    }

    comparison_type = None

    for key, phrases in (
        comparison_patterns.items()
    ):

        if any(
            phrase in question_lower
            for phrase in phrases
        ):
            comparison_type = key
            break

    if (
        comparison_type is not None
        and detected_column is not None
    ):

        series = dataframe[
            detected_column
        ]

        if pd.api.types.is_numeric_dtype(
            series
        ):

            number = extract_number(
                question_lower
            )

            if number is not None:

                if comparison_type == "greater":

                    mask = (
                        series > number
                    )

                elif comparison_type == "less":

                    mask = (
                        series < number
                    )

                else:

                    mask = (
                        series == number
                    )

                count = int(
                    mask.sum()
                )

                return {
                    "answer": (
                        f"{count} records match "
                        f"the condition for "
                        f"{detected_column}."
                    ),
                    "type":
                        "conditional_count",
                    "column":
                        str(detected_column),
                    "operator":
                        comparison_type,
                    "threshold":
                        number,
                    "count":
                        count,
                }

    # ==========================================
    # Grouped Analysis
    #
    # average salary by department
    # total sales by region
    # ==========================================

    aggregation_type = None

    if (
        "average" in question_lower
        or "mean" in question_lower
    ):
        aggregation_type = "mean"

    elif (
        "total" in question_lower
        or "sum" in question_lower
    ):
        aggregation_type = "sum"

    elif (
        "maximum" in question_lower
        or "highest" in question_lower
    ):
        aggregation_type = "max"

    elif (
        "minimum" in question_lower
        or "lowest" in question_lower
    ):
        aggregation_type = "min"

    if (
        aggregation_type is not None
        and " by " in f" {question_lower} "
        and len(detected_columns) >= 2
    ):

        numeric_column = None
        category_column = None

        for column in detected_columns:

            if (
                numeric_column is None
                and pd.api.types.is_numeric_dtype(
                    dataframe[column]
                )
            ):
                numeric_column = column

            elif (
                category_column is None
                and not pd.api.types.is_numeric_dtype(
                    dataframe[column]
                )
            ):
                category_column = column

        if (
            numeric_column is not None
            and category_column is not None
        ):

            grouped = (
                dataframe
                .groupby(
                    category_column,
                    dropna=False,
                )[
                    numeric_column
                ]
                .agg(
                    aggregation_type
                )
                .sort_values(
                    ascending=False
                )
            )

            records = []

            for category, value in (
                grouped.items()
            ):

                records.append(
                    {
                        "category":
                            str(category),

                        "value":
                            safe_value(
                                value
                            ),
                    }
                )

            readable_operation = {
                "mean": "average",
                "sum": "total",
                "max": "maximum",
                "min": "minimum",
            }[
                aggregation_type
            ]

            text = ", ".join(
                f"{record['category']}: "
                f"{record['value']:,.2f}"
                for record in records[:20]
            )

            return {
                "answer": (
                    f"The {readable_operation} "
                    f"{numeric_column} by "
                    f"{category_column} is: "
                    f"{text}."
                ),

                "type":
                    "grouped_analysis",

                "operation":
                    aggregation_type,

                "valueColumn":
                    str(numeric_column),

                "groupColumn":
                    str(category_column),

                "records":
                    records[:50],
            }

    # ==========================================
    # No Column Detected
    # ==========================================

    if detected_column is None:

        return {
            "answer": (
                "I could not determine which dataset "
                "column your question refers to. "
                "Try mentioning one of the column "
                "names in your question."
            ),

            "type": "unknown",

            "availableColumns": [
                str(column)
                for column
                in dataframe.columns
            ],
        }

    series = dataframe[
        detected_column
    ]

    # ==========================================
    # Average
    # ==========================================

    if (
        "average" in question_lower
        or "mean" in question_lower
    ):

        require_numeric(
            series,
            detected_column,
        )

        value = series.mean()

        return {
            "answer": (
                f"The average {detected_column} "
                f"is {value:,.2f}."
            ),

            "type": "average",

            "column":
                str(detected_column),

            "value":
                float(value),
        }

    # ==========================================
    # Maximum
    # ==========================================

    if (
        "highest" in question_lower
        or "maximum" in question_lower
        or "max" in question_lower.split()
        or "largest" in question_lower
    ):

        require_numeric(
            series,
            detected_column,
        )

        value = series.max()

        # --------------------------------------
        # Who has highest?
        # --------------------------------------

        if (
            "who" in question_lower
            or "which employee" in question_lower
            or "which person" in question_lower
        ):

            name_column = find_name_column(
                dataframe
            )

            if name_column is not None:

                rows = dataframe[
                    dataframe[
                        detected_column
                    ]
                    == value
                ]

                names = (
                    rows[
                        name_column
                    ]
                    .dropna()
                    .astype(str)
                    .tolist()
                )

                if names:

                    names_text = ", ".join(
                        names
                    )

                    return {
                        "answer": (
                            f"{names_text} has the "
                            f"highest {detected_column} "
                            f"of {value:,.2f}."
                        ),

                        "type":
                            "maximum_record",

                        "column":
                            str(
                                detected_column
                            ),

                        "value":
                            float(value),

                        "names":
                            names,
                    }

        return {
            "answer": (
                f"The highest {detected_column} "
                f"is {value:,.2f}."
            ),

            "type": "maximum",

            "column":
                str(detected_column),

            "value":
                float(value),
        }

    # ==========================================
    # Minimum
    # ==========================================

    if (
        "lowest" in question_lower
        or "minimum" in question_lower
        or "min" in question_lower.split()
        or "smallest" in question_lower
    ):

        require_numeric(
            series,
            detected_column,
        )

        value = series.min()

        # --------------------------------------
        # Who has lowest?
        # --------------------------------------

        if (
            "who" in question_lower
            or "which employee" in question_lower
            or "which person" in question_lower
        ):

            name_column = find_name_column(
                dataframe
            )

            if name_column is not None:

                rows = dataframe[
                    dataframe[
                        detected_column
                    ]
                    == value
                ]

                names = (
                    rows[
                        name_column
                    ]
                    .dropna()
                    .astype(str)
                    .tolist()
                )

                if names:

                    names_text = ", ".join(
                        names
                    )

                    return {
                        "answer": (
                            f"{names_text} has the "
                            f"lowest {detected_column} "
                            f"of {value:,.2f}."
                        ),

                        "type":
                            "minimum_record",

                        "column":
                            str(
                                detected_column
                            ),

                        "value":
                            float(value),

                        "names":
                            names,
                    }

        return {
            "answer": (
                f"The lowest {detected_column} "
                f"is {value:,.2f}."
            ),

            "type": "minimum",

            "column":
                str(detected_column),

            "value":
                float(value),
        }

    # ==========================================
    # Sum / Total
    # ==========================================

    if (
        "total" in question_lower
        or "sum" in question_lower
    ):

        require_numeric(
            series,
            detected_column,
        )

        value = series.sum()

        return {
            "answer": (
                f"The total {detected_column} "
                f"is {value:,.2f}."
            ),

            "type": "sum",

            "column":
                str(detected_column),

            "value":
                float(value),
        }

    # ==========================================
    # Median
    # ==========================================

    if (
        "median" in question_lower
    ):

        require_numeric(
            series,
            detected_column,
        )

        value = series.median()

        return {
            "answer": (
                f"The median {detected_column} "
                f"is {value:,.2f}."
            ),

            "type": "median",

            "column":
                str(detected_column),

            "value":
                float(value),
        }

    # ==========================================
    # Unique Values
    # ==========================================

    if (
        "unique" in question_lower
        or "different" in question_lower
        or "distinct" in question_lower
    ):

        values = (
            series
            .dropna()
            .astype(str)
            .unique()
            .tolist()
        )

        preview_values = (
            values[:50]
        )

        values_text = ", ".join(
            preview_values[:20]
        )

        return {
            "answer": (
                f"{detected_column} contains "
                f"{len(values)} unique values. "
                f"Examples: {values_text}."
            ),

            "type": "unique",

            "column":
                str(detected_column),

            "count":
                len(values),

            "values":
                preview_values,
        }

    # ==========================================
    # Column Missing Values
    # ==========================================

    if (
        "missing" in question_lower
        or "null" in question_lower
    ):

        value = int(
            series
            .isna()
            .sum()
        )

        return {
            "answer": (
                f"{detected_column} contains "
                f"{value} missing values."
            ),

            "type":
                "column_missing_values",

            "column":
                str(detected_column),

            "value":
                value,
        }

    # ==========================================
    # Unknown Operation
    # ==========================================

    return {
        "answer": (
            f"I identified the column "
            f"'{detected_column}', but I could not "
            "determine the requested analysis. "
            "Try asking for average, total, highest, "
            "lowest, median, unique values, ranking, "
            "missing values, grouping or correlation."
        ),

        "type": "unknown",

        "column":
            str(detected_column),
    }