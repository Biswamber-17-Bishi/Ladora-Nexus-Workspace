# Data Cleaning + Laddlo Guide

**Laddlo** is the product-wide AI guide. It appears as a floating assistant in
the bottom-right corner of the landing page and every dashboard module, accepts
text, voice and screenshot input, and helps people find the right module and
next step.

The **Data Cleaning** module is the ninth Ladora Nexus module: an independent
data workspace for uploading, profiling, cleaning, visualising, modelling,
merging and reporting on tabular data. Its dataset-aware analyst is the
data-specific face of Laddlo and is grounded in computed pandas/numpy results.

The existing **Data Analyzer** module is unchanged and keeps its own route,
components, theme and API surface. Data Cleaning does not merge with it.

---

## 1. Where everything lives

| Area | File |
| --- | --- |
| Page | `client/src/pages/dashboard/Laddlo.jsx` (route component: `DataCleaning`) |
| Route | `client/src/routes/AppRouter.jsx` → `/dashboard/data-cleaning` (old `/dashboard/laddlo` redirects) |
| Sidebar item | `client/src/components/dashboard/menuItems.js` → “Data Cleaning” |
| Module card | `client/src/data/modules.js` → ninth entry |
| Theme | `client/src/data/moduleThemes.js` + `client/src/styles/global.css` (`[data-module="laddlo"]`) |
| Global guide | `client/src/components/assistant/LaddloAssistant.jsx` |
| Guide API client | `client/src/services/laddloAssistantService.js` |
| Guide routes | `server/routes/laddloAssistant.routes.js` |
| Guide service | `server/services/laddloAssistant.service.js` |
| Data-service auto-start | `server/services/dataAnalyzerProcess.service.js` |
| UI components | `client/src/components/laddlo/` |
| Client API | `client/src/services/laddloService.js` |
| Express routes | `server/routes/laddlo.routes.js` |
| Express controller | `server/controllers/laddlo.controller.js` |
| Express gateway | `server/services/laddlo.service.js` |
| FastAPI router | `data-analyzer/laddlo_routes.py` |
| Analysis services | `data-analyzer/services/laddlo_*.py` |
| Owner/security | `data-analyzer/services/laddlo_security.py` |

The navigation entry sits immediately after **Data Analyzer** and uses the
`Wand2` Lucide icon with a lime accent (`#a3e635`).

---

## 2. Architecture

```
Browser (React 19)
   │  JWT in Authorization header
   ▼
Express API (:5000)
   │  /api/laddlo/*  +  /api/data/clean/*
   │  authenticates the user, attaches:
   │    X-Ladora-User: <Mongo user id>
   │    X-Ladora-Internal: <optional shared secret>
   ▼
FastAPI data service (:8000)
   │  pandas / numpy perform every calculation and operation
   ▼
uploads/clean/<dataset-id>.json   metadata + profile + history
uploads/clean/<dataset-id>.csv    current cleaned table
uploads/clean/source/…            original upload
uploads/clean/snapshots/…         undo snapshots (bounded)
```

### Why the gateway exists

The older Data Analyzer talks to FastAPI directly from the browser. Laddlo needs
per-user dataset isolation, so the browser never receives the FastAPI URL for
Laddlo. Express authenticates the JWT and forwards the Mongo user id. FastAPI
checks that owner on every dataset read and write.

Gemini is only used for interpretation, planning and narrative text. All numeric
answers, charts, statistics, model metrics and transforms are computed by
pandas/numpy. AI-proposed operations are parsed into a fixed operation schema
and validated by the Python service; arbitrary AI-produced code is never run.

### Global Laddlo guide

The guide is mounted outside the route table in `AppRouter`, so the same
conversation survives navigation between modules. It is intentionally separate
from dataset operations:

- It knows the real module map, the current path and the visible page name.
- It accepts text, browser speech input and one PNG/JPG/WEBP/GIF screenshot
  (6 MB limit, signature-validated server-side).
- It streams Markdown answers and can read them aloud with the browser speech
  engine in the selected output language.
- Internal module links are navigable; nothing is persisted on the server.
- Guests can use it on the landing page with a stricter rate limit; signed-in
  users get per-account limits.
- It never claims to inspect a user's dataset. Dataset questions are routed to
  the computed Data Cleaning analyst.

The guide is exposed through `POST /api/laddlo/assistant` and uses the same
Gemini model as the rest of the product. The optional auth middleware accepts a
valid JWT when present and otherwise treats the request as a guest.

### Data-service startup

Express can start the local FastAPI engine automatically:

- `LADDLO_AUTOSTART` defaults to `true`.
- The process manager checks `/health` before spawning, so it never starts a
  duplicate service.
- It probes `.venv`/`venv` for the current OS, then `python3`/`python` (or
  `python`/`py` on Windows), and only uses an interpreter that can import the
  data-service requirements.
- `LADDLO_PYTHON_BIN` overrides the interpreter path.
- Startup is single-flight and bounded by `LADDLO_START_TIMEOUT_MS`.
- `/api/laddlo/status` reports `starting`, `online` or a clear failure reason,
  and the UI polls while the engine warms up.

