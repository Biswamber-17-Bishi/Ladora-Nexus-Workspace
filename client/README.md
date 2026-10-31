# Ladora Nexus — Client

React frontend for Ladora Nexus, a connected AI workspace: chat, document
intelligence (PDF), translation, resume building, image generation, email
drafting, voice assistance, and data analysis.

## Stack

- React 19 + Vite 8
- React Router (protected dashboard routes)
- Tailwind CSS v4 (`src/styles/global.css` — single design-token system)
- Framer Motion, Lucide icons, Recharts, react-hot-toast
- Inter (self-hosted via `@fontsource/inter`)

## Scripts

```bash
npm install   # install dependencies
npm run dev   # start dev server
npm run build # production build (outputs to dist/
npm run lint  # eslint
npm run preview # preview the production build
```

## Structure

- `src/landing/` — public landing page sections
- `src/pages/auth/` — login / registration
- `src/layouts/MainLayout.jsx` — dashboard shell (sidebar + topbar)
- `src/pages/dashboard/` — AI feature modules
- `src/components/ui/` — shared design-system components (Button, Card, Input, states)
- `src/components/brand/LogoMark.jsx` — L+N brand monogram (also the favicon source)
- `src/data/modules.js` — canonical module catalog shared by landing + auth

## Branding

- Favicon: `public/favicon.svg` - flat geometric L + N monogram on the dark
  app tile. Branding is the inline `components/brand/LogoMark.jsx` monogram +
  `favicon.svg`; the old 1.2 MB logo PNG was removed as unused.
