/**
 * Tool layer for AI Chat 2.0 (Milestone 5).
 *
 * The deployed Gemini model does NOT support native function-call parts
 * (verified live — it returns a JSON text envelope instead), so tools use a
 * server-validated JSON-envelope protocol:
 *   1. the system instruction tells the model the envelope shape,
 *   2. the controller parses the reply; if it is ONLY a JSON envelope,
 *   3. the tool is validated against this whitelist and executed server-side,
 *   4. the result is fed back and the model produces the final answer.
 *
 * Safety rules honoured here:
 *   - NO eval/Function — the calculator is a real expression parser,
 *   - dataset access is restricted to datasets attached to the chat,
 *   - web search requires a configured provider; otherwise the tool returns
 *     an honest "not configured" boundary result (never a fabricated answer).
 */

const DATA_ANALYZER_URL = process.env.DATA_ANALYZER_URL || "http://127.0.0.1:8000";
const WEB_SEARCH_PROVIDER = (process.env.WEB_SEARCH_PROVIDER || "").toLowerCase();
const WEB_SEARCH_API_KEY = process.env.WEB_SEARCH_API_KEY || "";
const MAX_RESULT_CHARS = 6000;

export const isWebSearchEnabled = () =>
  Boolean(WEB_SEARCH_API_KEY && ["tavily", "serper", "brave"].includes(WEB_SEARCH_PROVIDER));

// =========================================================================
// Safe calculator (shunting-yard parser — no code execution)
// =========================================================================

const FUNCTIONS = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, round: Math.round,
  floor: Math.floor, ceil: Math.ceil, exp: Math.exp, sign: Math.sign,
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  log: Math.log10, ln: Math.log,
};
const CONSTANTS = { pi: Math.PI, e: Math.E };
const BIN_PRECEDENCE = { "^": [3, true], "*": [2, false], "/": [2, false], "%": [2, false], "+": [1, false], "-": [1, false] };

const tokenize = (expr) => {
  const tokens = [];
  let i = 0;
  const src = expr.replace(/\s+/g, "");
  while (i < src.length) {
    const c = src[i];
    if (/[\d.]/.test(c)) {
      const m = /^(\d+(\.\d+)?|\.\d+)/.exec(src.slice(i));
      if (!m) throw new Error("Malformed number.");
      tokens.push({ t: "num", v: parseFloat(m[1]) });
      i += m[1].length;
    } else if (/[a-z]/i.test(c)) {
      const m = /^([a-z]+)/i.exec(src.slice(i));
      tokens.push({ t: "name", v: m[1].toLowerCase() });
      i += m[1].length;
    } else if ("+-*/%^".includes(c)) {
      tokens.push({ t: "op", v: c });
      i += 1;
    } else if (c === "(" || c === ")") {
      tokens.push({ t: c });
      i += 1;
    } else {
      throw new Error(`Unsupported character "${c}".`);
    }
  }
  return tokens;
};

const toRPN = (tokens) => {
  const out = [];
  const stack = [];
  let expectOperand = true;
  for (const tok of tokens) {
    if (tok.t === "num") {
      out.push(tok);
      expectOperand = false;
    } else if (tok.t === "name") {
      if (CONSTANTS[tok.v] !== undefined) {
        out.push({ t: "num", v: CONSTANTS[tok.v] });
        expectOperand = false;
      } else if (FUNCTIONS[tok.v]) {
        stack.push({ t: "fn", v: tok.v });
        expectOperand = true;
      } else {
        throw new Error(`Unknown name "${tok.v}".`);
      }
    } else if (tok.t === "(") {
      stack.push(tok);
      expectOperand = true;
    } else if (tok.t === ")") {
      while (stack.length && stack[stack.length - 1].t !== "(") out.push(stack.pop());
      if (!stack.length) throw new Error("Unbalanced parentheses.");
      stack.pop(); // "("
      if (stack.length && stack[stack.length - 1].t === "fn") out.push(stack.pop());
      expectOperand = false;
    } else if (tok.t === "op") {
      let op = tok.v;
      if (expectOperand && (op === "-" || op === "+")) {
        if (op === "+") { continue; } // unary plus is a no-op
        op = "u-";
      }
      const prec = op === "u-" ? [4, true] : BIN_PRECEDENCE[op];
      if (!prec) throw new Error(`Unknown operator "${op}".`);
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (top.t !== "op" && top.t !== "fn") break;
        const topPrec =
          top.t === "fn" ? [5, true] : top.v === "u-" ? [4, true] : BIN_PRECEDENCE[top.v];
        if (topPrec && (topPrec[0] > prec[0] || (topPrec[0] === prec[0] && !prec[1]))) {
          out.push(stack.pop());
        } else break;
      }
      stack.push({ t: "op", v: op });
      expectOperand = true;
    }
  }
  while (stack.length) {
    const top = stack.pop();
    if (top.t === "(") throw new Error("Unbalanced parentheses.");
    out.push(top);
  }
  return out;
};

