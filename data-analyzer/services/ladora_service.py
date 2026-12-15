"""Ladora — the dataset-aware assistant and cleaning planner.

Ladora answers questions about the uploaded dataset and turns natural-language
cleaning instructions into a validated JSON operation plan.
"""

from __future__ import annotations

import json

import pandas as pd

from services import gemini_client
from services.cleaning_service import (
    OPERATION_CATALOG,
    OPERATION_LABELS,
    CleaningError,
)

LADORA_SYSTEM = """You are Ladora, the AI data analyst inside Ladora Nexus.

You help people prepare and understand datasets. You are precise, practical
and honest about uncertainty.

Rules:
- Base claims on the dataset context you are given, never on guesses.
- When you spot a data-quality problem, name the exact column and explain the
  business impact in one short sentence.
- Prefer concrete, executable cleaning instructions over vague advice.
- Never claim you changed the data — the user applies your suggestions.
- Use short Markdown (bold labels, compact lists). No code blocks unless asked.
- If the dataset cannot answer a question, say what is missing."""

PLAN_SYSTEM = """You are the cleaning planner for Ladora Nexus.

You receive a dataset schema, a quality report and a user instruction. You
return a JSON object describing a short, safe cleaning plan.

Output shape:
{
  "explanation": "1-3 sentences describing what will change and why",
  "operations": [
    {"op": "operation_name", "column": "Column name", "...": "parameters"}
  ],
  "warnings": ["optional caveats"]
}

Rules:
- Use ONLY the operations listed below — never invent an operation.
- Use the exact column names from the schema (case-sensitive).
- Order matters: clean headers/values before filtering or filling.
- Keep the plan minimal: 1-8 operations. Do not add steps the user did not ask
  for, except an obvious prerequisite (e.g. trim before replacing).
- Never write code, SQL, regular expressions or shell commands.
- If the instruction is ambiguous, choose the safest interpretation and note it
  in "warnings".
- Return valid JSON only.
- Every explicit request in the instruction must appear in the plan. Do not
  silently drop a requested step.

Common mappings:
- "clean/fix/normalise headers|column names" -> normalize_headers
- "trim spaces / remove extra spaces" -> trim_text
- "remove/drop duplicates" -> drop_duplicates
- "blank/empty rows" -> drop_empty_rows; "empty columns" -> drop_empty_columns
- "fill missing X with mean/median/mode/previous value/0/Unknown" -> fill_missing
  with the matching method and column
- "drop rows with missing values" -> drop_missing
- "capitalize/capitalise/lowercase/uppercase column X" -> title_case / lowercase_text / uppercase_text
- "numbers stored as text / make X numeric / convert X to a number" -> convert_type
- "date formats" -> standardize_dates
- "remove/cap outliers" -> clip_outliers; "remove outlier rows" -> remove_outlier_rows
- "keep only rows where ..." -> filter_rows
- "sort by X" -> sort_values
- "combine/merge columns" -> combine_columns; "split column" -> split_column
- "replace X with Y" -> replace_values
- "remove a column" -> drop_columns

Operations:
%s
""" % OPERATION_CATALOG


def _dataset_context(record: dict, dataframe: pd.DataFrame, *, sample_rows: int = 8) -> str:
    profile = record.get("profile") or {}
    parts = [
        f"File: {record.get('originalName')} ({record.get('kind')})",
        f"Rows: {int(dataframe.shape[0])} · Columns: {int(dataframe.shape[1])}",
        f"Quality score: {profile.get('qualityScore', '?')}/100 ({profile.get('verdict', 'unknown')})",
        "",
        "Columns (name — type — missing):",
    ]

    missing_by_column = profile.get("missingByColumn") or {}

    for column in dataframe.columns:
        dtype = str(dataframe[column].dtype)
        missing = int(dataframe[column].isna().sum())
        parts.append(f"- {column} — {dtype} — {missing} missing")

    issues = profile.get("issues") or []

    if issues:
        parts.append("")
        parts.append("Detected issues:")

        for issue in issues[:10]:
            parts.append(f"- [{issue.get('severity')}] {issue.get('message')}")

    parts.append("")
    parts.append(f"Sample rows (first {sample_rows}):")

    try:
        sample = dataframe.head(sample_rows)

        for _, row in sample.iterrows():
            cells = []

            for column in dataframe.columns:
                value = row[column]

                if pd.isna(value):
                    value = ""

                text = str(value).replace("\n", " ").strip()

                if len(text) > 120:
                    text = text[:117] + "..."

                cells.append(f"{column}={text}")

            parts.append("- " + " | ".join(cells))
    except Exception:  # noqa: BLE001 - context is best-effort
        pass

    return "\n".join(parts)


