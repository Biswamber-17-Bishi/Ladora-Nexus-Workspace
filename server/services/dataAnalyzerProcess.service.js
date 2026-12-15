import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(HERE, "../../data-analyzer");
const SERVICE_URL = process.env.LADDLO_SERVICE_URL || "http://127.0.0.1:8000";
const AUTO_START = String(process.env.LADDLO_AUTOSTART || "true").toLowerCase() !== "false";
const START_TIMEOUT_MS = Number(process.env.LADDLO_START_TIMEOUT_MS) || 45_000;
const RETRY_COOLDOWN_MS = Number(process.env.LADDLO_RETRY_COOLDOWN_MS) || 15_000;
const MAX_LOG_LINES = 24;

const state = {
  status: "idle", // idle | starting | online | failed | disabled
  message: "",
  url: SERVICE_URL,
  pid: null,
  python: "",
  autoStart: AUTO_START,
  log: [],
};

let child = null;
let starting = null;
let lastHealthAt = 0;
let lastFailureAt = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const appendLog = (chunk) => {
  const text = String(chunk || "").trim();
  if (!text) return;

  for (const line of text.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean) continue;
    state.log.push(clean.slice(0, 400));
  }

  if (state.log.length > MAX_LOG_LINES) {
    state.log.splice(0, state.log.length - MAX_LOG_LINES);
  }
};

