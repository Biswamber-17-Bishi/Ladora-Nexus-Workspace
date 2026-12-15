from pathlib import Path
import uuid

import matplotlib

# Required for running Matplotlib inside a web server
matplotlib.use("Agg")

import matplotlib.pyplot as plt
import pandas as pd


def generate_chart(
    dataframe: pd.DataFrame,
    chart_type: str,
    x_column: str,
    y_column: str | None,
    generated_dir: Path,
) -> dict:
    """
    Generate a chart from the uploaded dataset.
    """

    if x_column not in dataframe.columns:
        raise ValueError(
            f"Column '{x_column}' does not exist."
        )

    chart_type = chart_type.lower().strip()

    supported_charts = {
        "bar",
        "line",
        "scatter",
        "histogram",
    }

    if chart_type not in supported_charts:
        raise ValueError(
            "Supported charts: bar, line, scatter, histogram."
        )

    # Histogram only needs one column
    if chart_type != "histogram":
        if not y_column:
            raise ValueError(
                "Y column is required for this chart."
            )

        if y_column not in dataframe.columns:
            raise ValueError(
                f"Column '{y_column}' does not exist."
            )

    generated_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    chart_id = str(uuid.uuid4())

    filename = f"{chart_id}.png"

    file_path = generated_dir / filename

    fig, ax = plt.subplots(
        figsize=(10, 6)
    )

    try:

        # ==========================
        # Bar Chart
        # ==========================

        if chart_type == "bar":

            if not pd.api.types.is_numeric_dtype(
                dataframe[y_column]
            ):
                raise ValueError(
                    "Bar chart Y column must be numeric."
                )

            chart_data = (
                dataframe
                .groupby(
                    x_column,
                    dropna=False,
                )[y_column]
                .mean()
                .sort_values(
                    ascending=False
                )
                .head(20)
            )

            chart_data.plot(
                kind="bar",
                ax=ax,
            )

            ax.set_ylabel(
                f"Average {y_column}"
            )

        # ==========================
        # Line Chart
        # ==========================

        elif chart_type == "line":

            if not pd.api.types.is_numeric_dtype(
                dataframe[y_column]
            ):
                raise ValueError(
                    "Line chart Y column must be numeric."
                )

            ax.plot(
                dataframe[x_column],
                dataframe[y_column],
                marker="o",
            )

            ax.set_ylabel(y_column)

        # ==========================
        # Scatter Chart
        # ==========================

        elif chart_type == "scatter":

            if not (
                pd.api.types.is_numeric_dtype(
                    dataframe[x_column]
                )
                and
                pd.api.types.is_numeric_dtype(
                    dataframe[y_column]
                )
            ):
                raise ValueError(
                    "Scatter chart requires two numeric columns."
                )

            ax.scatter(
                dataframe[x_column],
                dataframe[y_column],
            )

            ax.set_ylabel(y_column)

        # ==========================
        # Histogram
        # ==========================

        elif chart_type == "histogram":

            if not pd.api.types.is_numeric_dtype(
                dataframe[x_column]
            ):
                raise ValueError(
                    "Histogram requires a numeric column."
                )

            values = (
                dataframe[x_column]
                .dropna()
            )

            ax.hist(
                values,
                bins=10,
                edgecolor="black",
            )

            ax.set_ylabel("Frequency")

        # ==========================
        # Labels
        # ==========================

        ax.set_xlabel(x_column)

        if chart_type == "histogram":
            title = (
                f"{x_column} Distribution"
            )
        else:
            title = (
                f"{y_column} by {x_column}"
            )

        ax.set_title(title)

        ax.grid(
            alpha=0.2
        )

        fig.tight_layout()

        fig.savefig(
            file_path,
            dpi=150,
            bbox_inches="tight",
        )

    finally:
        plt.close(fig)

    return {
        "id": chart_id,
        "type": chart_type,
        "xColumn": x_column,
        "yColumn": y_column,
        "filename": filename,
        "url": f"/generated/{filename}",
    }