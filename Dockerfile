# syntax=docker/dockerfile:1

# ---------- Stage 1: build the React client ----------
FROM node:22-bookworm-slim AS client-build
# API origin baked into the built client (override with --build-arg).
ARG VITE_API_URL=https://apilado.biswamber.cv/api
ENV VITE_API_URL=$VITE_API_URL
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- Stage 2: server production dependencies ----------
FROM node:22-bookworm-slim AS server-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# ---------- Stage 3: runtime (Node API + Python data engine) ----------
FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production \
    PORT=5000 \
    LADDLO_AUTOSTART=true \
    LADDLO_SERVICE_URL=http://127.0.0.1:8000 \
    PYTHONUNBUFFERED=1

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       python3 python3-venv python3-pip tini ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python data engine and its dependencies
COPY data-analyzer/ ./data-analyzer/
RUN python3 -m venv /app/data-analyzer/.venv \
  && /app/data-analyzer/.venv/bin/pip install --no-cache-dir --upgrade pip \
  && /app/data-analyzer/.venv/bin/pip install --no-cache-dir -r /app/data-analyzer/requirements.txt

# Node API
COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/ ./server/

# Built client (served by Express in production)
COPY --from=client-build /app/client/dist ./client/dist

# Writable runtime directories
RUN mkdir -p /app/server/uploads /app/data-analyzer/uploads /app/data-analyzer/generated

EXPOSE 5000

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server/server.js"]
