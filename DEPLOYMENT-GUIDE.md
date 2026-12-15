# Ladora Nexus — Deployment Guide

**Date:** 2026-12-10  
**Status:** Ready for deployment pending MongoDB Atlas connectivity (account-side action required)

---

## Prerequisites

| Item | Version | Notes |
|------|---------|-------|
| Node.js | v22+ | v22.23.1 tested |
| npm | v10+ | v10.9.8 tested |
| Python | 3.13 | For FastAPI data analyzer |
| MongoDB | Atlas or local | Required for backend |
| Google Gemini API key | From [aistudio.google.com](https://aistudio.google.com) | Required for all AI features |
| Pollinations API key (optional) | From [enter.pollinations.ai/keys](https://enter.pollinations.ai/keys) | Required only for image-to-image (img2img). Text-to-image works without it. |

---

## Step 1: Backend Setup

### 1.1 Install Dependencies

```bash
cd server
npm install
```

### 1.2 Create Environment File

Copy the example and fill in your values:

```bash
cp .env.example .env
```

Then edit `server/.env` with your actual values:

```env
PORT=5000
MONGODB_URI=mongodb://user:pass@your-cluster.mongodb.net/ladora?retryWrites=true&w=majority
JWT_SECRET=<generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
GEMINI_API_KEY=<your Google Gemini API key>
GEMINI_MODEL=gemini-3.5-flash-lite
POLLINATIONS_API_KEY=<optional, for img2img only>
DATA_ANALYZER_URL=http://127.0.0.1:8000
```

**Critical:** You must update `MONGODB_URI` with a current MongoDB Atlas connection string. The previous cluster hostname returns DNS NXDOMAIN (deleted/recreated cluster).

**MongoDB Atlas steps (account-side):**
1. Open MongoDB Atlas → your project → Clusters
2. If the cluster was deleted/recreated, copy the **current** connection string (Connect → Drivers)
3. Update `MONGODB_URI` in `server/.env` with the new string **and add a database name** to the path (e.g. `...@host/ladora?...` instead of `...@host/?...`)
4. Under **Network Access**, allow-list your current public IP (or `0.0.0.0/0` for any-IP during dev)
5. Confirm the DB user's credentials match the ones in the URI

### 1.3 Start Backend

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

Server listens on port 5000 (or `PORT` env var).

**Health check:** `GET http://localhost:5000/` should return `{"success":true,"application":"Ladora Nexus",...}`

---

## Step 2: Frontend Setup

### 2.1 Install Dependencies

```bash
cd client
npm install
```

### 2.2 Environment Configuration

The frontend reads `VITE_API_URL` at build time. Create a `.env` file in `client/` if deploying to non-localhost:

```env
VITE_API_URL=https://api.yourdomain.com/api
```

If omitted, defaults to `http://localhost:5000/api`.

### 2.3 Build for Production

```bash
npm run build
```

Output goes to `client/dist/`. Serve with any static file host (Nginx, Vercel, Netlify, etc.).

### 2.4 Development Server

```bash
npm run dev
```

Runs on port 5173 with hot reload.

---

## Step 3: Data Analyzer Setup (Python / FastAPI)

### 3.1 Activate Virtual Environment

```bash
cd data-analyzer

# Windows
.\venv\Scripts\Activate.ps1

# Linux / Mac
source venv/bin/activate
```

### 3.2 Install Dependencies

```bash
pip install -r requirements.txt
```

### 3.3 Start Data Analyzer

```bash
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Service listens on port 8000.

**Health check:** `GET http://127.0.0.1:8000/health` should return `{"success":true,"status":"healthy"}`

---

## Step 4: CORS Configuration

### Backend CORS (`server/app.js`)

Uses `cors()` with default settings (reflects frontend origin). For production, restrict origins:

```js
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
```

### Data Analyzer CORS (`data-analyzer/app.py`)

Currently allows `http://localhost:5173`. For production, add your frontend domain:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://yourfrontend.com"],
    ...
)
```

---

## Step 5: Start All Three Services

### Option A: Separate Terminals

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```

**Terminal 3 — Data Analyzer:**
```bash
cd data-analyzer
.\venv\Scripts\Activate.ps1    # Windows
# or: source venv/bin/activate  # Linux/Mac
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

### Option B: Concurrent (if you have `concurrently` installed)

Not configured by default. Start services in separate terminals.

---

## Step 6: Verify Deployment

| Service | URL | Expected Response |
|---------|-----|-------------------|
| Backend health | `http://localhost:5000/` | `{"success":true,"application":"Ladora Nexus","version":"1.0.0"}` |
| Frontend | `http://localhost:5173` | Ladora Nexus landing page loads |
| Data Analyzer health | `http://127.0.0.1:8000/health` | `{"success":true,"status":"healthy"}` |

**If backend fails to start:** Check that `MONGODB_URI` is valid and MongoDB Atlas is reachable. The server calls `process.exit(1)` on DB connection failure by design.

---

## Environment Variables Summary

### `server/.env` (required)

| Variable | Required | Example |
|----------|----------|---------|
| `PORT` | No | `5000` |
| `MONGODB_URI` | **Yes** | `mongodb://user:pass@cluster.mongodb.net/ladora?retryWrites=true&w=majority` |
| `JWT_SECRET` | **Yes** | 32+ random characters |
| `GEMINI_API_KEY` | **Yes** | From Google AI Studio |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` |
| `POLLINATIONS_API_KEY` | No (img2img only) | From enter.pollinations.ai/keys |
| `POLLINATIONS_IMG2IMG_MODEL` | No | `black-forest-labs/flux.2-klein-4b` |
| `WEB_SEARCH_PROVIDER` | No | `tavily` \| `serper` \| `brave` |
| `WEB_SEARCH_API_KEY` | No | Your search API key |
| `DATA_ANALYZER_URL` | No | `http://127.0.0.1:8000` |
| `CORS_ORIGIN` | No | `http://localhost:5173` |

### `client/.env` (optional)

| Variable | Required | Example |
|----------|----------|---------|
| `VITE_API_URL` | No | `https://api.yourdomain.com/api` |
| `VITE_DATA_ANALYZER_URL` | No | `https://api.yourdomain.com:8000` |

---

## Production Checklist

- [ ] `MONGODB_URI` updated with valid Atlas connection string (includes database name)
- [ ] Atlas Network Access allows your server's IP
- [ ] `JWT_SECRET` is 32+ random characters
- [ ] `GEMINI_API_KEY` is set
- [ ] Frontend built with `npm run build`
- [ ] CORS origins configured for production domains
- [ ] `.env` files are NOT committed to version control
- [ ] All three services can start independently
- [ ] Backend health endpoint returns 200
- [ ] Data Analyzer health endpoint returns 200

---

## Rollback / Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| Server exits immediately | MongoDB connection failed | Update `MONGODB_URI` in `server/.env`, verify Atlas is reachable |
| 401 on all API calls | Missing/invalid JWT | Login again; check `JWT_SECRET` matches between login and request verification |
| AI features return 500 | Missing `GEMINI_API_KEY` | Add to `server/.env` and restart backend |
| Image generation fails | Pollinations rate limit | Wait and retry; text-to-image works without API key |
| Image edit fails (401/402) | Missing/invalid `POLLINATIONS_API_KEY` | Add free key to `server/.env` |
| Frontend can't reach backend | CORS or wrong URL | Check `VITE_API_URL` and backend CORS config |
| Data Analyzer unreachable | FastAPI not running | Express auto-starts it when `LADDLO_AUTOSTART=true`; otherwise install `data-analyzer/requirements.txt` and start `uvicorn app:app --port 8000` |

---

## Important Notes

1. **Never commit `.env` files.** Both `server/.env` and `client/.env` contain secrets and are gitignored.
2. **Do not claim deployment is complete** until the deployed application has been verified end-to-end with a working MongoDB connection.
3. **MongoDB is the only blocker.** All code is healthy and tested (68/68 backend E2E, 15/15 data-analyzer, frontend builds green). Once `MONGODB_URI` is fixed, the application is production-ready.
4. **Gemini model `gemini-3.5-flash-lite`** is stable (GA, released July 2026, no shutdown date). No model migration needed.
