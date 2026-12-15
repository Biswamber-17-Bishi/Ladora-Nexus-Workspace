"""Universal ingestion for the Data Cleaning workspace.

Turns almost any uploaded file into either:
- a pandas DataFrame (tabular data), or
- raw document text plus an AI-extracted DataFrame (PDF/DOCX/TXT/images/video).
"""

from __future__ import annotations

import csv
import io
import json
import re
from pathlib import Path

import pandas as pd

from services import gemini_client

TABULAR_EXTENSIONS = {".csv", ".tsv", ".xlsx", ".xls", ".json"}
DOCUMENT_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt", ".md"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v", ".mpeg", ".mpg"}

SUPPORTED_EXTENSIONS = (
    TABULAR_EXTENSIONS | DOCUMENT_EXTENSIONS | IMAGE_EXTENSIONS | VIDEO_EXTENSIONS
)

MIME_BY_EXTENSION = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
    ".pdf": "application/pdf",
    ".mp4": "video/mp4",
    ".mov": "video/quicktime",
    ".avi": "video/x-msvideo",
    ".webm": "video/webm",
    ".mkv": "video/x-matroska",
    ".m4v": "video/mp4",
    ".mpeg": "video/mpeg",
    ".mpg": "video/mpeg",
}

# Keep AI prompts bounded; the full text is still stored for download/search.
AI_TEXT_LIMIT = 18_000

AI_TABLE_SCHEMA_PROMPT = """
You convert unstructured content into a clean dataset.

Return ONLY a JSON object with this exact shape:
{
  "columns": ["Column 1", "Column 2"],
  "rows": [["value", "value"], ["value", "value"]],
  "notes": "one short sentence describing what was found"
}

Rules:
- Use the column headers that appear in the source when present.
- One row per record. Never merge two records into one row.
- Keep numbers as numbers (no currency symbols or thousands separators).
- Convert dates to YYYY-MM-DD when unambiguous.
- Do not invent data. Leave a cell empty when the value is not visible/audible.
- If there is no structured data at all, return {"columns": [], "rows": [], "notes": "..."}.
""".strip()


class IngestionError(Exception):
    """Raised when a file cannot be turned into data."""


def ingest_file(
    file_path: Path,
    original_name: str,
    *,
    allow_ai: bool = True,
) -> dict:
    """Ingest an uploaded file and return its parsed representation."""

    extension = Path(original_name).suffix.lower()
    file_path = Path(file_path)

    if extension in {".csv", ".tsv"}:
        dataframe = _read_delimited(file_path, extension)
        return _tabular_result(dataframe, note=f"Parsed {extension[1:].upper()} file.")

    if extension == ".xlsx":
        return _excel_result(file_path)

    if extension == ".xls":
        return _excel_result(file_path)

    if extension == ".json":
        return _json_result(file_path)

    if extension == ".pdf":
        return _pdf_result(file_path, allow_ai=allow_ai)

    if extension == ".docx":
        return _docx_result(file_path, allow_ai=allow_ai)

    if extension == ".doc":
        return _legacy_doc_result(file_path, allow_ai=allow_ai)

    if extension in {".txt", ".md"}:
        return _text_result(file_path, allow_ai=allow_ai)

    if extension in IMAGE_EXTENSIONS:
        if not allow_ai:
            raise IngestionError(
                "Image ingestion needs the AI extractor. Gemini is not available."
            )
        return _image_result(file_path, extension)

    if extension in VIDEO_EXTENSIONS:
        if not allow_ai:
            raise IngestionError(
                "Video ingestion needs the AI extractor. Gemini is not available."
            )
        return _video_result(file_path, extension)

    raise IngestionError(
        "Unsupported file type. Try CSV, TSV, XLSX, XLS, JSON, PDF, DOCX, TXT, "
        "MD, an image, or a video."
    )


# ==========================================
# Tabular readers
# ==========================================

