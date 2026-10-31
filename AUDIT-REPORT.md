# Ladora Nexus — Frontend Consistency Audit & Branding Cleanup

Scope: repository-wide audit of the client app (index.html, public/, assets, global CSS,
components, public/auth/dashboard pages, navigation, all AI modules, shared UI kit, states,
build config). No stack, backend, auth, or API changes.

Commits: `847d4d3` → `b42e7ef` → `f655ebf` → `926b0a1` (plus this report).

---

## 1. Root causes discovered

| # | Root cause | Evidence | Fix |
|---|-----------|----------|-----|
| 1 | **Stale favicon content under an unchanged URL.** The original `public/favicon.svg` (initial commit) was a purple `#863bff` glowing icon — the "Vite-style" tab icon users still see. Only its *content* changed later; the URL `/favicon.svg` never did, so browsers kept serving the cached purple icon. | `git show 394207f:client/public/favicon.svg` | Cache-busted link: `href="/favicon.svg?v=2"` + `sizes="any"` in `index.html`. Content is already the approved L+N monogram. |
| 2 | **Inter never loaded.** `@fontsource/inter` was in `package.json` but imported nowhere, so `--font-sans: "Inter"` silently fell back to system fonts. | grep for `@fontsource` = 0 matches | Imported weights 400–800 in `main.jsx`. |
| 3 | **No single button system.** 83 raw `<button>`s with per-module colors (blue/green/purple/cyan/indigo + rainbow gradients), mixed radii (`rounded`/`-lg`/`-xl`), heights, and focus styles; shared `Button` had only 3 variants (missing `outline`), a rainbow-gradient primary, no `...props` spread (blocks `aria-label`), and passed a number to `LoadingSpinner` (expects a key — latent bug). | repo-wide button/className survey | Rewrote `Button.jsx`: 6 variants × 6 sizes, tokenized primary (solid accent, no gradient), `plain` mode, props spread, tailwind-merge override arbitration; converted all action buttons repo-wide. |
| 4 | **Duplicated/competing style sources.** 7 files defined their own `inputClass` (three drifted variants); kit components (`Card`, `Input`, `EmptyState`, `ErrorState`, `Toaster`) used off-token `slate-*`/`white/10` values; off-token `theme-color`. | grep `const inputClass` = 8 matches | Single `src/styles/fieldClasses.js` (`fieldClass` h-11 inputs, `fieldAreaClass` textareas); all kit components and Toaster retokenized to `@theme` tokens. |
| 5 | **Dead/orphan files.** 0-byte `ui/Badge.jsx`, unused `ui/Section.jsx` + `ui/PageSection.jsx` (duplicates of `.ln-container`/`Container`), 0-byte `styles/theme.css`, orphan `public/icons.svg` sprite (0 references), starter Vite `README.md`, unused `components/email/EmailForm.jsx` (0 importers), `package.json` name `"client"`. | import-graph tracing (case-insensitive `-notlike` pitfall noted: `TemplateSelector` matched `*templates*`) | Deleted after verification; README/package name replaced. |
| 6 | **Missing not-found state.** No `path="*"` route anywhere — unknown URLs rendered blank. Empty/error UIs were ad-hoc per module. | router inspection | Added `pages/NotFound.jsx` catch-all using the kit; wired `EmptyState` into PDF sidebar + translator history. |

Notes on non-causes: no `vite.svg`, no webmanifest, no second `index.html`, no HTML served by
`server/`/`data-analyzer/`, no `#646cff` anywhere, no starter CSS fingerprints
(`max-width: 1280px`, `.logo`, `react.svg`).

## 2. Vite branding removed / replaced

- `client/README.md` — starter "React + Vite" template replaced with a real project README.
- `client/package.json` — `"name": "client"` → `"ladora-nexus-client"`.
- `index.html` — `<title>client</title>` was already fixed in an earlier pass; this audit fixed
  `theme-color` `#050816` → `#0B1020` and cache-busted the favicon.