const evalRPN = (rpn) => {
  const st = [];
  for (const tok of rpn) {
    if (tok.t === "num") {
      st.push(tok.v);
    } else if (tok.t === "fn") {
      if (!st.length) throw new Error("Missing function argument.");
      st.push(FUNCTIONS[tok.v](st.pop()));
    } else if (tok.v === "u-") {
      if (!st.length) throw new Error("Missing operand.");
      st.push(-st.pop());
    } else {
      if (st.length < 2) throw new Error("Missing operand.");
      const b = st.pop();
      const a = st.pop();
      if (tok.v === "+") st.push(a + b);
      else if (tok.v === "-") st.push(a - b);
      else if (tok.v === "*") st.push(a * b);
      else if (tok.v === "/") st.push(a / b);
      else if (tok.v === "%") st.push(a % b);
      else if (tok.v === "^") st.push(a ** b);
      else throw new Error(`Unknown operator "${tok.v}".`);
    }
  }
  if (st.length !== 1) throw new Error("Malformed expression.");
  return st[0];
};

export const safeCalculate = (expression) => {
  if (typeof expression !== "string" || !expression.trim()) {
    return { ok: false, error: "Expression is missing." };
  }
  if (expression.length > 200) {
    return { ok: false, error: "Expression is too long (max 200 chars)." };
  }
  try {
    const value = evalRPN(toRPN(tokenize(expression)));
    if (!Number.isFinite(value)) return { ok: false, error: "Result is not a finite number." };
    return { ok: true, result: String(Number(value.toPrecision(12))) };
  } catch (e) {
    return { ok: false, error: `Could not evaluate expression: ${e.message}` };
  }
};

// =========================================================================
// Data Analyzer probe + dataset tool (real FastAPI integration)
// =========================================================================

