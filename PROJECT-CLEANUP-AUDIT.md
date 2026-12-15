# Ladora Nexus — Project Cleanup Audit

Date: 2026-12-15
Scope: `Ladora-Nexus/` repository (frontend, backend, Python data service, assets, config, docs)
Mode: **Inspection only** — nothing was deleted or modified during this audit.

---

## 1. Safety rules followed

- No working module was modified or removed.
- No frontend redesign, refactor, API/route/controller/schema/config change.
- No dependency removed.
- No file deleted.
- Environment files and assets were inspected by name only; **no secret values were read or printed**.

---

## 2. Repository inventory

| Area | Files (excl. deps/build/uploads) | Notes |
|---|---:|---|
| `client/src` | 139 | React app |
| `server` | 103 total (86 `.js`) | Express API |
| `data-analyzer` | 127 total (19 `.py` + 2 test files + config) | FastAPI data engine |
| Root documentation | 8 `.md` | Phase reports and guides |
| Runtime data | `uploads/` 36 files (900 KB), `server/uploads` 2.2 MB, `server/chat-files` empty | Untracked |
| Git | 265 tracked files, branch `main` | 12 modified + 1 untracked (recent landing redesign), ahead 1 |

Ignored and untracked (correctly): `node_modules/`, `data-analyzer/.venv/`, `data-analyzer/venv/`, `client/dist/`, `__pycache__/`, `uploads/`, `server/uploads/`, `server/.env`.

No build output, dependencies, uploads or environment files are tracked by Git (verified with `git ls-files`).

---

## 3. Reference verification method

File usage was not judged by name or age. The following was done:

1. **Frontend import graph** built from the real entry point `client/src/main.jsx`, resolving relative imports, `import()`, `require()`, CSS and asset imports, index files and directory imports.
2. **Backend import graph** built from `server/server.js` through `app.js`, routes, controllers, services, models and middleware.
3. **Python import graph** parsed with `ast` from `data-analyzer/app.py`, resolving `services.*` packages (including imports inside functions, which a plain grep would miss).
4. **Asset references** checked in `index.html`, CSS and runtime string paths.
5. **Dependency references** checked against source imports, `vite.config.js`, `eslint.config.js` and `package.json` scripts.
6. **Exact duplicates** checked with MD5 hashes across all project files.
7. **Git tracking** checked for every runtime/build directory.

### Import-graph results

| Entry point | Reachable files | Unreachable source files |
|---|---:|---|
| `client/src/main.jsx` | 139 | **0** |
| `server/server.js` | 86 | **0** |
| `data-analyzer/app.py` | 17 | 0 (2 test files are intentionally not imported) |

**No unused source component, page, service, controller, route, model or Python service was found.** Every source file in the project is reachable from a real entry point.

---

## 4. Findings by requested check

| Check | Result |
|---|---|
| Unused components | None found |
| Unused images/icons | None found (`client/public/favicon.svg` is referenced by `index.html`) |
| Duplicate files | None (MD5 scan found zero exact duplicates) |
| Old experimental files | None in source; only historical report documents (see B2) |
| Unused dependencies | 5 npm packages with no references (see B1) |
| Redundant documentation | 6 superseded phase reports (see B2) |
| Temporary files | None (no `.log`, `.bak`, `.orig`, `.tmp`, `.DS_Store`, `.swp`) |
| Build artifacts | `client/dist/` + 3 `__pycache__/` dirs outside venvs |
| Unnecessary generated files | Same as build artifacts |
| Duplicate/obsolete tests | None (2 distinct Python smoke tests) |

---

## 5. Classification

### Category A — Safe to delete (regenerable, untracked)

| Path | Size | Reason |
|---|---:|---|
| `client/dist/` | 5.6 MB (136 files) | Vite build output, ignored by Git, recreated with `npm run build` |
| `data-analyzer/__pycache__/` | 116 KB | Python bytecode cache |
| `data-analyzer/services/__pycache__/` | 540 KB | Python bytecode cache |
| `data-analyzer/tests/__pycache__/` | 20 KB | Python bytecode cache |

All four are ignored by Git and can be recreated at any time. `.venv`, `venv`, `node_modules` and `uploads` caches are **not** included.

### Category B — Probably unused (needs approval / verification)

| Candidate | Reason |
|---|---|
| npm `@radix-ui/react-slot` | No import or reference anywhere in `client/src`, configs or HTML |
| npm `axios` | No reference; all HTTP goes through `fetch` |
| npm `react-scroll` | No reference; navigation uses anchor links |
| npm `@types/react`, `@types/react-dom` | Project is JavaScript with no `tsconfig`; build does not use them (editor IntelliSense only) |
| `data-analyzer/venv/` (319 MB) | Windows-layout virtualenv (`Scripts/`, `Lib/`), unusable on this Linux machine; the working environment is `.venv/` |
| `AUDIT-REPORT.md`, `REDESIGN-REPORT.md`, `FULL-STACK-AUDIT-REPORT.md`, `FINAL-TEST-REPORT.md`, `PROJECT-FINAL-STATUS.md`, `LADDLO-TEST-REPORT.md` | Historical phase snapshots, superseded by the current code. Recommend archiving in `docs/archive/` rather than deleting outright |