def _read_delimited(file_path: Path, extension: str) -> pd.DataFrame:
    separators = ["\t"] if extension == ".tsv" else [None, ",", ";", "|", "\t"]
    last_error = None

    for separator in separators:
        try:
            dataframe = pd.read_csv(
                file_path,
                sep=separator,
                engine="python" if separator is None else "c",
                encoding="utf-8-sig",
                on_bad_lines="skip",
                skip_blank_lines=True,
            )

            if dataframe.shape[1] >= 1 and dataframe.shape[0] >= 1:
                dataframe.columns = _unique_columns(dataframe.columns)
                return dataframe
        except (UnicodeDecodeError, pd.errors.ParserError, ValueError) as error:
            last_error = error

    # Fall back to a forgiving encoding pass before giving up.
    for encoding in ("latin-1", "cp1252"):
        try:
            dataframe = pd.read_csv(
                file_path,
                sep=None,
                engine="python",
                encoding=encoding,
                on_bad_lines="skip",
            )

            if dataframe.shape[0] >= 1:
                dataframe.columns = _unique_columns(dataframe.columns)
                return dataframe
        except Exception as error:  # noqa: BLE001 - aggregated below
            last_error = error

    raise IngestionError(
        f"Could not parse this delimited file ({last_error or 'unknown error'})."
    )


def _excel_result(file_path: Path) -> dict:
    try:
        sheets = pd.read_excel(file_path, sheet_name=None)
    except Exception as error:  # noqa: BLE001
        raise IngestionError(
            "Could not read this spreadsheet. If it is a legacy .xls file, "
            "re-save it as .xlsx and try again."
        ) from error

    best = None
    best_name = None

    for sheet_name, dataframe in sheets.items():
        if dataframe is None or dataframe.empty:
            continue

        dataframe = dataframe.dropna(how="all").dropna(axis=1, how="all")

        if dataframe.empty:
            continue

        score = dataframe.shape[0] * max(dataframe.shape[1], 1)

        if best is None or score > best.shape[0] * max(best.shape[1], 1):
            best = dataframe
            best_name = sheet_name

    if best is None:
        raise IngestionError("The spreadsheet does not contain any data.")

    best.columns = _unique_columns(best.columns)
    notes = f"Read sheet “{best_name}”."

    if len(sheets) > 1:
        notes += f" {len(sheets)} sheets found; the largest was used."

    return _tabular_result(best, note=notes)


def _json_result(file_path: Path) -> dict:
    try:
        payload = json.loads(file_path.read_text(encoding="utf-8", errors="ignore"))
    except (OSError, json.JSONDecodeError) as error:
        raise IngestionError(f"Could not parse this JSON file: {error}") from error

    if isinstance(payload, list):
        dataframe = pd.json_normalize(payload)
    elif isinstance(payload, dict):
        list_key = next(
            (key for key, value in payload.items() if isinstance(value, list) and value),
            None,
        )

        if list_key is not None:
            dataframe = pd.json_normalize(payload[list_key])
        else:
            dataframe = pd.json_normalize([payload])
    else:
        raise IngestionError("This JSON file does not contain records.")

    if dataframe.empty:
        raise IngestionError("The JSON file does not contain any rows.")

    dataframe.columns = _unique_columns(dataframe.columns)

    return _tabular_result(dataframe, note="Parsed JSON records.")


# ==========================================
# Documents
# ==========================================

def _pdf_result(file_path: Path, *, allow_ai: bool) -> dict:
    tables = []

    try:
        import pdfplumber

        with pdfplumber.open(str(file_path)) as pdf:
            page_count = len(pdf.pages)

            for page_number, page in enumerate(pdf.pages, start=1):
                for table in page.extract_tables() or []:
                    if not table or len(table) < 2:
                        continue

                    header = [
                        _clean_cell(cell) or f"Column {index + 1}"
                        for index, cell in enumerate(table[0])
                    ]

                    rows = [
                        [cell if cell is not None else "" for cell in row]
                        for row in table[1:]
                        if any(cell not in (None, "") for cell in row)
                    ]

                    if rows:
                        tables.append(
                            (
                                len(rows) * len(header),
                                header,
                                rows,
                                page_number,
                            )
                        )
    except Exception:  # noqa: BLE001 - fall through to text extraction
        page_count = 0

    if tables:
        tables.sort(key=lambda item: item[0], reverse=True)
        _, header, rows, page_number = tables[0]
        dataframe = pd.DataFrame(rows, columns=_unique_columns(header))
        note = (
            f"Extracted the largest table from page {page_number} of "
            f"{page_count or '?'} ({len(tables)} tables found)."
        )

        if len(tables) > 1:
            note += " Upload each table separately for cleanest results."

        return _tabular_result(dataframe, note=note)

    text = _pdf_text(file_path)

    if not text.strip():
        raise IngestionError(
            "This PDF has no readable text (it may be a scan). Try exporting "
            "the pages as images and uploading them instead."
        )

    if allow_ai:
        dataframe = _ai_table_from_text(text, source="PDF")
        return _document_result(
            dataframe,
            text,
            kind="document",
            note="No table grid detected — the AI reconstructed a dataset from the PDF text.",
        )

    return _document_result(
        None,
        text,
        kind="document",
        note="No table grid detected in this PDF.",
    )


