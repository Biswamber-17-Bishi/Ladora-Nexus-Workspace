from pathlib import Path

import pandas as pd


ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


def load_dataset(file_path: str) -> pd.DataFrame:
    """
    Load a CSV or Excel dataset.
    """

    path = Path(file_path)

    if not path.exists():
        raise ValueError("Dataset file does not exist.")

    extension = path.suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError(
            "Unsupported file type. Please upload CSV or Excel."
        )

    try:
        if extension == ".csv":
            dataframe = pd.read_csv(path)
        else:
            dataframe = pd.read_excel(path)

    except Exception as error:
        raise ValueError(
            f"Unable to read dataset: {error}"
        ) from error

    if dataframe.empty:
        raise ValueError("The uploaded dataset is empty.")

    return dataframe


def get_dataset_summary(dataframe: pd.DataFrame) -> dict:
    """
    Return general information about the dataset.
    """

    rows, columns = dataframe.shape

    column_info = []

    for column in dataframe.columns:
        column_info.append(
            {
                "name": str(column),
                "type": str(dataframe[column].dtype),
                "missing": int(
                    dataframe[column].isna().sum()
                ),
                "unique": int(
                    dataframe[column].nunique(
                        dropna=True
                    )
                ),
            }
        )

    return {
        "rows": int(rows),
        "columns": int(columns),
        "columnInfo": column_info,
        "totalMissingValues": int(
            dataframe.isna().sum().sum()
        ),
    }


def get_dataset_preview(
    dataframe: pd.DataFrame,
    limit: int = 10,
) -> list:
    """
    Return the first rows of the dataset.
    """

    preview = dataframe.head(limit).copy()

    preview = preview.astype(object).where(
        pd.notnull(preview),
        None,
    )

    return preview.to_dict(orient="records")