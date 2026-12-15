import {
  LaddloServiceError,
  getStatus,
  proxyDownload,
  proxyStream,
  requestJson,
} from "../services/laddlo.service.js";
import { ensureDataAnalyzer } from "../services/dataAnalyzerProcess.service.js";

const fail = (res, error) => {
  const status =
    error instanceof LaddloServiceError
      ? error.status
      : Number(error?.status) >= 400
        ? Number(error.status)
        : 502;

  return res.status(status).json({
    success: false,
    message: error?.message || "The data service request failed.",
  });
};

const handle = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    fail(res, error);
  }
};

const datasetId = (req) => encodeURIComponent(req.params.id);

const query = (req, allowed) => {
  const params = new URLSearchParams();

  for (const key of allowed) {
    const value = req.query[key];

    if (value !== undefined && value !== null && String(value) !== "") {
      params.set(key, String(value));
    }
  }

  const text = params.toString();

  return text ? `?${text}` : "";
};

export const status = handle(async (req, res) => {
  const force = req.query.restart === "1";
  const processState = await ensureDataAnalyzer({
    force,
    waitMs: force ? 45_000 : 6_000,
  });
  const service = await getStatus();

  res.json({
    success: true,
    service: {
      ...service,
      // The Python /health payload wins when it is reachable; otherwise expose
      // the local process manager's real state so the UI can say "starting"
      // instead of showing a misleading "offline" error.
      available: service.available,
      autoStart: processState.autoStart,
      processStatus: processState.status,
      starting: processState.starting,
      message: service.available
        ? service.message || "Data service is online."
        : processState.message || service.message,
      logTail: processState.logTail,
    },
  });
});

export const uploadDataset = (req, res) =>
  proxyStream(req, res, {
    method: "POST",
    path: "/api/data/clean/upload",
    userId: req.user.id,
  });

export const listDatasets = handle(async (req, res) => {
  const data = await requestJson("/api/laddlo/datasets", { userId: req.user.id });
  res.json(data);
});

export const getDataset = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}`, {
    userId: req.user.id,
  });
  res.json(data);
});

export const getRows = handle(async (req, res) => {
  const suffix = query(req, ["page", "pageSize", "search", "sortBy", "sortDir"]);
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/rows${suffix}`, {
    userId: req.user.id,
  });
  res.json(data);
});

export const resetDataset = handle(async (req, res) => {
  const data = await requestJson(`/api/data/clean/${datasetId(req)}/reset`, {
    method: "POST",
    userId: req.user.id,
  });
  res.json(data);
});

export const planCleaning = handle(async (req, res) => {
  const data = await requestJson("/api/data/clean/plan", {
    method: "POST",
    userId: req.user.id,
    body: { datasetId: req.params.id, instruction: req.body?.instruction || "" },
  });
  res.json(data);
});

export const applyCleaning = handle(async (req, res) => {
  const data = await requestJson("/api/data/clean/apply", {
    method: "POST",
    userId: req.user.id,
    body: {
      datasetId: req.params.id,
      instruction: req.body?.instruction || null,
      operations: req.body?.operations || null,
      explanation: req.body?.explanation || null,
    },
  });
  res.json(data);
});

export const chat = handle(async (req, res) => {
  const data = await requestJson("/api/data/clean/chat", {
    method: "POST",
    userId: req.user.id,
    body: {
      datasetId: req.params.id,
      message: req.body?.message || "",
      history: Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [],
      language: req.body?.language || null,
    },
  });
  res.json(data);
});

export const analysis = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/analysis`, {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const visualize = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/visualize`, {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const insights = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/insights`, {
    method: "POST",
    userId: req.user.id,
    body: { explain: Boolean(req.body?.explain) },
  });
  res.json(data);
});

export const ask = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/ask`, {
    method: "POST",
    userId: req.user.id,
    body: { question: req.body?.question || "" },
  });
  res.json(data);
});

export const prepareML = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/ml/prepare`, {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const trainML = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/ml/train`, {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const mergeDatasets = handle(async (req, res) => {
  const data = await requestJson("/api/laddlo/datasets/merge", {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const workflow = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/workflow`, {
    method: "POST",
    userId: req.user.id,
    body: req.body || {},
  });
  res.json(data);
});

export const undo = handle(async (req, res) => {
  const data = await requestJson(`/api/laddlo/datasets/${datasetId(req)}/undo`, {
    method: "POST",
    userId: req.user.id,
  });
  res.json(data);
});

export const downloadDataset = (req, res) =>
  proxyDownload(
    req,
    res,
    `/api/data/clean/${datasetId(req)}/download${query(req, ["format"])}`,
    req.user.id
  );

export const exportDataset = (req, res) =>
  proxyDownload(
    req,
    res,
    `/api/laddlo/datasets/${datasetId(req)}/export${query(req, ["format"])}`,
    req.user.id
  );

export const report = (req, res) =>
  proxyDownload(
    req,
    res,
    `/api/laddlo/datasets/${datasetId(req)}/report${query(req, ["format", "explain"])}`,
    req.user.id,
    300_000
  );