def _pdf_text(file_path: Path) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(file_path))
        return "\n".join((page.extract_text() or "") for page in reader.pages)
    except Exception:  # noqa: BLE001
        return ""


def _docx_result(file_path: Path, *, allow_ai: bool) -> dict:
    try:
        from docx import Document

        document = Document(str(file_path))
    except Exception as error:  # noqa: BLE001
        raise IngestionError(f"Could not read this DOCX file: {error}") from error

    best = None

    for table in document.tables:
        rows = [
            [_clean_cell(cell.text) for cell in row.cells]
            for row in table.rows
        ]
        rows = [row for row in rows if any(cell for cell in row)]

        if len(rows) < 2:
            continue

        header = [cell or f"Column {index + 1}" for index, cell in enumerate(rows[0])]
        body = [row for row in rows[1:] if any(cell for cell in row)]

        if not body:
            continue

        score = len(body) * len(header)

        if best is None or score > best[0]:
            best = (score, header, body)

    text = "\n".join(
        paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()
    )

    if best is not None:
        _, header, body = best
        dataframe = pd.DataFrame(body, columns=_unique_columns(header))

        if len(document.tables) > 1:
            note = (
                f"Extracted the largest of {len(document.tables)} tables."
            )
        else:
            note = "Extracted the document table."

        return _tabular_result(dataframe, note=note)

    if not text.strip():
        raise IngestionError("This DOCX file does not contain text or tables.")

    if allow_ai:
        dataframe = _ai_table_from_text(text, source="document")
        return _document_result(
            dataframe,
            text,
            kind="document",
            note="No table found — the AI reconstructed a dataset from the document text.",
        )

    return _document_result(
        None,
        text,
        kind="document",
        note="No table found in this document.",
    )


def _legacy_doc_result(file_path: Path, *, allow_ai: bool) -> dict:
    """Best-effort text recovery for legacy .doc files.

    Legacy Word binaries are not plain text; we recover printable runs and let
    the AI reconstruct a table. Re-saving as .docx is always better.
    """

    if not allow_ai:
        raise IngestionError(
            "Legacy .doc files need the AI extractor. Re-save as .docx instead."
        )

    raw = file_path.read_bytes()
    runs = re.findall(rb"[\x20-\x7e\r\n\t]{4,}", raw)
    text = "\n".join(run.decode("latin-1", errors="ignore") for run in runs).strip()

    if len(text) < 30:
        raise IngestionError(
            "Could not read this .doc file. Re-save it as .docx or export it "
            "as PDF and upload that."
        )

    dataframe = _ai_table_from_text(text, source="legacy Word document")

    return _document_result(
        dataframe,
        text,
        kind="document",
        note="Legacy .doc: text recovered best-effort. Re-save as .docx for cleaner extraction.",
    )


def _text_result(file_path: Path, *, allow_ai: bool) -> dict:
    text = file_path.read_text(encoding="utf-8", errors="ignore")

    if not text.strip():
        raise IngestionError("This file is empty.")

    dataframe = _table_from_text(text)

    if dataframe is not None:
        return _tabular_result(dataframe, note="Detected a delimited table in the text.")

    if allow_ai:
        dataframe = _ai_table_from_text(text, source="text file")
        return _document_result(
            dataframe,
            text,
            kind="document",
            note="No delimited table found — the AI reconstructed a dataset from the text.",
        )

    return _document_result(
        None,
        text,
        kind="document",
        note="No delimited table found in this text.",
    )


