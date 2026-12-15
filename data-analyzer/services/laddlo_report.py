"""Report and export builders for the Laddlo module.

Reports combine computed statistics, data-quality findings, charts and the
AI-generated explanations that were already grounded in those numbers.
No value in a report is invented by the language model.
"""

from __future__ import annotations

import base64
import html
import io
import math
import textwrap
from datetime import datetime, timezone
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import pandas as pd
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.figure import Figure
from matplotlib.backends.backend_agg import FigureCanvasAgg

from services.laddlo_analytics import (
    _number,
    _scalar,
    build_insights,
    correlation_matrix,
    dataset_shape,
    descriptive_statistics,
)

REPORT_PAGE_WIDTH = 100
REPORT_LINES_PER_PAGE = 46


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _fmt(value, digits: int = 2) -> str:
    number = _number(value)

    if number is None:
        return "—"

    if abs(number) >= 1000:
        return f"{number:,.{digits}f}"

    return f"{number:.{digits}f}".rstrip("0").rstrip(".")


def _pct(value) -> str:
    number = _number(value)
    return "—" if number is None else f"{number:.1f}%"


def _table_lines(headers: list[str], rows: list[list[str]], *, widths: list[int] | None = None) -> list[str]:
    widths = widths or [max(len(str(header)), 6) for header in headers]
    lines = ["  ".join(str(header).ljust(width) for header, width in zip(headers, widths))]
    lines.append("  ".join("-" * width for width in widths))

    for row in rows:
        lines.append(
            "  ".join(str(value)[:width].ljust(width) for value, width in zip(row, widths))
        )

    return lines


def _wrap(value: str, width: int = REPORT_PAGE_WIDTH) -> list[str]:
    return textwrap.wrap(str(value), width=width) or [""]


def _quality_lines(profile: dict, history: list[dict]) -> list[str]:
    lines = [
        f"Quality score: {profile.get('qualityScore', '—')}/100 ({profile.get('verdict', 'Unknown')})",
        f"Rows: {profile.get('rows', 0):,}   Columns: {profile.get('columns', 0):,}",
        f"Missing cells: {profile.get('missingTotal', 0):,}   Duplicate rows: {profile.get('duplicateRows', 0):,}",
        "",
        "Data quality findings",
    ]

    issues = profile.get("issues") or []

    if not issues:
        lines.append("No structural issues were detected by the profiler.")

    for issue in issues:
        lines.append(
            f"• [{str(issue.get('severity', 'info')).upper()}] {issue.get('message')}"
        )

    if history:
        lines.extend(["", "Cleaning history"])
        initial = history[0].get("qualityBefore")

        if initial is not None:
            lines.append(f"Starting quality score: {initial}/100")

        for index, entry in enumerate(history, start=1):
            lines.append(
                f"{index}. {entry.get('instruction') or 'Cleaning step'} "
                f"({entry.get('rowsBefore')} → {entry.get('rowsAfter')} rows, "
                f"{entry.get('steps', 0)} step(s))"
            )

            for result in entry.get("results") or []:
                lines.append(f"   - {result.get('note') or result.get('label')}")

        final = history[-1].get("qualityAfter")

        if final is not None:
            lines.append(f"Current quality score: {final}/100")

    return lines


def _statistics_lines(analysis: dict) -> list[str]:
    statistics = analysis.get("statistics") or []
    numeric = [item for item in statistics if item.get("mean") is not None]

    if not numeric:
        return ["No numeric columns were available for descriptive statistics."]

    rows = [
        [
            str(item.get("column")),
            str(item.get("count")),
            _fmt(item.get("mean")),
            _fmt(item.get("median")),
            _fmt(item.get("std")),
            _fmt(item.get("min")),
            _fmt(item.get("max")),
        ]
        for item in numeric[:24]
    ]

    lines = _table_lines(
        ["Column", "Count", "Mean", "Median", "Std", "Min", "Max"],
        rows,
        widths=[24, 8, 12, 12, 12, 12, 12],
    )
    categorical = analysis.get("categorical") or []

    if categorical:
        lines.extend(["", "Categorical summaries"])

        for item in categorical[:8]:
            top = (item.get("top") or [{}])[0]
            lines.append(
                f'• {item.get("column")}: {item.get("unique")} unique, '
                f'missing {item.get("missing")}; most common '
                f'"{top.get("value")}" ({top.get("count")} rows, {_pct(top.get("pct"))}).'
            )

    correlation = analysis.get("correlation") or {}

    if correlation.get("columns"):
        lines.extend(["", "Correlation matrix (Pearson)"])

        columns = correlation["columns"]
        rows = []

        for index, column in enumerate(columns):
            values = correlation["matrix"][index]
            rows.append([str(column)[:18]] + [_fmt(value, 2) for value in values])

        lines.extend(
            _table_lines(
                ["Column"] + [str(column)[:8] for column in columns],
                rows,
                widths=[20] + [9] * len(columns),
            )
        )

    return lines