- Deleted orphans: `theme.css`, `icons.svg`, empty `Badge.jsx`, unused `Section.jsx`/`PageSection.jsx`, dead `EmailForm.jsx`.
- Vite itself, its config, and its dependencies untouched. No manifest/OG existed; none invented
  (per instructions).

## 3. Favicon asset used

- `client/public/favicon.svg` — flat geometric **L + N monogram** (Concept A): dark `#0B1020`
  rounded tile, white L/N stems, blue `#3B82F6` diagonal. Geometry identical to
  `components/brand/LogoMark.jsx` (verified line-by-line). No Vite icon, no AI/robot/brain glyph.
- Referenced as `/favicon.svg?v=2` (any SVG-capable browser; PNG fallback not required — see §6).
- Original logo PNG (1.2 MB) was preserved at this point; later removed as unused — the SVG monogram + `favicon.svg` are the live branding.
- Production `dist/index.html` verified to contain the new link, `theme-color`, and title.

## 4. UI consistency fixes completed

**Button system** (`components/ui/Button.jsx`)
- Variants: `primary` (solid `bg-accent` → `hover:bg-accent-strong`, restrained, no gradient),
  `secondary` (border+surface), `ghost`, `outline` (accent border), `danger`, `dangerGhost`.
- Sizes: `sm` h-9, `md` h-11, `lg` h-12, `icon`/`iconMd`/`iconLg` squares; radius unified to
  `rounded-lg`; focus ring `ring-accent/70 offset-bg`; disabled opacity 55% (matches global).
- `className` merged via **tailwind-merge** (already in the locked stack) so overrides win
  deterministically; `...props` spreads `aria-label`/`title`; `plain` renders a static button for
  dense module UIs (motion flourish retained for the 9 pre-existing landing/auth/nav usages).
- Converted **all action buttons** across shell (Sidebar/Topbar/Navbar), resume builder (17),
  PDF family (21), and module pages AIChat/Email/Translator/ImageAI/DataAnalyzer/Voice (36).
  Mapping: affirmative CTAs → primary; neutral filled/bordered → secondary; destructive →
  danger/dangerGhost; icon-only → icon sizes + `aria-label`; per-file `flex-1`/`mt-*`/`w-full`
  preserved via className. All onClick/disabled/type/`e.stopPropagation()` handlers verbatim.
- Kept **raw** by design (documented): selector cards (`TemplateSelector`, AIChat chat rows,
  image-style chip), tab segmented control (StudyToolkit), skill-chip micro-remove, password-eye
  adornment (`Input.jsx`, `tabIndex=-1`). All follow the same tokens/radius/focus language.

**Fields** — `src/styles/fieldClasses.js`: one `fieldClass` (h-11, `border-line bg-surface-2`,
`text-sm`, accent focus ring) + `fieldAreaClass` for textareas. Applied to resume sections (7
dup definitions removed), EmailGenerator, Translator selects/textareas, ImageAI, DataAnalyzer,
VoiceAssistant.

**Kit & chrome tokens** — `Card` (border-line/surface-1/2, `rounded-card`, accent hover),
`Input` (labels `text-muted`, fields `bg-surface-2`, accent focus, `text-faint` placeholders),
`EmptyState`/`ErrorState`/`LoadingSpinner` (`text-cyan`, `text-ink`, `border-line`), Toaster
(`#151d2d`/`#273244`/12px). Module h1s normalized to `text-3xl font-bold tracking-tight text-ink
sm:text-4xl`; resume/PDF/module panels to `rounded-card border border-line bg-surface-1`.

**States** — NotFound route + page; `EmptyState` wired into PDF sidebar and translator history;
`ErrorState` was retained at this point as the kit's error primitive (page-level errors are currently delivered
via toasts); later removed as an unused duplicate of `EmptyState`. Loading states preserved (Button `loading` spinner + module "Loading..." text).