def _table_from_text(text: str) -> pd.DataFrame | None:
    lines = [line for line in text.splitlines() if line.strip()]

    if len(lines) < 2:
        return None

    sample = "\n".join(lines[:50])

    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
    except csv.Error:
        return None

    try:
        dataframe = pd.read_csv(
            io.StringIO(text),
            sep=dialect.delimiter,
            engine="python",
            on_bad_lines="skip",
        )
    except Exception:  # noqa: BLE001
        return None

    if dataframe.shape[0] < 1 or dataframe.shape[1] < 2:
        return None

    # Guard against prose that happens to contain a comma.
    if dataframe.shape[1] < 3 and dataframe.shape[0] < 3:
        return None

    dataframe.columns = _unique_columns(dataframe.columns)

    return dataframe


# ==========================================
# Media
# ==========================================

def _image_result(file_path: Path, extension: str) -> dict:
    mime_type = MIME_BY_EXTENSION.get(extension, "image/png")

    prompt = (
        "This image comes from a data analysis workflow. Extract any tables, "
        "spreadsheets, receipts, invoices, dashboards, charts or lists you see "
        "into structured rows. If the image is only text, return each line as a "
        "row under a single 'text' column. Include a 'source' column when the "
        "image has multiple sections.\n\n" + AI_TABLE_SCHEMA_PROMPT
    )

    payload = _call_table_extractor(
        prompt,
        media_bytes=file_path.read_bytes(),
        mime_type=mime_type,
    )

    dataframe = _dataframe_from_payload(payload)

    return _document_result(
        dataframe,
        None,
        kind="image",
        note="Extracted with Gemini vision. Check the preview against the image.",
        extraction={"model": gemini_client.MODEL, "type": "image"},
    )


def _video_result(file_path: Path, extension: str) -> dict:
    mime_type = MIME_BY_EXTENSION.get(extension, "video/mp4")

    prompt = (
        "This video comes from a data analysis workflow. Watch the whole video "
        "and extract every dataset, table, spreadsheet, receipt, invoice, chart "
        "or list that is shown on screen, and every set of figures or records "
        "that is spoken.\n\n"
        "Add a 'source' column with the approximate timestamp (for example "
        "'00:12') and whether the data was 'shown' or 'spoken'. Keep repeated "
        "records merged (one row per record).\n\n" + AI_TABLE_SCHEMA_PROMPT
    )

    payload = _call_table_extractor(
        prompt,
        media_path=file_path,
        mime_type=mime_type,
    )

    dataframe = _dataframe_from_payload(payload)

    return _document_result(
        dataframe,
        None,
        kind="video",
        note="Extracted with Gemini video understanding. Verify spoken figures "
        "before relying on them.",
        extraction={"model": gemini_client.MODEL, "type": "video"},
    )


def _ai_table_from_text(text: str, *, source: str) -> pd.DataFrame | None:
    prompt = (
        f"The following text comes from a {source}. Reconstruct the data it "
        "describes into a table. Prefer real records over prose; if the text is "
        "a report, build one row per reported item and keep the key values as "
        "columns.\n\n" + AI_TABLE_SCHEMA_PROMPT + "\n\nTEXT:\n" + text[:AI_TEXT_LIMIT]
    )

    payload = _call_table_extractor(prompt)
    return _dataframe_from_payload(payload)