def _insights_lines(insights: dict) -> list[str]:
    items = insights.get("insights") or []

    if not items:
        return ["No notable business patterns were detected."]

    lines = ["Computed insights (correlation is not causation)", ""]

    for item in items:
        lines.append(f"[{str(item.get('severity', 'info')).upper()}] {item.get('title')}")
        lines.extend(_wrap(str(item.get("detail") or ""), 96))
        lines.append("")

    return lines


def _preview_lines(dataframe: pd.DataFrame) -> list[str]:
    preview = dataframe.head(10)
    columns = [str(column) for column in preview.columns][:8]

    if not columns:
        return ["No rows to preview."]

    rows = [
        [str(_scalar(row.get(column)))[:16] for column in columns]
        for row in preview.to_dict(orient="records")
    ]

    return _table_lines(
        [column[:16] for column in columns],
        rows,
        widths=[18] * len(columns),
    )


# ==========================================
# Charts
# ==========================================

def _missing_figure(dataframe: pd.DataFrame) -> Figure | None:
    missing = dataframe.isna().sum().sort_values(ascending=False).head(10)

    if missing.empty or int(missing.sum()) == 0:
        return None

    figure = Figure(figsize=(8, 4.2), dpi=140)
    FigureCanvasAgg(figure)
    axis = figure.subplots()
    values = [int(value) for value in missing.values]
    labels = [str(column) for column in missing.index]
    axis.barh(labels[::-1], values[::-1], color="#22d3ee")
    axis.set_title("Missing values by column (top 10)")
    axis.set_xlabel("Missing cells")
    axis.tick_params(labelsize=8)
    figure.tight_layout()

    return figure


def _correlation_figure(dataframe: pd.DataFrame) -> Figure | None:
    matrix = correlation_matrix(dataframe)

    if not matrix.get("columns"):
        return None

    columns = matrix["columns"]
    values = matrix["matrix"]
    figure = Figure(figsize=(8, 6.4), dpi=140)
    FigureCanvasAgg(figure)
    axis = figure.subplots()
    image = axis.imshow(values, cmap="coolwarm", vmin=-1, vmax=1)
    axis.set_xticks(range(len(columns)))
    axis.set_yticks(range(len(columns)))
    axis.set_xticklabels([str(column)[:14] for column in columns], rotation=45, ha="right", fontsize=7)
    axis.set_yticklabels([str(column)[:14] for column in columns], fontsize=7)
    axis.set_title("Correlation matrix")

    for row in range(len(columns)):
        for column in range(len(columns)):
            value = values[row][column]

            if value is not None:
                axis.text(column, row, f"{value:.2f}", ha="center", va="center", fontsize=6)

    figure.colorbar(image, ax=axis, fraction=0.046, pad=0.04)
    figure.tight_layout()

    return figure


def _numeric_figure(dataframe: pd.DataFrame) -> Figure | None:
    numeric = dataframe.select_dtypes(include="number")

    if numeric.empty:
        return None

    column = str(numeric.columns[0])
    values = pd.to_numeric(numeric[column], errors="coerce").dropna()

    if values.empty:
        return None

    figure = Figure(figsize=(8, 4.2), dpi=140)
    FigureCanvasAgg(figure)
    axis = figure.subplots()
    axis.hist(values, bins=24, color="#818cf8", edgecolor="#0b1020")
    axis.set_title(f'Distribution of "{column}"')
    axis.set_xlabel(column)
    axis.set_ylabel("Rows")
    figure.tight_layout()

    return figure