const isHealthy = async (timeout = 1_500) => {
  try {
    const response = await fetch(`${SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(timeout),
    });
    return response.ok;
  } catch {
    return false;
  }
};

const pythonCandidates = () => {
  const manual = String(process.env.LADDLO_PYTHON_BIN || "").trim();
  const candidates = [];

  if (manual) {
    candidates.push(path.isAbsolute(manual) ? manual : path.resolve(DATA_DIR, manual));
  }

  // If the server was launched from an activated virtualenv, use it.
  const activeVenv = String(process.env.VIRTUAL_ENV || "").trim();
  if (activeVenv) {
    candidates.push(
      process.platform === "win32"
        ? path.join(activeVenv, "Scripts", "python.exe")
        : path.join(activeVenv, "bin", "python")
    );
  }

  // Common virtualenv layouts. Choose the layout for the current OS so a
  // Windows venv copied into a Linux clone is never executed by mistake.
  for (const venv of [".venv", "venv"]) {
    if (process.platform === "win32") {
      candidates.push(path.join(DATA_DIR, venv, "Scripts", "python.exe"));
    } else {
      candidates.push(path.join(DATA_DIR, venv, "bin", "python"));
      candidates.push(path.join(DATA_DIR, venv, "bin", "python3"));
    }
  }

  return candidates;
};

const canRunDataService = (command) => {
  try {
    const probe = spawnSync(command, ["-c", "import uvicorn, pandas"], {
      cwd: DATA_DIR,
      // Importing pandas can be slow on a cold cache (Windows, antivirus,
      // network drives), so do not declare an interpreter broken too early.
      timeout: 15_000,
      windowsHide: true,
      stdio: "ignore",
    });
    return probe.status === 0;
  } catch {
    return false;
  }
};

const resolvePython = () => {
  // A venv that exists but is missing requirements must not shadow a working
  // interpreter later on PATH, so probe every candidate before using it.
  for (const candidate of pythonCandidates()) {
    try {
      if (fs.existsSync(candidate) && canRunDataService(candidate)) return candidate;
    } catch {
      /* ignore unreadable candidates */
    }
  }

  for (const command of process.platform === "win32" ? ["python", "py"] : ["python3", "python"]) {
    if (canRunDataService(command)) return command;
  }

  return "";
};

const snapshot = () => ({
  ...state,
  starting: state.status === "starting",
  available: state.status === "online",
  logTail: state.log.slice(-8),
});

const markOnline = () => {
  state.status = "online";
  state.message = "Data service is online.";
  lastHealthAt = Date.now();
};

const markFailed = (message) => {
  state.status = "failed";
  state.message = message;
  state.pid = null;
  lastFailureAt = Date.now();
};

const pollUntilHealthy = async () => {
  const deadline = Date.now() + START_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (await isHealthy(1_200)) {
      markOnline();
      return;
    }

    if (child && child.exitCode !== null) {
      markFailed(
        "The Python data service stopped while starting. Check that its dependencies are installed (pip install -r requirements.txt)."
      );
      return;
    }

    await sleep(700);
  }

  markFailed(
    "The Python data service did not become ready in time. Check the server log, then retry."
  );

  if (child) {
    try {
      child.kill();
    } catch {
      /* already gone */
    }
    child = null;
  }
};

const startProcess = () => {
  const python = resolvePython();

  if (!python) {
    markFailed(
      "Python was not found. Install Python 3.10+ and the packages in data-analyzer/requirements.txt, then set LADDLO_PYTHON_BIN if needed."
    );
    return;
  }

  state.python = python;
  state.status = "starting";
  state.message = "Starting the local data service…";
  state.pid = null;
  state.log = [];

  try {
    child = spawn(
      python,
      [
        "-m",
        "uvicorn",
        "app:app",
        "--host",
        "127.0.0.1",
        "--port",
        "8000",
        "--log-level",
        "warning",
      ],
      {
        cwd: DATA_DIR,
        env: { ...process.env, PYTHONUNBUFFERED: "1" },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      }
    );

    state.pid = child.pid || null;

    child.stdout?.on("data", appendLog);
    child.stderr?.on("data", appendLog);

    child.on("error", (error) => {
      appendLog(error?.message || "Could not start Python.");
      markFailed(`Could not start the data service: ${error?.message || "unknown error"}`);
    });

    child.on("exit", (code, signal) => {
      const wasStarting = state.status === "starting";
      child = null;

      if (wasStarting) {
        markFailed(
          `The data service exited during startup (${signal || `code ${code}`}). ${state.log.slice(-2).join(" ") || ""}`.trim()
        );
      } else if (state.status === "online") {
        state.status = "idle";
        state.message = "The data service stopped. It will restart on the next request.";
      }
    });
  } catch (error) {
    markFailed(`Could not start the data service: ${error.message}`);
    return;
  }

  // Run the poll in the background; ensureDataAnalyzer() decides how long the
  // caller waits before returning a "starting" snapshot.
  starting = pollUntilHealthy().finally(() => {
    starting = null;
  });
};

/**
 * Make sure the local FastAPI data service is up.
 *
 * Called at server start and from the status endpoint. It is single-flight,
 * so many browser tabs cannot launch a swarm of Python processes.
 */
export const ensureDataAnalyzer = async ({ force = false, waitMs = 4_000 } = {}) => {
  if (!AUTO_START) {
    state.status = "disabled";
    state.message = "Automatic data-service startup is disabled. Start uvicorn manually inside data-analyzer/.";
    return snapshot();
  }

  // A cheap health check is enough most of the time.
  if (await isHealthy(900)) {
    if (state.status !== "online") markOnline();
    return snapshot();
  }

  if (starting) {
    if (waitMs > 0) await Promise.race([starting, sleep(waitMs)]);
    return snapshot();
  }

  // After a failure, retry automatically once the cooldown has elapsed. This
  // lets the workspace recover on its own after, for example, a virtualenv or
  // the Python packages are installed while the server keeps running.
  if (state.status === "failed" && !force && Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) {
    return snapshot();
  }

  if (Date.now() - lastHealthAt < 1_500 && state.status === "online") {
    return snapshot();
  }

  startProcess();

  if (starting && waitMs > 0) {
    await Promise.race([starting, sleep(waitMs)]);
  }

  return snapshot();
};

export const getDataAnalyzerProcessState = () => snapshot();

export const stopDataAnalyzerProcess = () => {
  if (!child || child.killed) return;

  try {
    child.kill();
  } catch {
    /* already gone */
  }

  child = null;
  state.status = "idle";
  state.pid = null;
};

// Do not leave an orphaned Python process behind on a normal Node exit.
process.once("exit", stopDataAnalyzerProcess);

// Kill the child on Ctrl+C / service shutdown, then re-raise the signal so the
// parent still exits with the conventional status instead of swallowing it.
const stopOnSignal = (signal) => {
  stopDataAnalyzerProcess();
  process.kill(process.pid, signal);
};

process.once("SIGINT", () => stopOnSignal("SIGINT"));
process.once("SIGTERM", () => stopOnSignal("SIGTERM"));
