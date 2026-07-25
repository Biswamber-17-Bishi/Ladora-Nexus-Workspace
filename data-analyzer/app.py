from pathlib import Path
import shutil
import uuid

import pandas as pd

from fastapi import (
    FastAPI,
    File,
    HTTPException,
    UploadFile,
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from services.dataset_service import (
    get_dataset_preview,
    get_dataset_summary,
    load_dataset,
)

from services.analysis_service import analyze_dataset
from services.chart_service import generate_chart
from services.query_service import ask_dataset


# ==========================================
# Application
# ==========================================

app = FastAPI(
    title="Ladora Nexus Data Analyzer",
    description="Python data analysis service for Ladora Nexus",
    version="1.0.0",
)


# ==========================================
# CORS
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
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