// NOTE: deliberately NOT cached. The status endpoint (/tools/status) must
// reflect reality promptly; a stale "available" right after the service
// goes down would be dishonest. The probe is a single cheap 2s-timeout
// GET to /health, invoked only when the tools popover is opened.
export const probeDataAnalyzer = async () => {
  try {
    const r = await fetch(`${DATA_ANALYZER_URL}/health`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
};

// =========================================================================
// Web search (real provider calls — blocked-by-credentials here)
// =========================================================================

const runWebSearch = async (query) => {
  if (!isWebSearchEnabled()) {
    return {
      ok: true,
      result:
        "Web search is NOT configured in this deployment, so no live results are available. " +
        "Tell the user honestly that web search is unavailable and that the administrator can " +
        "enable it by setting WEB_SEARCH_PROVIDER (tavily|serper|brave) and WEB_SEARCH_API_KEY in server/.env.",
    };
  }
  try {
    if (WEB_SEARCH_PROVIDER === "tavily") {
      const r = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: WEB_SEARCH_API_KEY, query, max_results: 5 }),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`Tavily responded ${r.status}.`);
      const d = await r.json();
      return { ok: true, result: (d.results || []).map((x) => ({ title: x.title, url: x.url, content: String(x.content || "").slice(0, 500) })) };
    }
    if (WEB_SEARCH_PROVIDER === "serper") {
      const r = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": WEB_SEARCH_API_KEY },
        body: JSON.stringify({ q: query, num: 5 }),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`Serper responded ${r.status}.`);
      const d = await r.json();
      return { ok: true, result: (d.organic || []).slice(0, 5).map((x) => ({ title: x.title, url: x.link, content: x.snippet })) };
    }
    if (WEB_SEARCH_PROVIDER === "brave") {
      const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=5`, {
        headers: { Accept: "application/json", "X-Subscription-Token": WEB_SEARCH_API_KEY },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw new Error(`Brave responded ${r.status}.`);
      const d = await r.json();
      return { ok: true, result: (d.web?.results || []).map((x) => ({ title: x.title, url: x.url, content: String(x.description || "").slice(0, 500) })) };
    }
    return { ok: false, error: `Unknown provider "${WEB_SEARCH_PROVIDER}".` };
  } catch (e) {
    return { ok: false, error: `Web search failed: ${e.message}` };
  }
};

// =========================================================================
// Whitelisted tool registry
// =========================================================================

export const TOOLS = {
  calculator: {
    note: 'arithmetic only — {"expression": "12 * (3 + 4) ^ 2"}; numbers, + - * / ^ %, parentheses, functions sqrt/abs/round/floor/ceil/log/ln/sin/cos/tan, constants pi/e',
    validate: (args) => typeof args?.expression === "string" && args.expression.length <= 200,
    execute: async ({ expression }) => safeCalculate(expression),
  },
  current_time: {
    note: 'current date and time — {"timezone": "Asia/Kolkata"} (timezone optional, IANA name)',
    validate: (args) => args && (args.timezone === undefined || typeof args.timezone === "string"),
    execute: async ({ timezone }) => {
      try {
        const now = new Date();
        return {
          ok: true,
          result: {
            datetime: now.toLocaleString("en-US", {
              timeZone: timezone || undefined,
              dateStyle: "full",
              timeStyle: "long",
            }),
            timezone: timezone || "UTC" + (timezone ? "" : " (server default)"),
            iso: now.toISOString(),
          },
        };
      } catch {
        return { ok: false, error: `Invalid timezone "${timezone}". Use an IANA name like Asia/Kolkata.` };
      }
    },
  },
  dataset_analysis: {
    note: 'ask a question about a dataset attached to THIS chat — {"dataset_id": "<attached dataset id>", "question": "average score per city?"}',
    validate: (args) =>
      typeof args?.dataset_id === "string" &&
      typeof args?.question === "string" &&
      args.question.length <= 500,
    execute: async ({ dataset_id, question }, ctx) => {
      const allowed = ctx?.datasetIds || [];
      if (!allowed.includes(dataset_id)) {
        return {
          ok: false,
          error: `Dataset "${String(dataset_id).slice(0, 60)}" is not attached to this chat. Available: ${
            allowed.length ? allowed.join(", ") : "none — ask the user to attach an XLSX or CSV file first."
          }`,
        };
      }
      try {
        const r = await fetch(`${DATA_ANALYZER_URL}/api/data/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ datasetId: dataset_id, question }),
          signal: AbortSignal.timeout(30000),
        });
        if (!r.ok) {
          const d = await r.json().catch(() => null);
          return { ok: false, error: d?.detail || `Data Analyzer responded ${r.status}.` };
        }
        const d = await r.json();
        return { ok: true, result: d.result };
      } catch {
        return {
          ok: false,
          error:
            "Data Analyzer service (FastAPI) is not reachable on port 8000 — start it to analyze datasets.",
        };
      }
    },
  },
  web_search: {
    note: 'live web search — {"query": "latest result"}; only returns results when a search provider is configured',
    validate: (args) => typeof args?.query === "string" && args.query.length <= 300,
    execute: async ({ query }) => runWebSearch(query),
  },
};