### Category C — Keep (required)

| Item | Reason |
|---|---|
| Every file under `client/src` | Reachable from `main.jsx` (routes, 8 modules, Laddlo, shared UI) |
| Every `.js` file under `server` | Reachable from `server.js` |
| `data-analyzer/app.py`, `laddlo_routes.py`, all `services/*.py` | Reachable from the FastAPI entry point |
| `data-analyzer/tests/*.py` | Valid smoke tests (see D3 note about missing dev deps) |
| `client/public/favicon.svg` | Referenced in `index.html` |
| `server/.env`, `server/.env.example` | Environment configuration (never printed, never touched) |
| `package.json`, `package-lock.json`, `requirements.txt`, `vite.config.js`, `eslint.config.js` | Build/run configuration |
| `node_modules/`, `data-analyzer/.venv/` | Installed dependencies |
| `DEPLOYMENT-GUIDE.md`, `LADDLO-MODULE-DOCUMENTATION.md`, `client/README.md` | Current, useful documentation |
| `client/src/services/__init__.py` (empty) | Python package marker — required |

### Category D — Uncertain (needs your decision)

| Path | Why uncertain |
|---|---|
| `uploads/` (36 report files, 900 KB) | Generated reports — outputs of your datasets. They can be regenerated, but may be user data you still want |
| `server/uploads/` (2.2 MB) | Files uploaded through the app; user data |
| `server/chat-files/` (empty) | Runtime directory for chat attachments; keep if the feature writes there |
| `data-analyzer/generated/` (empty) | Runtime output directory |

---

## 6. Dependency verification detail

### Client (`client/package.json`)

- **Used:** `@fontsource/inter`, `@tailwindcss/vite` (vite config), `clsx`, `framer-motion`, `highlight.js`, `jspdf`, `katex`, `lucide-react`, `react`, `react-dom`, `react-hot-toast`, `react-markdown`, `react-pdf`, `react-router-dom`, `recharts`, `rehype-katex`, `remark-gfm`, `remark-math`, `tailwind-merge`, `tailwindcss`.
- **No references found:** `@radix-ui/react-slot`, `axios`, `react-scroll`, `@types/react`, `@types/react-dom`.
- **Dev used:** `@eslint/js`, `@vitejs/plugin-react`, `eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `vite`.

### Server (`server/package.json`)

All dependencies are imported by the source: `@google/genai`, `bcrypt`, `cookie-parser`, `cors`, `dotenv`, `express`, `helmet`, `jsonwebtoken`, `mongoose`, `morgan`, `multer`, `pdf-parse`, `pdfkit`. Dev: `nodemon` (used by `npm run dev`).

### Python (`data-analyzer/requirements.txt`)

| Package | Evidence |
|---|---|
| `fastapi`, `uvicorn` | FastAPI app + uvicorn launch |
| `python-multipart` | Required by FastAPI for file uploads (implicit, no direct import) |
| `pandas`, `numpy` | Imported in 14 / 5 files |
| `openpyxl` | Imported directly; also pandas `.xlsx` engine |
| `xlrd` | pandas legacy `.xls` engine (implicit) |
| `matplotlib` | Imported in 2 files |
| `pypdf`, `pdfplumber` | PDF parsing |
| `python-docx` | Imported as `docx` |
| `google-genai` | Imported as `google.genai` |

No Python requirement is provably unused.

---

## 7. Additional observations (not cleanup candidates)

- `data-analyzer/tests/` need `pytest` and `httpx` (for `fastapi.testclient`), which are not installed in `.venv` and not declared in any requirements file. The tests cannot run today without adding dev dependencies. This is a gap to fix, not a reason to delete the tests.
- No root `README.md` exists. `client/README.md` covers the frontend only.
- The 12 modified + 1 untracked files are the recent landing-page work. **Commit them before cleanup** so every change is recoverable from Git.

---

## 8. Proposed cleanup manifest (awaiting approval)

Category A only:

```
client/dist/                        (5.6 MB, 136 files)
data-analyzer/__pycache__/           (116 KB)
data-analyzer/services/__pycache__/  (540 KB)
data-analyzer/tests/__pycache__/     (20 KB)
```

Nothing from Categories B, C or D will be touched without individual approval.

Recovery: all Category A entries are untracked and regenerable (`npm run build`, Python re-caches automatically), so removal is fully reversible.