---

## 3. User-facing workspace

`/dashboard/data-cleaning` is one page with ten responsive tabs:

| Tab | Purpose |
| --- | --- |
| **Upload** | Drag-and-drop or browse CSV/XLS/XLSX/JSON/TSV; progress, validation, dataset history |
| **Overview** | KPI cards, quality score, findings, searchable/sortable preview, column schema, downloads |
| **Clean** | AI plan preview, manual operation builder, quality deltas, history, restore original |
| **Workflow** | Ordered steps, reorder, manual or AI-generated plan, execution statuses, history, undo |
| **Analyze** | Descriptive statistics, correlations/covariance, frequency summaries, group-by, trends, insights |
| **Visualize** | Bar, line, area, pie, histogram, scatter, box and heatmap charts with PNG download |
| **ML Prep** | Feature/target selection, split, missing handling, scaling, encoding, leakage/imbalance warnings |
| **Merge** | Inner/left/right/outer joins and row/column concatenation with preview before save |
| **Reports** | Cleaned CSV/JSON/XLSX plus HTML, PDF, Excel and JSON reports |
| **Ask the data** | Dataset-aware chat, grounded computed answers, reviewable suggested actions |

All tabs are horizontally scrollable on small screens; wide tables and charts
use contained horizontal scrolling so the page never overflows the viewport.

### Accepted uploads

- `.csv`, `.tsv`, `.xls`, `.xlsx`, `.json`
- Size and row limits are enforced in the Python upload layer.
- The original upload is stored separately and is never overwritten by cleaning.

---

## 4. Intelligence and analysis

### Profiling

The profiler reports rows, columns, inferred types, missing cells and columns,
duplicate rows, unique counts, numeric summaries (count, missing, mean, median,
min, max, quartiles, standard deviation), low-cardinality categorical summaries,
outliers and a 0–100 quality score with findings.

### Cleaning operations

All operations are validated against the curated catalogue before execution:

- Structure: normalise headers, rename, drop/keep columns
- Text: trim, lowercase, uppercase, title case, remove special characters, replace values
- Missing data: fill, fill by group, drop rows, empty-cell handling
- Duplicates/empties: drop duplicate rows, empty rows, empty columns, constant columns
- Types/numbers: convert type, round, standardise dates
- Rows: filter, sort, clip outliers, remove outlier rows
- Transformations: combine columns, split column, calculated column, min–max normalise,
  z-score standardise, numeric binning, categorical encoding

Every applied run records rows before/after, quality before/after, operation results,
warnings and an undo snapshot. **Restore original** resets the working table and
clears history while keeping the original upload.

### Analysis and visualisation

- Descriptive statistics and categorical frequency summaries
- Pearson correlation matrix and covariance
- Group-by comparisons with count/sum/mean/median/min/max/std
- Time-series aggregation (day/week/month/quarter/year) with growth percentage
- Deterministic business insights from the computed data
- Charts: bar, line, area, pie, histogram, scatter, box plot and correlation heatmap

Correlation is always described as association, not causation.

### Machine learning preparation (optional)

The ML tab prepares a copy of the data and warns about:

- Target/feature correlation that may indicate leakage
- Highly imbalanced classification targets
- Dropped rows and encoded feature width
- ID-like columns and scale effects

Confirmed experiments support linear regression, logistic regression, decision
tree, random forest and K-Means, implemented with numpy. Metrics include R²,
RMSE, MAE, accuracy, precision, recall, F1, confusion matrix, inertia and
silhouette where applicable. Training never modifies the dataset and uses a
bounded sample for responsiveness.

### Merging

Two to four owned datasets can be joined or concatenated:

- Join types: inner, left, right, outer
- Separate key selection for each side
- Row stacking or side-by-side column concatenation
- Optional duplicate removal after merge
- Preview is mandatory before the merged dataset is saved
- Source datasets are never overwritten

### Reports and exports

- Cleaned data: CSV, JSON, XLSX
- Reports: HTML (in-browser), PDF, XLSX analysis workbook, JSON bundle
- Reports include quality findings, cleaning history, statistics, correlations,
  categories, charts and grounded insights

### Dataset analyst

The dataset analyst receives the active dataset id and the conversation. It can:

- Explain profiled quality issues and column semantics
- Answer questions using computed pandas results
- Suggest cleaning instructions in the same validated schema as manual operations
- Explain what a proposed step will do

It cannot execute arbitrary code, and destructive suggestions require an explicit
confirmation before being sent to the cleaning engine.

---

## 5. API surface

