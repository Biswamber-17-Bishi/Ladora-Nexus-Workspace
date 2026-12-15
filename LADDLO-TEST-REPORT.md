# Laddlo — Test Report

**Date:** 2026-12-14  
**Scope:** Data Cleaning (ninth module) and the global Laddlo guide, plus regression checks for existing client/server code.  
**Environment:** Linux, Node (Express 5 + React 19/Vite 8), Python virtualenv with pandas 3.x, numpy, FastAPI, matplotlib, openpyxl.

---

## 1. Summary

| Check | Result |
| --- | --- |
| Client production build | **PASS** |
| Client ESLint | **PASS** (zero errors/warnings) |
| Server JavaScript syntax | **PASS** (all files) |
| Laddlo Python API suite | **PASS** |
| Undo + merge-preview Python suite | **PASS** |
| Existing routes/files preserved | **PASS** (additive changes only) |
| 9 modules configured | **PASS** |
| Global Laddlo guide route + validation | **PASS** |
| Local data-engine auto-start | **PASS** (with a Python env containing the requirements) |

The Python suites are committed at:

- `data-analyzer/tests/test_laddlo_api.py`
- `data-analyzer/tests/test_laddlo_undo_and_merge_preview.py`

They use `fastapi.testclient` and temporary in-process datasets. Each run uses a
random owner id and removes only that owner's records.

---

## 2. Commands and results

### Client build and lint

```bash
cd client
npm run lint
npm run build
```

Results:

```
> eslint .
(no output — clean)

> vite build
✓ built in ~1.5s
```

The build emits the existing large-chunk advisory for the main application
bundle; it is not an error and is not specific to Laddlo.

### Server syntax check

```bash
cd server
find . -name "*.js" -not -path "*/node_modules/*" -print0 | xargs -0 -n1 node --check
```

Result:

```
ALL SERVER FILES OK
```

This covers the new `routes/laddlo.routes.js`, `controllers/laddlo.controller.js`
and `services/laddlo.service.js`, the global guide route/controller/service,
the optional-auth and image middleware, and the data-engine process manager,
plus every existing server file.

### Global guide and auto-start checks

A local Express instance was started on a test port without MongoDB:

```
POST /api/laddlo/assistant (empty)      → 400 "Type a question or attach an image first."
POST /api/laddlo/assistant (fake PNG)   → 400 "That file is not a valid PNG, JPG, WEBP or GIF image."
GET  /api/laddlo/status (no JWT)        → 401
```

The process manager was then exercised with a real Python virtualenv:

```
status: online
available: true
pid: <spawned uvicorn>
message: "Data service is online."
```

After the test process exited, port 8000 was closed again, confirming the
spawned child is cleaned up. A separate SIGINT test exited with code 130 and
also left port 8000 closed, so Ctrl+C does not orphan uvicorn.

### Client build note

The global guide uses the existing Markdown renderer, so it shares the existing
large-chunk advisory. This is a pre-existing Vite bundle-size warning, not a
failure.

### Laddlo API suite

```bash
cd data-analyzer
PYTHONPATH=$PWD /tmp/laddlo-venv/bin/python tests/test_laddlo_api.py
```

Observed output (values are from the generated sales fixture):

```
health 200
upload 63 6 88
list 1
get 63
rows 63 7
analysis 6 5
visual bar 4
insights 5
ask computed+ai The total sales is 10,252.00.
prep 50 32
train {'r2': 0.909621, 'rmse': 5.689234, 'mae': 3.967852, 'count': 13}
workflow {'rows': 63, 'columns': 6} {'rows': 60, 'columns': 6} ['success', 'success', 'success']
export csv 1694
export json 5531
export xlsx 6758
report json 5956
report html 135692
report pdf 68724
report xlsx 12773
merge 63 7
SMOKE API OK <dataset> <lookup> <merged>
```

Assertions covered:

- `/health` returns 200.
- Upload profiles a real CSV (rows, columns, quality score).
- Requests without `X-Ladora-User` are rejected with **401**.
- A different owner receives **404** for another user's dataset.
- The owner sees exactly their dataset in `/datasets`.
- Dataset detail, paginated rows, sorting and search work.
- Analysis returns statistics and insights.
- Bar visualisation aggregates real values.
- Insights endpoint returns deterministic findings.
- Assistant returns a computed answer.
- ML preparation returns train/test rows and encoded width.
- Confirmed linear-regression training returns metrics.
- Multi-step workflow executes with per-step `success` statuses.
- CSV, JSON and XLSX exports are produced.
- JSON, HTML, PDF and XLSX reports are produced.
- Merge creates a new dataset without changing the sources.

### Undo and merge-preview suite

```bash
PYTHONPATH=$PWD /tmp/laddlo-venv/bin/python tests/test_laddlo_undo_and_merge_preview.py
```

Observed output:

```
filtered {'rows': 30, 'columns': 4}
snapshot True
undo {'instruction': '1-step workflow', 'appliedAt': '…'} 40
preview 40 5
datasets after preview 2
UNDO/PREVIEW OK
```