def plan_cleaning(record: dict, dataframe: pd.DataFrame, instruction: str) -> dict:
    """Ask Gemini for a validated cleaning plan."""

    instruction = (instruction or "").strip()

    if not instruction:
        raise CleaningError("Describe the cleaning step you want.")

    context = _dataset_context(record, dataframe)
    prompt = (
        f"DATASET\n{context}\n\n"
        f"USER INSTRUCTION\n{instruction}\n\n"
        "Return the cleaning plan JSON now."
    )

    try:
        payload = gemini_client.generate_json(
            prompt,
            system_instruction=PLAN_SYSTEM,
            temperature=0.1,
        )
    except Exception as error:  # noqa: BLE001
        raise CleaningError(
            f"Ladora could not reach the AI planner: {error}"
        ) from error

    if not isinstance(payload, dict):
        raise CleaningError("The AI planner returned an unexpected response.")

    explanation = str(payload.get("explanation") or "").strip()
    raw_operations = payload.get("operations") or payload.get("plan") or []
    warnings = [
        str(item).strip()
        for item in (payload.get("warnings") or [])
        if str(item).strip()
    ]

    if not isinstance(raw_operations, list):
        raw_operations = []

    operations = []
    existing_columns = {str(column) for column in dataframe.columns}

    for index, operation in enumerate(raw_operations, start=1):
        if not isinstance(operation, dict):
            warnings.append(f"Step {index} was not an object and was ignored.")
            continue

        name = str(operation.get("op") or operation.get("operation") or "").strip()

        if name not in OPERATION_LABELS:
            warnings.append(f"Step {index}: unsupported operation “{name}” ignored.")
            continue

        referenced = []
        column = operation.get("column")

        if isinstance(column, str) and column.strip():
            referenced.append(column.strip())

        columns = operation.get("columns")

        if isinstance(columns, list):
            referenced.extend(str(item).strip() for item in columns)

        unknown = [item for item in referenced if item and item not in existing_columns]

        if unknown:
            warnings.append(
                f"Step {index} referenced missing column(s): {', '.join(unknown[:4])} — ignored."
            )
            continue

        operations.append(operation)

    if not operations:
        raise CleaningError(
            explanation
            or "Ladora could not turn that instruction into a safe cleaning step. "
            "Try naming the column and the change you want."
        )

    return {
        "explanation": explanation or "Cleaning plan ready.",
        "operations": operations[:12],
        "warnings": warnings,
    }


CHAT_SCHEMA = {
    "type": "object",
    "properties": {
        "answer": {"type": "string"},
        "suggestedInstruction": {"type": "string"},
    },
    "required": ["answer"],
}


def chat(
    record: dict,
    dataframe: pd.DataFrame,
    message: str,
    history: list[dict] | None = None,
    *,
    language: str | None = None,
) -> dict:
    """Ladora assistant reply, with an optional one-click cleaning suggestion."""

    message = (message or "").strip()

    if not message:
        raise CleaningError("Ask Ladora a question first.")

    context = _dataset_context(record, dataframe, sample_rows=10)
    transcript = ""
    computed = None

    # Run the deterministic query engine first. Analytical questions then get
    # an answer grounded in pandas results instead of model arithmetic.
    try:
        from services.query_service import ask_dataset

        if len(message.split()) >= 2:
            computed = ask_dataset(dataframe, message)
    except Exception:  # noqa: BLE001 - unknown phrasing falls back to context
        computed = None

    for turn in (history or [])[-8:]:
        role = "User" if turn.get("role") == "user" else "Ladora"
        text = str(turn.get("text") or "").strip()[:1200]

        if text:
            transcript += f"{role}: {text}\n"

    prompt = (
        f"DATASET\n{context}\n\n"
        + (
            "COMPUTED RESULT (calculated with pandas — quote these numbers "
            f"exactly, never invent values)\n{json.dumps(computed, ensure_ascii=False, default=str)[:8000]}\n\n"
            if computed
            else ""
        )
        + (f"CONVERSATION SO FAR\n{transcript}\n\n" if transcript else "")
        + f"USER MESSAGE\n{message}\n\n"
        "Reply as Ladora. If a computed result is supplied, base the answer on it. "
        "If — and only if — a concrete cleaning step would directly help, put a "
        "single sentence the user can apply in 'suggestedInstruction' (for "
        'example: "Fill missing Revenue values with the median"). Otherwise '
        "return an empty string there."
    )

    if language and language.strip() and language.strip().lower() != "english":
        prompt += (
            f"\nWrite the answer in {language.strip()}, but keep column names, "
            "JSON and the suggestedInstruction in English."
        )

    payload = None

    try:
        payload = gemini_client.generate_json_with_schema(
            prompt,
            CHAT_SCHEMA,
            system_instruction=LADORA_SYSTEM,
            temperature=0.4,
        )
    except Exception:  # noqa: BLE001 - retry without schema
        try:
            payload = gemini_client.generate_json(
                prompt
                + "\n\nReturn JSON: {\"answer\": \"...\", \"suggestedInstruction\": \"...\"}",
                system_instruction=LADORA_SYSTEM,
                temperature=0.4,
            )
        except Exception as error:  # noqa: BLE001
            if computed and computed.get("answer"):
                return {
                    "answer": str(computed["answer"]),
                    "suggestedInstruction": None,
                    "computed": computed,
                    "source": "computed",
                }

            raise CleaningError(
                f"Ladora is unavailable right now: {error}"
            ) from error

    if not isinstance(payload, dict):
        raise CleaningError("Ladora returned an unexpected response.")

    answer = str(payload.get("answer") or "").strip()

    if not answer:
        if computed and computed.get("answer"):
            answer = str(computed["answer"])
        else:
            raise CleaningError("Ladora returned an empty answer. Try rephrasing.")

    suggestion = str(payload.get("suggestedInstruction") or "").strip()

    return {
        "answer": answer,
        "suggestedInstruction": suggestion or None,
        "computed": computed,
        "source": "computed+ai" if computed else "ai",
    }


def summarize_operations(results: list[dict]) -> str:
    """Deterministic plain-text summary used in chat messages after applying."""

    if not results:
        return "No changes were applied."

    lines = []

    for result in results:
        delta = result.get("rowsChanged", 0)
        detail = result.get("note") or result.get("label")

        if delta:
            detail += f" ({delta} row(s) removed)"

        lines.append(detail)

    return "\n".join(f"- {line}" for line in lines)


def serialize_plan(plan: dict) -> str:
    return json.dumps(plan.get("operations", []), ensure_ascii=False)