def _call_table_extractor(
    prompt: str,
    *,
    media_bytes: bytes | None = None,
    media_path: Path | None = None,
    mime_type: str | None = None,
) -> dict:
    try:
        if mime_type:
            raw = gemini_client.generate_from_media(
                prompt,
                media_bytes=media_bytes,
                media_path=media_path,
                mime_type=mime_type,
                system_instruction=(
                    "You are a meticulous data extraction engine. You only "
                    "return the requested JSON. Never add commentary."
                ),
            )
        else:
            raw = gemini_client.generate_text(
                prompt,
                system_instruction=(
                    "You are a meticulous data extraction engine. You only "
                    "return the requested JSON. Never add commentary."
                ),
                temperature=0.1,
            )

            raw = _strip_code_fence(raw)

        if isinstance(raw, str):
            return json.loads(raw)

        return raw
    except json.JSONDecodeError as error:
        raise IngestionError(
            "The AI extractor returned data in an unexpected format. Try again "
            "or upload the source as a spreadsheet."
        ) from error
    except RuntimeError as error:
        raise IngestionError(str(error)) from error


def _strip_code_fence(text: str) -> str:
    text = text.strip()

    if not text.startswith("```"):
        return text

    parts = text.split("```", 2)

    if len(parts) < 2:
        return text

    body = parts[1]

    if body.lstrip().startswith("json"):
        body = body.lstrip()[4:]

    return body.strip()


def _dataframe_from_payload(payload: dict) -> pd.DataFrame | None:
    if not isinstance(payload, dict):
        return None

    columns = payload.get("columns") or []
    rows = payload.get("rows") or []

    if not columns or not rows:
        return None

    width = len(columns)
    normalized_rows = []

    for row in rows:
        if not isinstance(row, list):
            row = [row]

        row = list(row)[:width] + [""] * max(0, width - len(row))
        normalized_rows.append(row)

    dataframe = pd.DataFrame(normalized_rows, columns=_unique_columns(columns))
    dataframe = dataframe.dropna(how="all")

    if dataframe.empty:
        return None

    # Coerce obvious numeric text so charts/profile treat it correctly.
    for column in dataframe.columns:
        if dataframe[column].dtype == object:
            numeric = pd.to_numeric(
                dataframe[column].astype(str).str.replace(",", "", regex=False).str.strip(),
                errors="coerce",
            )

            non_empty = dataframe[column].astype(str).str.strip().replace("", pd.NA).notna()

            if non_empty.any() and numeric[non_empty].notna().mean() >= 0.8:
                dataframe[column] = numeric

    return dataframe


# ==========================================
# Shared helpers
# ==========================================

def _tabular_result(dataframe: pd.DataFrame, *, note: str) -> dict:
    dataframe = _tidy(dataframe)

    if dataframe.empty:
        raise IngestionError("No rows were found in this file.")

    return {
        "dataframe": dataframe,
        "text": None,
        "kind": "tabular",
        "note": note,
        "extraction": {},
    }


def _document_result(
    dataframe: pd.DataFrame | None,
    text: str | None,
    *,
    kind: str,
    note: str,
    extraction: dict | None = None,
) -> dict:
    if dataframe is not None:
        dataframe = _tidy(dataframe)

        if dataframe.empty:
            dataframe = None

    return {
        "dataframe": dataframe,
        "text": text,
        "kind": kind,
        "note": note,
        "extraction": extraction or {},
    }


def _tidy(dataframe: pd.DataFrame) -> pd.DataFrame:
    dataframe = dataframe.copy()
    dataframe.columns = [str(column).strip() for column in dataframe.columns]
    dataframe.columns = _unique_columns(dataframe.columns)
    dataframe = dataframe.dropna(how="all")

    # Drop unnamed, entirely empty index artifacts from spreadsheets.
    keep = [
        column
        for column in dataframe.columns
        if not str(column).startswith("Unnamed:") or dataframe[column].notna().any()
    ]

    if keep:
        dataframe = dataframe[keep]

    return dataframe.reset_index(drop=True)


def _unique_columns(columns) -> list[str]:
    seen: dict[str, int] = {}
    output: list[str] = []

    for index, column in enumerate(columns):
        name = str(column).strip()

        if not name or name.lower().startswith("unnamed:"):
            name = f"Column {index + 1}"

        if name in seen:
            seen[name] += 1
            name = f"{name} ({seen[name]})"
        else:
            seen[name] = 0

        output.append(name)

    return output


def _clean_cell(value) -> str:
    if value is None:
        return ""

    return re.sub(r"\s+", " ", str(value)).strip()