def _category_figure(dataframe: pd.DataFrame) -> Figure | None:
    candidates = [
        column
        for column in dataframe.columns
        if 1 < dataframe[column].nunique(dropna=True) <= 20
        and not pd.api.types.is_numeric_dtype(dataframe[column])
    ]

    if not candidates:
        return None

    column = str(candidates[0])
    counts = dataframe[column].astype("string").fillna("(missing)").value_counts().head(12)

    if counts.empty:
        return None

    figure = Figure(figsize=(8, 4.2), dpi=140)
    FigureCanvasAgg(figure)
    axis = figure.subplots()
    axis.bar([str(index)[:20] for index in counts.index], counts.values, color="#f472b6")
    axis.set_title(f'Top values in "{column}"')
    axis.set_ylabel("Rows")
    axis.tick_params(axis="x", rotation=35, labelsize=7)
    figure.tight_layout()

    return figure


def _figure_to_base64(figure: Figure) -> str:
    buffer = io.BytesIO()
    figure.savefig(buffer, format="png", bbox_inches="tight")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _build_figures(dataframe: pd.DataFrame) -> list[tuple[str, Figure]]:
    figures: list[tuple[str, Figure]] = []

    for title, builder in (
        ("Missing values", _missing_figure),
        ("Correlation", _correlation_figure),
        ("Distribution", _numeric_figure),
        ("Categories", _category_figure),
    ):
        try:
            figure = builder(dataframe)
        except Exception:  # noqa: BLE001
            figure = None

        if figure is not None:
            figures.append((title, figure))

    return figures


# ==========================================
# HTML report
# ==========================================

def build_html(
    record: dict,
    dataframe: pd.DataFrame,
    analysis: dict,
    insights: dict,
    *,
    ai_summary: str | None = None,
) -> str:
    profile = record.get("profile") or {}
    history = record.get("history") or []
    shape = dataset_shape(dataframe)
    figures = _build_figures(dataframe)
    statistics = analysis.get("statistics") or []
    numeric = [item for item in statistics if item.get("mean") is not None]
    categories = analysis.get("categorical") or []

    def esc(value) -> str:
        return html.escape(str(value if value is not None else "—"))

    quality = profile.get("qualityScore", "—")
    title = f"Laddlo data report — {record.get('originalName') or 'dataset'}"

    stat_rows = "".join(
        f"<tr><td>{esc(item.get('column'))}</td><td>{esc(item.get('count'))}</td>"
        f"<td>{_fmt(item.get('mean'))}</td><td>{_fmt(item.get('median'))}</td>"
        f"<td>{_fmt(item.get('std'))}</td><td>{_fmt(item.get('min'))}</td>"
        f"<td>{_fmt(item.get('max'))}</td></tr>"
        for item in numeric
    )

    issue_rows = "".join(
        f"<li class='issue {esc(issue.get('severity'))}'>"
        f"<strong>{esc(str(issue.get('severity', 'info')).upper())}</strong> "
        f"{esc(issue.get('message'))}</li>"
        for issue in profile.get("issues") or []
    ) or "<li>No structural issues detected.</li>"

    insight_cards = "".join(
        f"<article class='card'><span class='pill {esc(item.get('severity'))}'>"
        f"{esc(item.get('severity'))}</span><h3>{esc(item.get('title'))}</h3>"
        f"<p>{esc(item.get('detail'))}</p></article>"
        for item in insights.get("insights") or []
    ) or "<p>No notable patterns detected.</p>"

    category_rows = "".join(
        f"<tr><td>{esc(item.get('column'))}</td><td>{esc(item.get('unique'))}</td>"
        f"<td>{esc((item.get('top') or [{}])[0].get('value'))}</td>"
        f"<td>{esc((item.get('top') or [{}])[0].get('count'))}</td></tr>"
        for item in categories[:12]
    )

    history_rows = "".join(
        f"<tr><td>{index}</td><td>{esc(entry.get('instruction'))}</td>"
        f"<td>{esc(entry.get('rowsBefore'))} → {esc(entry.get('rowsAfter'))}</td>"
        f"<td>{esc(entry.get('steps'))}</td></tr>"
        for index, entry in enumerate(history, start=1)
    ) or "<tr><td colspan='4'>No cleaning steps applied yet.</td></tr>"

    chart_html = "".join(
        f"<figure><img alt='{esc(name)}' src='data:image/png;base64,{_figure_to_base64(figure)}'/>"
        f"<figcaption>{esc(name)}</figcaption></figure>"
        for name, figure in figures
    )

    preview_columns = [str(column) for column in dataframe.columns][:10]
    preview_rows = "".join(
        "<tr>" + "".join(f"<td>{esc(row.get(column))}</td>" for column in preview_columns) + "</tr>"
        for row in dataframe.head(15).to_dict(orient="records")
    )

    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{esc(title)}</title>
