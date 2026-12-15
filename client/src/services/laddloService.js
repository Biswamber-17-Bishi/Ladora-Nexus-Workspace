import BASE_URL from "./api";

/**
 * Client for the authenticated Laddlo gateway (Express → FastAPI).
 *
 * Files never go straight to FastAPI: the gateway adds the JWT-authenticated
 * user id so the data service can enforce dataset ownership.
 */
const API = `${BASE_URL}/laddlo`;

const token = () => localStorage.getItem("token");

const authHeaders = (extra = {}) => {
  const headers = { ...extra };
  const value = token();

  if (value) headers.Authorization = `Bearer ${value}`;

  return headers;
};

const parseBody = async (response) => {
  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: text };
  }
};

const ensureOk = async (response) => {
  const data = await parseBody(response);

  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.message || data?.detail || `Laddlo request failed (${response.status}).`
    );
  }

  return data;
};

const request = async (path, options = {}) => {
  const headers = authHeaders(
    options.body ? { "Content-Type": "application/json" } : {}
  );
  const response = await fetch(`${API}${path}`, { ...options, headers });

  return ensureOk(response);
};

const query = (params = {}) => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value) !== "") {
      search.set(key, String(value));
    }
  });

  const text = search.toString();
  return text ? `?${text}` : "";
};

const filenameFrom = (response, fallback) => {
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);

  if (!match) return fallback;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
};

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
};

const fetchBlob = async (path, fallbackName) => {
  const response = await fetch(`${API}${path}`, { headers: authHeaders() });

  if (!response.ok) {
    const data = await parseBody(response);
    throw new Error(data?.message || data?.detail || "Download failed.");
  }

  return {
    blob: await response.blob(),
    filename: filenameFrom(response, fallbackName),
  };
};

export const getStatus = async ({ restart = false } = {}) => {
  const data = await request(`/status${restart ? "?restart=1" : ""}`);
  return data.service;
};

export const listDatasets = async () => {
  const data = await request("/datasets");
  return data.datasets || [];
};

export const getDataset = async (id) => {
  const data = await request(`/datasets/${encodeURIComponent(id)}`);
  return data.dataset;
};

export const getRows = async (
  id,
  { page = 1, pageSize = 25, search = "", sortBy = "", sortDir = "asc" } = {}
) =>
  request(
    `/datasets/${encodeURIComponent(id)}/rows${query({
      page,
      pageSize,
      search,
      sortBy,
      sortDir,
    })}`
  );

/**
 * Upload with progress. XHR is used because fetch has no upload-progress event.
 */
export const uploadDataset = (file, onProgress) =>
  new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API}/datasets`);

    const value = token();

    if (value) xhr.setRequestHeader("Authorization", `Bearer ${value}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data;

      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data?.success !== false) {
        resolve(data);
        return;
      }

      reject(
        new Error(
          data?.message || data?.detail || `Upload failed (${xhr.status}).`
        )
      );
    };

    xhr.onerror = () =>
      reject(new Error("Upload failed. Check that the API is running."));
    xhr.ontimeout = () => reject(new Error("Upload timed out."));
    xhr.timeout = 10 * 60 * 1000;
    xhr.send(form);
  });

export const resetDataset = async (id) => {
  const data = await request(`/datasets/${encodeURIComponent(id)}/reset`, {
    method: "POST",
  });

  return data.dataset;
};

export const planCleaning = (id, instruction) =>
  request(`/datasets/${encodeURIComponent(id)}/plan`, {
    method: "POST",
    body: JSON.stringify({ instruction }),
  });

export const applyCleaning = (id, payload) =>
  request(`/datasets/${encodeURIComponent(id)}/apply`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const runWorkflow = (id, payload) =>
  request(`/datasets/${encodeURIComponent(id)}/workflow`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const undoLastStep = async (id) => {
  const data = await request(`/datasets/${encodeURIComponent(id)}/undo`, {
    method: "POST",
  });

  return data.dataset;
};

export const chatWithLaddlo = (id, message, history = [], language = "English") =>
  request(`/datasets/${encodeURIComponent(id)}/chat`, {
    method: "POST",
    body: JSON.stringify({ message, history, language }),
  });

export const getAnalysis = (id, options = {}) =>
  request(`/datasets/${encodeURIComponent(id)}/analysis`, {
    method: "POST",
    body: JSON.stringify(options),
  });

export const getVisualization = (id, spec) =>
  request(`/datasets/${encodeURIComponent(id)}/visualize`, {
    method: "POST",
    body: JSON.stringify(spec),
  });

export const getInsights = (id, explain = false) =>
  request(`/datasets/${encodeURIComponent(id)}/insights`, {
    method: "POST",
    body: JSON.stringify({ explain }),
  });

export const askLaddlo = (id, question) =>
  request(`/datasets/${encodeURIComponent(id)}/ask`, {
    method: "POST",
    body: JSON.stringify({ question }),
  });

export const prepareML = (id, spec) =>
  request(`/datasets/${encodeURIComponent(id)}/ml/prepare`, {
    method: "POST",
    body: JSON.stringify(spec),
  });

export const trainML = (id, spec) =>
  request(`/datasets/${encodeURIComponent(id)}/ml/train`, {
    method: "POST",
    body: JSON.stringify(spec),
  });

export const mergeDatasets = (payload) =>
  request("/datasets/merge", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const downloadDataset = async (id, format = "csv") => {
  const { blob, filename } = await fetchBlob(
    `/datasets/${encodeURIComponent(id)}/export${query({ format })}`,
    `dataset.${format}`
  );

  saveBlob(blob, filename);
};

export const downloadReport = async (id, format = "pdf") => {
  const { blob, filename } = await fetchBlob(
    `/datasets/${encodeURIComponent(id)}/report${query({ format, explain: true })}`,
    `laddlo-report.${format}`
  );

  saveBlob(blob, filename);
};

export const openHtmlReport = async (id) => {
  const { blob } = await fetchBlob(
    `/datasets/${encodeURIComponent(id)}/report${query({
      format: "html",
      explain: true,
    })}`,
    "laddlo-report.html"
  );
  const htmlBlob = new Blob([await blob.text()], { type: "text/html" });
  const url = URL.createObjectURL(htmlBlob);
  const windowRef = window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);

  if (!windowRef) {
    throw new Error("Allow pop-ups to open the HTML report.");
  }
};

export default {
  getStatus,
  listDatasets,
  getDataset,
  getRows,
  uploadDataset,
  resetDataset,
  planCleaning,
  applyCleaning,
  runWorkflow,
  undoLastStep,
  chatWithLaddlo,
  getAnalysis,
  getVisualization,
  getInsights,
  askLaddlo,
  prepareML,
  trainML,
  mergeDatasets,
  downloadDataset,
  downloadReport,
  openHtmlReport,
};
