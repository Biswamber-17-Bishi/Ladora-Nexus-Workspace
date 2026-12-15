"""Shared Gemini client for the Data Analyzer service.

The Node backend already owns the Gemini key in ``server/.env``. For local
development we load that file (without overriding real environment variables)
so the Python service can reuse the same credentials. Set ``GEMINI_API_KEY``
in the process environment for deployed setups.
"""

from __future__ import annotations

import json
import os
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_env_files() -> None:
    candidates = [
        BASE_DIR.parent / "server" / ".env",
        BASE_DIR / ".env",
    ]

    for candidate in candidates:
        if not candidate.exists():
            continue

        try:
            lines = candidate.read_text(
                encoding="utf-8",
                errors="ignore",
            ).splitlines()
        except OSError:
            continue

        for raw_line in lines:
            line = raw_line.strip()

            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")

            if key and key not in os.environ:
                os.environ[key] = value


_load_env_files()

MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")

# Gemini file processing (video in particular) can take a while. Allow the
# SDK to wait, and poll the File API separately.
REQUEST_TIMEOUT_MS = int(os.environ.get("GEMINI_TIMEOUT_MS", "300000"))
FILE_READY_TIMEOUT_SECONDS = int(
    os.environ.get("GEMINI_FILE_READY_TIMEOUT", "180")
)

_client = None


def is_configured() -> bool:
    return bool(os.environ.get("GEMINI_API_KEY"))


def get_client():
    global _client

    if not is_configured():
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Add it to server/.env or the "
            "data-analyzer environment."
        )

    if _client is None:
        from google import genai

        _client = genai.Client(
            api_key=os.environ["GEMINI_API_KEY"],
            http_options={"timeout": REQUEST_TIMEOUT_MS},
        )

    return _client


def _extract_text(response) -> str:
    text = getattr(response, "text", None)

    if text:
        return text.strip()

    try:
        return (
            response.candidates[0].content.parts[0].text or ""
        ).strip()
    except (AttributeError, IndexError, TypeError):
        return ""


def _parse_json(text: str):
    cleaned = text.strip()

    if cleaned.startswith("```"):
        cleaned = cleaned.split("```", 2)[1]
        if cleaned.lstrip().startswith("json"):
            cleaned = cleaned.lstrip()[4:]
        cleaned = cleaned.strip()

    return json.loads(cleaned)


def generate_text(
    prompt: str,
    *,
    system_instruction: str | None = None,
    temperature: float | None = None,
) -> str:
    """Plain text generation (Ladora chat, explanations)."""

    from google.genai import types

    config = types.GenerateContentConfig()

    if system_instruction:
        config.system_instruction = system_instruction

    if temperature is not None:
        config.temperature = temperature

    response = get_client().models.generate_content(
        model=MODEL,
        contents=prompt,
        config=config,
    )

    return _extract_text(response)


def generate_json(
    prompt: str,
    *,
    system_instruction: str | None = None,
    temperature: float = 0.1,
):
    """JSON-mode generation with lenient parsing.

    We deliberately validate the payload in Python instead of relying on a
    strict response schema: the cleaning plan contains heterogeneous
    operations that are easier to validate ourselves.
    """

    from google.genai import types

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        system_instruction=system_instruction,
        temperature=temperature,
    )

    response = get_client().models.generate_content(
        model=MODEL,
        contents=prompt,
        config=config,
    )

    return _parse_json(_extract_text(response))


def generate_json_with_schema(
    prompt: str,
    schema: dict,
    *,
    system_instruction: str | None = None,
    temperature: float = 0.2,
):
    from google.genai import types

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=schema,
        system_instruction=system_instruction,
        temperature=temperature,
    )

    response = get_client().models.generate_content(
        model=MODEL,
        contents=prompt,
        config=config,
    )

    return _parse_json(_extract_text(response))


def generate_from_media(
    prompt: str,
    *,
    media_bytes: bytes | None = None,
    media_path: Path | None = None,
    mime_type: str,
    system_instruction: str | None = None,
    temperature: float = 0.1,
) -> str:
    """Send an image/PDF/video prompt to Gemini.

    Small payloads go inline; videos and large documents use the File API,
    then the uploaded file is deleted afterwards.
    """

    from google.genai import types

    client = get_client()

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        system_instruction=system_instruction,
        temperature=temperature,
    )

    uploaded = None

    try:
        if media_path is not None:
            uploaded = client.files.upload(file=str(media_path))
            uploaded = _wait_for_file(client, uploaded)

            part = types.Part.from_uri(
                file_uri=uploaded.uri,
                mime_type=uploaded.mime_type or mime_type,
            )
        else:
            part = types.Part.from_bytes(
                data=media_bytes or b"",
                mime_type=mime_type,
            )

        response = client.models.generate_content(
            model=MODEL,
            contents=[part, prompt],
            config=config,
        )

        return _extract_text(response)
    finally:
        if uploaded is not None:
            try:
                client.files.delete(name=uploaded.name)
            except Exception:
                pass


def _wait_for_file(client, uploaded):
    deadline = time.time() + FILE_READY_TIMEOUT_SECONDS
    state = getattr(uploaded, "state", None)
    state_name = getattr(state, "name", None) or str(state or "")

    while state_name != "ACTIVE":
        if "FAILED" in state_name:
            raise RuntimeError(
                "Gemini could not process this file. Try a smaller or "
                "different file."
            )

        if time.time() > deadline:
            raise RuntimeError(
                "Gemini file processing timed out. Try a shorter video."
            )

        time.sleep(2)
        uploaded = client.files.get(name=uploaded.name)
        state = getattr(uploaded, "state", None)
        state_name = getattr(state, "name", None) or str(state or "")

    return uploaded