/** Whitelist check + argument validation + execution, never throws. */
export const executeTool = async (env, ctx) => {
  const tool = TOOLS[env.name];
  if (!tool) {
    return { ok: false, error: `Unknown tool "${env.name}". Available: ${Object.keys(TOOLS).join(", ")}.` };
  }
  if (!tool.validate(env.args)) {
    return { ok: false, error: `Invalid arguments for "${env.name}". See the tool description for the exact shape.` };
  }
  try {
    const out = await tool.execute(env.args, ctx);
    return out;
  } catch (e) {
    return { ok: false, error: e.message || "Tool execution failed." };
  }
};

// =========================================================================
// Envelope parsing + prompt fragments
// =========================================================================

/** Detect a reply that is ONLY a tool-call envelope (raw JSON or fenced). */
export const parseToolEnvelope = (text) => {
  const t = String(text || "").trim();
  if (!t) return null;
  const candidates = [t];
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fence) candidates.push(fence[1]);
  for (const c of candidates) {
    if (!c.startsWith("{")) continue;
    let obj;
    try {
      obj = JSON.parse(c);
    } catch {
      continue;
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) continue;
    const name = obj.tool_call ?? obj.tool ?? obj.name;
    if (typeof name !== "string" || !/^[a-z_]+$/i.test(name)) continue;
    return {
      name: name.toLowerCase(),
      args: obj.args && typeof obj.args === "object" && !Array.isArray(obj.args) ? obj.args : {},
    };
  }
  return null;
};

/** System-instruction fragment describing the envelope protocol. */
export const buildToolInstruction = ({ datasetIds = [] } = {}) => {
  const lines = [
    "Tool usage: you may call a tool by replying with ONLY a single JSON object — no prose, no markdown, no code fences — in exactly this shape:",
    '{"tool_call": "<name>", "args": {...}}',
    "Available tools:",
    `- calculator: ${TOOLS.calculator.note}`,
    `- current_time: ${TOOLS.current_time.note}`,
  ];
  if (datasetIds.length) {
    lines.push(`- dataset_analysis: ${TOOLS.dataset_analysis.note}`);
    lines.push(`  Dataset ids attached to this chat: ${datasetIds.join(", ")}`);
  }
  lines.push(
    isWebSearchEnabled()
      ? `- web_search: ${TOOLS.web_search.note}`
      : "- web_search: NOT configured in this deployment. If the user explicitly asks you to search the web, you may call it once and then tell them honestly that live search is unavailable."
  );
  lines.push(
    "After you receive a TOOL_RESULT(...), answer the user in natural language based on the result. Never show raw JSON envelopes to the user. If a tool fails or is unavailable, explain the limitation honestly."
  );
  return lines.join("\n");
};

/** Message appended to the conversation after a tool executes. */
export const toolResultMessage = (name, result) =>
  `TOOL_RESULT(${name}): ${JSON.stringify(result).slice(0, MAX_RESULT_CHARS)}\n` +
  "Respond to the user in natural language using this result. Do not output raw JSON envelopes.";

// =========================================================================
// Status endpoint data
// =========================================================================

export const getToolsStatus = async () => {
  const dataAnalyzerReachable = await probeDataAnalyzer();
  return {
    success: true,
    tools: [
      { name: "Calculator", available: true, note: "Safe expression evaluator (parsing only — no code execution)." },
      { name: "Current time", available: true, note: "Server date/time in any IANA timezone." },
      {
        name: "Dataset analysis",
        available: dataAnalyzerReachable,
        note: dataAnalyzerReachable
          ? "Answers questions about datasets attached to the chat (XLSX/CSV via the Data Analyzer)."
          : "Data Analyzer (FastAPI, port 8000) is not running — start it to enable dataset questions.",
      },
      {
        name: "Web search",
        available: isWebSearchEnabled(),
        note: isWebSearchEnabled()
          ? `Configured provider: ${WEB_SEARCH_PROVIDER}.`
          : "Not configured. Set WEB_SEARCH_PROVIDER (tavily|serper|brave) and WEB_SEARCH_API_KEY in server/.env to enable.",
      },
    ],
  };
};
