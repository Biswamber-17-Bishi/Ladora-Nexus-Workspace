import http from "http";
import https from "https";

/**
 * Thin, authenticated gateway to the Python Laddlo service.
 *
 * The browser never gets the FastAPI URL. Express attaches the authenticated
 * Mongo user id (and an optional shared secret) so Python can enforce dataset
 * ownership on every request.
 */
const SERVICE_URL = process.env.LADDLO_SERVICE_URL || "http://127.0.0.1:8000";
const INTERNAL_SECRET = process.env.LADDLO_INTERNAL_SECRET || "";
const JSON_TIMEOUT = Number(process.env.LADDLO_TIMEOUT_MS) || 180_000;
const UPLOAD_TIMEOUT = Number(process.env.LADDLO_UPLOAD_TIMEOUT_MS) || 600_000;

export class LaddloServiceError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "LaddloServiceError";
    this.status = status;
  }
}

const gatewayHeaders = (userId, extra = {}) => {
  const headers = {
    ...extra,
    "x-ladora-user": String(userId || ""),
  };

  if (INTERNAL_SECRET) {
    headers["x-ladora-internal"] = INTERNAL_SECRET;
  }

  return headers;
};

const parsePayload = (text) => {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const upstreamMessage = (payload, fallback) => {
  if (!payload) return fallback;

  if (typeof payload.detail === "string") return payload.detail;

  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => item?.msg || item?.message || String(item))
      .join(", ");
  }

  return payload.message || payload.error || fallback;
};

export const getServiceUrl = () => SERVICE_URL;

export const isConfigured = () => Boolean(SERVICE_URL);

export const requestJson = async (path, { method = "GET", body, userId } = {}) => {
  const headers = gatewayHeaders(userId);

  if (body !== undefined && body !== null) {
    headers["content-type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`${SERVICE_URL}${path}`, {
      method,
      headers,
      body: body === undefined || body === null ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(JSON_TIMEOUT),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new LaddloServiceError(
        "The data service took too long to respond. Try a smaller request.",
        504
      );
    }

    throw new LaddloServiceError(
      "The local data engine is still starting. Retry in a moment; if it stays offline, check the server console.",
      503
    );
  }

  const text = await response.text();
  const payload = parsePayload(text);

  if (!response.ok) {
    throw new LaddloServiceError(
      upstreamMessage(payload, text || `Data service error (${response.status}).`),
      response.status
    );
  }

  if (payload === null) {
    throw new LaddloServiceError("The data service returned an invalid response.", 502);
  }

  return payload;
};

export const getStatus = async () => {
  try {
    const response = await fetch(`${SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(6_000),
    });
    const payload = await response.json();

    return {
      available: response.ok,
      url: SERVICE_URL,
      ...payload,
    };
  } catch {
    return {
      available: false,
      url: SERVICE_URL,
      message:
        "The local data engine is starting or offline. Ladora Nexus retries automatically; check the server console if this persists.",
    };
  }
};

/**
 * Pipe a raw request (multipart upload) or a GET download to FastAPI without
 * buffering the body in Node memory.
 */
export const proxyStream = (req, res, { method = "GET", path, userId, timeout } = {}) => {
  const base = new URL(SERVICE_URL);
  const transport = base.protocol === "https:" ? https : http;
  const headers = gatewayHeaders(userId);

  // Preserve multipart headers exactly (including the boundary).
  if (req.headers["content-type"]) {
    headers["content-type"] = req.headers["content-type"];
  }

  if (req.headers["content-length"]) {
    headers["content-length"] = req.headers["content-length"];
  }

  if (req.headers["accept"]) {
    headers.accept = req.headers["accept"];
  }

  const upstream = transport.request(
    {
      protocol: base.protocol,
      hostname: base.hostname,
      port: base.port || (base.protocol === "https:" ? 443 : 80),
      path: `${base.pathname.replace(/\/$/, "")}${path}`,
      method,
      headers,
    },
    (response) => {
      res.status(response.statusCode || 502);

      for (const header of [
        "content-type",
        "content-disposition",
        "content-length",
        "cache-control",
      ]) {
        if (response.headers[header]) {
          res.setHeader(header, response.headers[header]);
        }
      }

      response.pipe(res);
    }
  );

  upstream.setTimeout(timeout || UPLOAD_TIMEOUT, () => {
    upstream.destroy(new Error("The data service timed out."));
  });

  upstream.on("error", (error) => {
    if (res.headersSent) {
      res.destroy(error);
      return;
    }

    res.status(503).json({
      success: false,
      message:
        "The local data engine is not ready yet. Retry in a moment; Ladora Nexus restarts it automatically when possible.",
    });
  });

  req.on("aborted", () => upstream.destroy());

  if (method === "GET" || method === "HEAD") {
    upstream.end();
  } else {
    req.pipe(upstream);
  }
};

export const proxyDownload = (req, res, path, userId, timeout = 300_000) =>
  proxyStream(req, res, { method: "GET", path, userId, timeout });