**Dead-file removal** (5 orphan/starter + 1 dead component, all import-verified).

## 5. Build and test results

- `npm run build` → **✓ built in ~2.5s** (every milestone gated; `dist/` regenerated).
- `npm run lint` → **8 problems (6 errors, 2 warnings)** — byte-for-byte the *pre-existing*
  baseline (set-state-in-effect ×3, impure-render ×2, react-refresh ×1; exhaustive-deps ×2).
  Lint exits 1 because of those 6 pre-existing errors; the audit introduced **0** new issues
  (one transient `fieldAreaClass` unused error appeared mid-conversion and was resolved).
- Routes verified intact: `/`, `/login`, `/register` public; `ProtectedRoute > MainLayout` with
  all 8 module routes; new `*` → NotFound. `AuthContext`, `ProtectedRoute`, `services/*` untouched
  this audit (diff-checked).
- No tests exist in the repo (`lint` is the only check besides build).

## 6. Remaining issues / manual verification required

1. **Browser favicon cache** — despite `?v=2`, verify in a fresh tab (browsers cache icons
   aggressively). Old bookmarks/previews may still show the purple icon until re-fetched.
2. **Pixel-level pass not possible here** — no browser automation in this environment. Manual
   check recommended at 320/768/1024/1440/1920px: nav drawer, dashboard sidebar, module grids,
   button rows (Convert button sets to `flex-wrap` already), no horizontal scroll.
3. **PNG favicon fallback not added** — SVG favicons are supported by all current browsers and
   the only available PNG is the old 1.2 MB logo (wrong identity, too heavy). Add a 32px PNG
   only if a legacy target is identified.
4. **Pre-existing API drift left untouched** (by design): `services/api.js` →
   `http://localhost:5000/api`, `DataAnalyzer` → `http://127.0.0.1:8000` (no JWT), only
   `imageService.js` reads `VITE_API_URL`. Unifying behind `VITE_API_URL` needs approval (env).
5. **Pre-existing lint errors** (6) remain — fixing `set-state-in-effect`/`impure-render`
   requires changing effect/fetch patterns in module internals (behavioral risk without visual
   verification); documented rather than silently altered.
6. **Decorative glows left in VoiceAssistant's landing orb** — purple removed everywhere except
   intentional semantic red/emerald status colors and the printable resume templates (light
   theme by requirement).

## 7. Files modified (summary)

- **Branding/meta:** `index.html`, `README.md`, `package.json`, deleted `public/icons.svg`,
  `styles/theme.css`, `ui/Badge.jsx`, `ui/Section.jsx`, `ui/PageSection.jsx`,
  `components/email/EmailForm.jsx`.
- **System:** `main.jsx` (font imports + Toaster tokens), `styles/fieldClasses.js` (new),
  `styles/global.css` (unchanged — already canonical), `pages/NotFound.jsx` (new),
  `routes/AppRouter.jsx` (catch-all).
- **Kit:** `ui/Button.jsx`, `Card.jsx`, `Input.jsx`, `EmptyState.jsx`, `ErrorState.jsx`,
  `LoadingSpinner.jsx`.
- **Shell/nav:** `Sidebar.jsx`, `Topbar.jsx`, `Navbar.jsx`.
- **Resume (11 files):** ResumeBuilder + 9 section/selector components +
  `ResumeTemplatePreview` (panels/inputs/headings tokenized; `templates/*` print themes
  untouched).
- **PDF family (7 files):** PDFCard, PDFChatInput, PDFViewer, StudyToolkit, PDFChatWindow,
  PDFSidebar, UploadBox.
- **Modules (7 pages):** AIChat, PDFChat, TranslatorPage, ImageAI, EmailGenerator,
  VoiceAssistant, DataAnalyzer (buttons/fields/headings/surfaces tokenized; handlers, API
  calls, and auth logic unchanged).