Assertions covered:

- A destructive workflow saves an undo snapshot.
- Undo restores the previous row count and removes the history entry.
- Merge preview returns rows/columns and creates **no** dataset.
- The dataset count is unchanged after preview.
- Saving a merge remains a separate explicit request.

---

## 3. Manual/structural verification

### Nine modules

`client/src/data/modules.js` contains nine entries, ending with:

- `data` — Data Analyzer
- `cleaning` — Data Cleaning

`client/src/components/dashboard/menuItems.js` contains the new item directly
after Data Analyzer:

```js
{ name: "Data Cleaning", icon: Wand2, path: "/dashboard/data-cleaning", module: "laddlo" }
```

### Route and theme

- `/dashboard/data-cleaning` is registered in `AppRouter.jsx`.
- The old `/dashboard/laddlo` path redirects to `/dashboard/data-cleaning`.
- `moduleThemes.cleaning` (and the `laddlo` theme alias) use the lime accent.
- `[data-module="laddlo"]` CSS variables are present in `global.css`.
- The dashboard headline says “9 modules”.
- `LaddloAssistant` is mounted outside `<Routes>` in `AppRouter.jsx`, so it is
  available on the landing page and in every module and survives navigation.

### Global assistant UI

- `LaddloAssistant` renders a fixed bottom-right launcher/panel on the landing
  page and every dashboard module; it is hidden on `/login` and `/register`.
- The composer accepts typed text, browser dictation (with live levels) and one
  PNG/JPG/WEBP/GIF screenshot, validates type and the 6 MB limit client-side,
  and re-validates the signature server-side.
- Replies stream as Markdown, can be copied, and can be read aloud per message
  or automatically; speech uses the selected output language.
- Internal Markdown links are intercepted for client-side navigation and
  protocol-relative links are not treated as internal.
- Starter prompts change per module, and the header shows the current page.
- The panel focuses the composer on open, closes on Escape, stops speech and
  in-flight generation on close/unmount, and revokes preview object URLs.

### Responsive and accessibility checks

- Tab strip uses `overflow-x-auto` on narrow screens.
- Wide tables use contained horizontal scrolling with `minWidth`.
- Tabs use `role="tablist"`, `role="tab"` and `aria-selected`.
- Chart downloads operate on the rendered SVG.
- Empty, loading, error and success states are rendered in each studio.
- Destructive workflows and assistant suggestions require explicit confirmation.
- Colour contrast uses the existing design tokens and readable badge tones.

### Security checks

The API suite explicitly verifies:

- Missing owner header → 401.
- Cross-owner dataset access → 404.
- Owner-scoped listing only.

Static review confirms:

- Laddlo dataset loading requires an exact owner match.
- Legacy owner-less datasets are excluded from Laddlo while remaining available
  to the original Data Analyzer.
- Snapshot paths are checked against the snapshot directory.
- AI output is constrained to the operation catalogue; no generated code runs.
- Model training requires `confirm: true`.
- The global guide validates image signatures, caps image size at 6 MB, caps
  message/history length, and rate-limits guests separately from signed-in users.
- The guide accepts a missing/expired token as a guest but never attaches a user
  unless the JWT verifies.

---

## 4. Regression scope

All changes are additive. The following existing surfaces were not replaced:

- All eight existing dashboard routes and pages.
- Existing `/api/data/clean/*` endpoints (now owner-aware but still available).
- Existing Data Analyzer upload/download flow.
- Existing sidebar items, themes and dashboard cards.
- Existing auth middleware and JWT flow.

The client build compiled every route and component, including all pre-existing
modules. The server syntax check compiled every existing server module.

---

## 5. Known test limitations

- No browser automation suite exists in the repository, so visual/responsive
  behaviour was verified structurally and through the production build rather
  than screenshot tests.
- The Python suites generate synthetic fixtures; they assert real computations
  and response shapes, not fixed prose from the optional Gemini narrative.
- PDF/Excel binaries are checked for successful generation and non-zero size,
  not pixel-perfect content.
- Existing modules were regression-checked through build and syntax validation;
  the repository has no pre-existing unit/e2e test suite to re-run.

---

## 6. How to re-run

```bash
# Client
cd client && npm run lint && npm run build

# Server
cd server && find . -name "*.js" -not -path "*/node_modules/*" -print0 | xargs -0 -n1 node --check

# Laddlo Python API
cd data-analyzer
PYTHONPATH=$PWD /tmp/laddlo-venv/bin/python tests/test_laddlo_api.py
PYTHONPATH=$PWD /tmp/laddlo-venv/bin/python tests/test_laddlo_undo_and_merge_preview.py
```

The Python tests need the data service dependencies installed (`pandas`,
`numpy`, `fastapi`, `httpx`, `matplotlib`, `openpyxl`). They run in-process and
do not require a separately running uvicorn server. Replace `/tmp/laddlo-venv`
with your own virtualenv or system Python in the commands above.