### Express (`/api/laddlo`, JWT required)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/status` | Python service availability |
| GET | `/datasets` | List the authenticated user's datasets |
| POST | `/datasets` | Upload a file |
| POST | `/datasets/merge` | Join/concatenate (preview or save) |
| GET | `/datasets/:id` | Dataset detail |
| GET | `/datasets/:id/rows` | Paginated preview with search/sort |
| POST | `/datasets/:id/reset` | Restore original |
| POST | `/datasets/:id/plan` | AI cleaning plan (no execution) |
| POST | `/datasets/:id/apply` | Apply validated cleaning operations |
| POST | `/datasets/:id/workflow` | Execute ordered workflow |
| POST | `/datasets/:id/undo` | Undo the latest snapshotted step |
| POST | `/datasets/:id/chat` | Dataset-aware assistant |
| POST | `/datasets/:id/analysis` | Statistics, correlations, groups, trends |
| POST | `/datasets/:id/visualize` | Chart payload aggregation |
| POST | `/datasets/:id/insights` | Deterministic insights + optional AI narrative |
| POST | `/datasets/:id/ml/prepare` | ML preparation and warnings |
| POST | `/datasets/:id/ml/train` | Confirmed model experiment |
| GET | `/datasets/:id/download` | Original upload |
| GET | `/datasets/:id/export` | Cleaned CSV/JSON/XLSX |
| GET | `/datasets/:id/report` | HTML/PDF/XLSX/JSON report |

Rate limits are applied to uploads, plans and chat. Every dataset route loads the
record through an owner check and returns `404` rather than revealing another
user's dataset.

### Global guide (`/api/laddlo/assistant`)

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/assistant` | Streaming NDJSON product-guide reply (text, dictation transcript or screenshot) |

This route accepts either a valid JWT or a guest request; guests get a stricter
IP rate limit. It never receives a dataset id and cannot read user data.

### FastAPI

The same endpoints are mounted on FastAPI under `/api/laddlo`, plus the existing
Data Analyzer cleaning endpoints under `/api/data/clean`. The `/api/laddlo`
router enforces the optional `LADDLO_INTERNAL_SECRET` shared secret. Shared
legacy cleaning endpoints accept an optional owner header but do not require the
secret, so the original Data Analyzer keeps working when the secret is enabled.

---

## 6. Configuration

Add to `server/.env`:

```env
LADDLO_SERVICE_URL=http://127.0.0.1:8000
LADDLO_INTERNAL_SECRET=
LADDLO_TIMEOUT_MS=180000
LADDLO_UPLOAD_TIMEOUT_MS=600000

# Express starts the local FastAPI engine on demand.
LADDLO_AUTOSTART=true
LADDLO_PYTHON_BIN=
LADDLO_START_TIMEOUT_MS=45000
```

Add to the Python service environment when using the secret:

```env
LADDLO_INTERNAL_SECRET=the-same-value
GEMINI_API_KEY=...
```

`LADDLO_INTERNAL_SECRET` is optional in local development. Set it in any shared
or production deployment so port `8000` is not an unauthenticated entry point.
Gemini is optional; without it the deterministic analysis, cleaning, ML, merge,
reports and computed assistant answers still work.

### Running locally

```bash
# Express API — also auto-starts the Python engine when LADDLO_AUTOSTART is true
cd server
npm run dev

# React client
cd client
npm run dev
```

If you prefer to run Python yourself (or auto-start is disabled), install
`data-analyzer/requirements.txt` and run:

```bash
cd data-analyzer
uvicorn app:app --reload --port 8000
```

---

## 7. Security model

- JWT authentication is required by every data-workspace Express route. The
  global guide accepts guests with a strict IP rate limit and uses per-user
  limits when a valid JWT is present.
- The authenticated Mongo user id is forwarded to Python and stored as the
  dataset `owner`.
- Laddlo lists and loads only records whose owner exactly matches the caller;
  legacy owner-less datasets stay with the original Data Analyzer.
- Dataset files are only read through stored metadata paths; client-supplied
  filesystem paths are ignored.
- Uploads are validated by extension and size, with unique server-generated ids.
- The original upload is immutable; cleaning writes to the working table.
- Undo snapshots are bounded, and snapshot paths are checked to remain inside
  the snapshot directory before use.
- AI never receives an execution channel: it proposes operations from the fixed
  catalogue, and the server validates each operation with pandas.
- AI-generated numbers are not trusted; assistant answers are grounded in
  `query_service`/pandas output whenever a computation is possible.
- Model training requires an explicit confirmation flag.
- Merge preview does not save anything; saving is a separate request.

---

## 8. Known limitations

- PDF generation uses matplotlib and can take a few seconds on large tables.
- ML experiments run on a bounded sample to keep request times predictable.
- Random forest and decision tree implementations are intentionally compact
  numpy versions, not full scikit-learn replacements.
- Legacy owner-less Data Analyzer datasets are intentionally not exposed through
  Laddlo; only owner-scoped datasets appear there.
- If Python or the packages in `requirements.txt` are missing, the data engine
  cannot auto-start. The UI shows the real reason and a Retry button; set
  `LADDLO_PYTHON_BIN` if Python lives in a non-standard location.
- The global Laddlo guide requires a working `GEMINI_API_KEY`; it shows a clear
  error instead of falling back to invented answers.