<style>
:root{{color-scheme:dark}}
body{{margin:0;padding:32px;background:#0b1020;color:#f9fafb;font:14px/1.6 Inter,system-ui,sans-serif}}
main{{max-width:1040px;margin:0 auto}}
h1{{font-size:28px;margin:0 0 4px}} h2{{margin-top:36px;border-bottom:1px solid #273244;padding-bottom:8px}}
h3{{margin:8px 0 4px;font-size:15px}} p{{color:#c3cad5}} .muted{{color:#9ca3af}}
.grid{{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:20px 0}}
.kpi{{background:#111827;border:1px solid #273244;border-radius:14px;padding:14px}}
.kpi span{{display:block;color:#9ca3af;font-size:11px;text-transform:uppercase;letter-spacing:.12em}}
.kpi strong{{font-size:24px}}
table{{width:100%;border-collapse:collapse;margin:12px 0;font-size:12px}}
th,td{{border:1px solid #273244;padding:6px 8px;text-align:left}} th{{background:#151d2d}}
.card{{background:#111827;border:1px solid #273244;border-radius:14px;padding:14px;margin:10px 0}}
.pill{{display:inline-block;border-radius:999px;padding:1px 8px;font-size:10px;text-transform:uppercase;background:#1d2637;color:#c3cad5}}
.pill.high{{background:#7f1d1d;color:#fecaca}} .pill.medium{{background:#78350f;color:#fde68a}} .pill.low{{background:#164e63;color:#a5f3fc}}
.issue{{margin:4px 0}} .issue.high{{color:#fecaca}}
figure{{margin:20px 0;background:#111827;border:1px solid #273244;border-radius:14px;padding:10px}}
img{{max-width:100%;height:auto;display:block}} figcaption{{text-align:center;color:#9ca3af;font-size:12px;margin-top:6px}}
header{{border-bottom:1px solid #273244;padding-bottom:18px}}
</style></head><body><main>
<header><h1>{esc(title)}</h1>
<p class="muted">Generated by Laddlo · {esc(_now())}</p>
<p>Rows {shape['rows']:,} · Columns {shape['columns']:,} · Missing cells {profile.get('missingTotal', 0):,} · Duplicate rows {profile.get('duplicateRows', 0):,}</p></header>

<section class="grid">
<div class="kpi"><span>Quality</span><strong>{esc(quality)}/100</strong></div>
<div class="kpi"><span>Verdict</span><strong>{esc(profile.get('verdict', '—'))}</strong></div>
<div class="kpi"><span>Rows</span><strong>{shape['rows']:,}</strong></div>
<div class="kpi"><span>Columns</span><strong>{shape['columns']:,}</strong></div>
<div class="kpi"><span>Missing</span><strong>{profile.get('missingTotal', 0):,}</strong></div>
<div class="kpi"><span>Issues</span><strong>{profile.get('issuesTotal', 0)}</strong></div>
</section>

<h2>Executive summary</h2>
<p>{esc(ai_summary or 'See the computed findings and insights below.')}</p>

<h2>Data quality</h2><ul>{issue_rows}</ul>
{chart_html}

<h2>Descriptive statistics</h2>
<table><thead><tr><th>Column</th><th>Count</th><th>Mean</th><th>Median</th><th>Std</th><th>Min</th><th>Max</th></tr></thead><tbody>{stat_rows}</tbody></table>

<h2>Categorical summaries</h2>
<table><thead><tr><th>Column</th><th>Unique</th><th>Most common</th><th>Rows</th></tr></thead><tbody>{category_rows}</tbody></table>

<h2>Computed insights</h2>
<p class="muted">Every insight below is derived from the dataset. Correlation is not causation.</p>
{insight_cards}

<h2>Cleaning history</h2>
<table><thead><tr><th>#</th><th>Instruction</th><th>Rows</th><th>Steps</th></tr></thead><tbody>{history_rows}</tbody></table>

<h2>Preview</h2>
<table><thead><tr>{''.join(f'<th>{esc(column)}</th>' for column in preview_columns)}</tr></thead><tbody>{preview_rows}</tbody></table>
</main></body></html>"""


# ==========================================
# PDF report
# ==========================================

def _pdf_text_pages(pdf: PdfPages, title: str, lines: list[str]) -> None:
    chunks = [
        lines[index : index + REPORT_LINES_PER_PAGE]
        for index in range(0, len(lines), REPORT_LINES_PER_PAGE)
    ] or [[""]]

    for page_index, chunk in enumerate(chunks, start=1):
        figure = Figure(figsize=(8.27, 11.69), dpi=130)
        FigureCanvasAgg(figure)
        figure.text(0.06, 0.95, title, fontsize=15, fontweight="bold", color="#0f172a")
        figure.text(
            0.06,
            0.915,
            f"Page {page_index} of {len(chunks)} · Laddlo · {_now()[:19]}",
            fontsize=7,
            color="#64748b",
        )
        figure.text(
            0.06,
            0.88,
            "\n".join(chunk),
            fontsize=7.2,
            family="monospace",
            va="top",
            color="#1e293b",
        )
        pdf.savefig(figure)


def _pdf_figure_pages(pdf: PdfPages, figures: list[tuple[str, Figure]]) -> None:
    for name, figure in figures:
        figure.suptitle(name, fontsize=12, color="#0f172a")
        figure.tight_layout(rect=(0, 0, 1, 0.96))
        pdf.savefig(figure)


def build_pdf(
    record: dict,
    dataframe: pd.DataFrame,
    analysis: dict,
    insights: dict,
    target_path: Path,
    *,
    ai_summary: str | None = None,
) -> Path:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    profile = record.get("profile") or {}
    history = record.get("history") or []
    shape = dataset_shape(dataframe)
    figures = _build_figures(dataframe)

    summary = [
        f"Dataset: {record.get('originalName') or 'dataset'}",
        f"Generated: {_now()}",
        "",
        f"Rows: {shape['rows']:,}",
        f"Columns: {shape['columns']:,}",
        f"Numeric columns: {len(shape['numericColumns'])}",
        f"Text columns: {len(shape['textColumns'])}",
        f"Date columns: {len(shape['dateColumns'])}",
        "",
        f"Quality score: {profile.get('qualityScore', '—')}/100 ({profile.get('verdict', 'Unknown')})",
        f"Missing cells: {profile.get('missingTotal', 0):,}",
        f"Duplicate rows: {profile.get('duplicateRows', 0):,}",
        "",
        "Executive summary",
        ai_summary or (
            "This report contains computed data-quality findings, descriptive "
            "statistics, correlations, charts and rule-based insights for the "
            "selected dataset."
        ),
        "",
        "Preview",
        *_preview_lines(dataframe),
    ]

    with PdfPages(target_path) as pdf:
        _pdf_text_pages(pdf, f"Laddlo report — {record.get('originalName') or 'dataset'}", summary)
        _pdf_text_pages(pdf, "Data quality and cleaning", _quality_lines(profile, history))
        _pdf_text_pages(pdf, "Descriptive statistics", _statistics_lines(analysis))
        _pdf_figure_pages(pdf, figures)
        _pdf_text_pages(pdf, "Computed insights", _insights_lines(insights))

    return target_path


# ==========================================
# Excel export
# ==========================================

def build_excel(
    record: dict,
    dataframe: pd.DataFrame,
    analysis: dict,
    insights: dict,
    target_path: Path,
) -> Path:
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    target_path.parent.mkdir(parents=True, exist_ok=True)
    workbook = Workbook()
    default = workbook.active
    default.title = "Summary"
    header_fill = PatternFill("solid", fgColor="111827")
    header_font = Font(bold=True, color="FFFFFF")

    def write_sheet(title: str, headers: list, rows: list[list]) -> None:
        sheet = workbook.create_sheet(title)
        sheet.append(headers)

        for cell in sheet[1]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(vertical="center")

        for row in rows:
            sheet.append(row)

        sheet.freeze_panes = "A2"

        for index, header in enumerate(headers, start=1):
            width = max(
                len(str(header)) + 2,
                *[
                    min(42, len(str(row[index - 1])) + 2)
                    for row in rows[:80]
                    if index - 1 < len(row)
                ] or [12],
            )
            sheet.column_dimensions[get_column_letter(index)].width = width

    profile = record.get("profile") or {}
    shape = dataset_shape(dataframe)
    default.append(["Laddlo data report"])
    default["A1"].font = Font(bold=True, size=16)
    default.append(["Dataset", record.get("originalName")])
    default.append(["Generated", _now()])
    default.append(["Rows", shape["rows"]])
    default.append(["Columns", shape["columns"]])
    default.append(["Quality score", profile.get("qualityScore")])
    default.append(["Verdict", profile.get("verdict")])
    default.append(["Missing cells", profile.get("missingTotal")])
    default.append(["Duplicate rows", profile.get("duplicateRows")])

    statistics = analysis.get("statistics") or []
    write_sheet(
        "Statistics",
        ["Column", "Type", "Count", "Missing", "Unique", "Mean", "Median", "Std", "Min", "Max"],
        [
            [
                item.get("column"),
                item.get("dtype"),
                item.get("count"),
                item.get("missing"),
                item.get("unique"),
                item.get("mean"),
                item.get("median"),
                item.get("std"),
                item.get("min"),
                item.get("max"),
            ]
            for item in statistics
        ],
    )

    category_rows = []

    for item in analysis.get("categorical") or []:
        for top in item.get("top") or []:
            category_rows.append(
                [item.get("column"), top.get("value"), top.get("count"), top.get("pct")]
            )

    write_sheet("Categories", ["Column", "Value", "Count", "Percent"], category_rows)

    correlation = analysis.get("correlation") or {}

    if correlation.get("columns"):
        write_sheet(
            "Correlation",
            ["Column"] + correlation["columns"],
            [
                [column] + correlation["matrix"][index]
                for index, column in enumerate(correlation["columns"])
            ],
        )

    write_sheet(
        "Insights",
        ["Severity", "Category", "Title", "Detail"],
        [
            [item.get("severity"), item.get("category"), item.get("title"), item.get("detail")]
            for item in insights.get("insights") or []
        ],
    )

    write_sheet(
        "Quality issues",
        ["Severity", "Type", "Message", "Suggestion"],
        [
            [item.get("severity"), item.get("type"), item.get("message"), item.get("suggestion")]
            for item in profile.get("issues") or []
        ],
    )

    write_sheet(
        "Cleaning history",
        ["Instruction", "Explanation", "Rows before", "Rows after", "Steps", "Applied at"],
        [
            [
                entry.get("instruction"),
                entry.get("explanation"),
                entry.get("rowsBefore"),
                entry.get("rowsAfter"),
                entry.get("steps"),
                entry.get("appliedAt"),
            ]
            for entry in record.get("history") or []
        ],
    )

    # Preview sheet: keep it bounded so exports stay quick.
    preview = dataframe.head(500)
    write_sheet(
        "Preview (first 500)",
        [str(column) for column in preview.columns],
        [[_scalar(value) for value in row] for row in preview.itertuples(index=False, name=None)],
    )

    workbook.save(target_path)

    return target_path


def build_payload(
    record: dict,
    dataframe: pd.DataFrame,
    analysis: dict,
    insights: dict,
) -> dict:
    """JSON report bundle (used by the API and the HTML download)."""

    return {
        "generatedAt": _now(),
        "dataset": {
            "id": record.get("id"),
            "name": record.get("originalName"),
            "kind": record.get("kind"),
            "extension": record.get("extension"),
        },
        "profile": record.get("profile") or {},
        "shape": dataset_shape(dataframe),
        "statistics": analysis.get("statistics") or [],
        "categorical": analysis.get("categorical") or [],
        "correlation": analysis.get("correlation") or {},
        "covariance": analysis.get("covariance") or {},
        "timeSeries": analysis.get("timeSeries"),
        "insights": insights.get("insights") or [],
        "history": record.get("history") or [],
    }


def build_html_for_dataset(record: dict, dataframe: pd.DataFrame) -> str:
    analysis = __import__(
        "services.laddlo_analytics", fromlist=["analyze_dataset"]
    ).analyze_dataset(dataframe)
    insights = build_insights(dataframe, record.get("profile") or {})

    return build_html(record, dataframe, analysis, insights)


def default_ai_summary(profile: dict, insights: dict) -> str:
    top = (insights.get("insights") or [{}])[0]
    return (
        f"This dataset scores {profile.get('qualityScore', '—')}/100 for quality "
        f"({profile.get('verdict', 'Unknown')}). The most notable computed finding "
        f"is: {top.get('title', 'no major issues detected')}. "
        "Review the detailed sections before making decisions."
    )


def report_filename(record: dict, extension: str) -> str:
    stem = Path(str(record.get("originalName") or "dataset")).stem
    safe = "".join(character for character in stem if character.isalnum() or character in {" ", "-", "_"}).strip() or "dataset"
    return f"{safe}-laddlo-report.{extension}"
