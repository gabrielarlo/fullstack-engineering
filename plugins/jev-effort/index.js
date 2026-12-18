const { Plugin } = await import("@coding-agent/plugin").catch(() => ({ Plugin: { define: (x) => x } }));
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

const STATE_PATH = join(homedir(), ".config", "coding-agent", "jev-effort-state.json");

// State is keyed by session so one session's classification never overwrites another's.
function readState() {
  try {
    const s = JSON.parse(readFileSync(STATE_PATH, "utf8"));
    if (s && typeof s === "object" && s.sessions && typeof s.sessions === "object") return s;
    if (s && typeof s === "object" && s.effort) return { sessions: { [s.sessionID || ""]: s } };
  } catch {}
  return { sessions: {} };
}

function writeSessionState(sessionID, entry) {
  const state = readState();
  state.sessions[sessionID] = entry;
  const ids = Object.keys(state.sessions);
  if (ids.length > 100) {
    ids.sort((a, b) => (state.sessions[a].ts || 0) - (state.sessions[b].ts || 0));
    for (const id of ids.slice(0, ids.length - 100)) delete state.sessions[id];
  }
  writeFileSync(STATE_PATH, JSON.stringify({ ...entry, sessions: state.sessions }));
}

const TYPESAFE_URL = "https://api.typesafe.ai/v1/systemone";
const TYPESAFE_MODEL = "jev-latest";
const OPENROUTER_URL = "https://openrouter.ai/api/alpha/decisions";
const OPENROUTER_MODEL = "~typesafe/jev-latest";

function readConfigKey() {
  try {
    const cfg = JSON.parse(readFileSync(join(homedir(), ".config", "coding-agent", "coding-agent.json"), "utf8"));
    const env = cfg && cfg.mcp && cfg.mcp.jev && cfg.mcp.jev.environment;
    if (env && env.TYPESAFE_API_KEY) return { type: "typesafe", key: env.TYPESAFE_API_KEY };
    if (env && env.OPENROUTER_API_KEY) return { type: "openrouter", key: env.OPENROUTER_API_KEY };
  } catch {}
  try {
    const j = JSON.parse(readFileSync(join(homedir(), ".config", "coding-agent", "jev.json"), "utf8"));
    if (j && j.apiKey) return { type: "typesafe", key: j.apiKey };
  } catch {}
  return null;
}

// Fallback for the background service: it is launched by the desktop app and
// does not inherit the shell environment, so read the key the same way the jev
// MCP command does instead of duplicating the secret into git-tracked config.
function readShellKey() {
  try {
    for (const line of readFileSync(join(homedir(), ".zshrc"), "utf8").split("\n")) {
      const m = line.match(/^\s*(?:export\s+)?OPENROUTER_API_KEY=["']?([^"'\s#]+)["']?/);
      if (m && m[1]) return m[1];
    }
  } catch {}
  return null;
}

function resolveProvider(env = process.env) {
  if (env.TYPESAFE_API_KEY) {
    return { url: TYPESAFE_URL, key: env.TYPESAFE_API_KEY, model: TYPESAFE_MODEL };
  }
  if (env.OPENROUTER_API_KEY) {
    return { url: OPENROUTER_URL, key: env.OPENROUTER_API_KEY, model: OPENROUTER_MODEL };
  }
  const cfgKey = readConfigKey();
  if (cfgKey && cfgKey.type === "typesafe") {
    return { url: TYPESAFE_URL, key: cfgKey.key, model: TYPESAFE_MODEL };
  }
  if (cfgKey && cfgKey.type === "openrouter") {
    return { url: OPENROUTER_URL, key: cfgKey.key, model: OPENROUTER_MODEL };
  }
  const shellKey = readShellKey();
  if (shellKey) {
    return { url: OPENROUTER_URL, key: shellKey, model: OPENROUTER_MODEL };
  }
  return null;
}

// Rank order for effort variants reported by ctx.model.list() (e.g. ["minimal","low","medium","high","xhigh","max"]).
// "none" = reasoning off, "thinking" is not an effort level and is ignored.
const EFFORT_RANK = { none: 0, minimal: 1, low: 2, medium: 3, high: 4, xhigh: 5, max: 6 };

// Map Jev's 3-way answer onto the model's native scale: low = lowest tier,
// high = highest tier (so xhigh/max are actually used), medium = nearest to "medium"
// by rank. E.g. ["minimal","low","medium","high","xhigh","max"] → minimal/medium/max.
function pickEffortVariant(supported, jevEffort) {
  if (!Array.isArray(supported)) return null;
  const tiers = supported
    .filter((v) => typeof v === "string" && EFFORT_RANK[v] !== undefined)
    .sort((a, b) => EFFORT_RANK[a] - EFFORT_RANK[b]);
  if (!tiers.length) return null;
  if (jevEffort === "low") return tiers[0];
  // Cost-efficient: cap high at the native high tier when present instead of max/xhigh.
  if (jevEffort === "high") return tiers.includes("high") ? "high" : tiers[tiers.length - 1];
  let best = tiers[0];
  for (const v of tiers) {
    // Cost-efficient: medium prefers the weaker tier on a tie.
    if (Math.abs(EFFORT_RANK[v] - EFFORT_RANK.medium) < Math.abs(EFFORT_RANK[best] - EFFORT_RANK.medium)) best = v;
  }
  return best;
}

function modelVariantIDs(model) {
  if (!model || !Array.isArray(model.variants)) return [];
  return model.variants
    .map((v) => typeof v === "string" ? v : v && typeof v.id === "string" ? v.id : null)
    .filter(Boolean);
}

function eventModelRef(event) {
  const m = (event && event.model) || {};
  const providerID =
    m.providerID ||
    (event.provider && (event.provider.id || event.provider.providerID)) ||
    (typeof event.providerID === "string" ? event.providerID : "") ||
    "";
  const id = m.id || m.modelID || (typeof event.modelID === "string" ? event.modelID : "") || "";
  return { providerID, id };
}

function eventSessionID(event) {
  return event.sessionID || event.sessionId || (event.session && event.session.id) || null;
}

function partText(part) {
  if (!part) return "";
  if (typeof part === "string") return part;
  if (typeof part.text === "string") return part.text;
  if (typeof part.content === "string") return part.content;
  return "";
}

function messageTextFromEvent(event) {
  const msgs = Array.isArray(event && event.messages) ? event.messages : [];
  const users = msgs.filter((m) => {
    const role = m && (m.role || (m.info && m.info.role));
    return role === "user";
  });
  const last = users.length ? users[users.length - 1] : msgs.length ? msgs[msgs.length - 1] : null;
  if (!last) return "";
  if (typeof last === "string") return last;
  if (Array.isArray(last.parts)) return last.parts.map(partText).join("\n");
  if (Array.isArray(last.content)) return last.content.map(partText).join("\n");
  if (typeof last.text === "string") return last.text;
  if (typeof last.content === "string") return last.content;
  try { return JSON.stringify(last).slice(0, 4000); } catch { return ""; }
}

// Run signals for per-request triage: continuation depth + recent tool failures.
// The hook fires on every agent-loop request, but the verdict used to depend
// only on the prompt text (same text = same cached answer = no mid-run change).
// Including run state in the question and cache key lets effort move mid-run.
function runContextFromEvent(event) {
  const msgs = Array.isArray(event && event.messages) ? event.messages : [];
  let steps = 0;
  const errors = [];
  for (const m of msgs) {
    const role = m && (m.role || (m.info && m.info.role));
    if (role === "assistant" || role === "tool") steps++;
    if (role === "tool") {
      let t = "";
      if (Array.isArray(m.parts)) t = m.parts.map(partText).join("\n");
      else if (Array.isArray(m.content)) t = m.content.map(partText).join("\n");
      else if (typeof m.text === "string") t = m.text;
      else if (typeof m.content === "string") t = m.content;
      if (t && /error|fail|exception|not found|cannot|unable|timeout/i.test(t)) {
        errors.push(t.slice(0, 300));
      }
    }
  }
  return { steps, errors: errors.slice(-2) };
}

const cache = new Map();

const EFFORT_QUESTION = {
  effort: {
    type: "choice",
    instructions: "Choose the lowest reasoning effort that can safely complete the request. When in doubt, choose the lower effort (prio cost-efficiency).",
    criteria: {
      low: "Simple lookup, trivial edit, formatting, or a one-step task; no deep reasoning needed. Default when uncertain between two levels.",
      medium: "Normal coding task, bug fix, small refactor, or moderate analysis where low is clearly insufficient.",
      high: "Only when clearly required, not merely helpful: complex architecture, multi-file refactor, deep debugging, security/performance, ambiguous requirements, or a run already many steps deep with failing tool calls."
    }
  }
};

// Laya-first: ask the local decision model over the ollaya MCP stdio surface.
// Spawn per call so no child can leak past the request; timeout kills it.
function askLaya(text) {
  return new Promise((resolve) => {
    let child;
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { child && child.kill(); } catch {}
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), 1500);
    try {
      child = spawn("/usr/local/bin/ollaya", ["mcp"], { stdio: ["pipe", "pipe", "ignore"] });
    } catch {
      finish(null);
      return;
    }
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk.toString();
      let idx;
      while ((idx = out.indexOf("\n")) !== -1) {
        const line = out.slice(0, idx);
        out = out.slice(idx + 1);
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id === 2 && msg.result) {
            const content = msg.result.content;
            const raw = Array.isArray(content) && content[0] && content[0].text;
            const data = raw ? JSON.parse(raw) : msg.result.structuredContent;
            const answer = data && data.answers && data.answers.effort;
            if (answer && typeof answer === "object" && typeof answer.choice === "string" && typeof answer.confidence === "number") {
              finish(answer);
            } else {
              finish(null);
            }
          }
        } catch {
          // ignore non-JSON / unrelated lines
        }
      }
    });
    child.on("error", () => finish(null));
    child.on("exit", () => finish(null));
    child.stdin.on("error", () => {});
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "jev-effort", version: "1" } } }) + "\n");
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized", params: {} }) + "\n");
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "decide", arguments: { model: "von:latest", state: text.slice(0, 4000), questions: EFFORT_QUESTION } } }) + "\n");
  });
}

async function askJev(text, sessionID, scope) {
  const provider = resolveProvider();
  if (!provider) return null;
  const cacheKey = `${sessionID || ""}|${scope || ""}|${text.slice(0, 500)}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const body = { state: text.slice(0, 4000), questions: EFFORT_QUESTION };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  let answer = null;
  try {
    const res = await fetch(provider.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.key}`
      },
      body: JSON.stringify({ ...body, model: provider.model }),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`provider ${res.status}`);
    const data = await res.json();
    answer = data && data.answers && data.answers.effort ? data.answers.effort : null;
  } finally {
    clearTimeout(timer);
  }

  if (cache.size > 200) cache.clear();
  cache.set(cacheKey, answer);
  return answer;
}

// Laya first; fall back to Jev when Laya is unavailable or low confidence.
async function askEffort(text, sessionID, scope) {
  const cacheKey = `${sessionID || ""}|${scope || ""}|${text.slice(0, 500)}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  let answer = await askLaya(text);
  if (answer && typeof answer.confidence === "number") answer = { ...answer, source: "laya" };
  if (!answer || typeof answer.confidence !== "number" || answer.confidence < 0.30) {
    answer = await askJev(text, sessionID, scope);
  }
  if (cache.size > 200) cache.clear();
  cache.set(cacheKey, answer);
  return answer;
}

// Confidence downgrades are calibrated for Jev. Laya's confidences run
// systematically lower, so only apply them to remote answers.
function effortFromAnswer(answer) {
  if (!answer) return null;
  let effort = answer.choice;
  if (effort !== "low" && effort !== "medium" && effort !== "high") return null;
  if (answer.source !== "laya") {
    const confidence = typeof answer.confidence === "number" ? answer.confidence : 0;
    if (confidence < 0.4) effort = "low";
    else if (confidence < 0.6 && effort === "high") effort = "medium";
  }
  return effort;
}

export { askLaya, askJev, askEffort, effortFromAnswer };

export default Plugin.define({
  id: "jev-effort",
  async setup(ctx) {
    // Cache providerID/modelID -> supported effort variants so we never send
    // an effort the model doesn't have (verified, not pattern-guessed).
    const variantsByModel = new Map();
    const refreshedModels = new Set();
    try {
      const models = await ctx.model.list();
      for (const m of models.data || []) {
        const pid = (m && m.providerID) || "";
        const mid = (m && m.id) || "";
        if (pid && mid) variantsByModel.set(`${pid}/${mid}`, modelVariantIDs(m));
      }
    } catch {}
    let lastStateKey = new Map();
    await ctx.session.hook("context", async (event) => {
      try {
        const text = messageTextFromEvent(event);
        if (!text || text.length < 3) return;
        const sessionID = eventSessionID(event) || "";
        // Per-request triage: fold run state into the question so continuations
        // re-evaluate instead of replaying the cached prompt verdict.
        const run = runContextFromEvent(event);
        const scope = run.steps > 0 ? `d${run.steps}` : "";
        const triageText = run.steps > 0
          ? `${text}\n\n[run state: ${run.steps} agent/tool steps so far${run.errors.length ? `; recent tool failures: ${run.errors.join(" | ")}` : ""}]`
          : text;

        const answer = await askEffort(triageText, sessionID, scope);
        const effort = effortFromAnswer(answer);
        if (!effort) return;

        const { providerID, id: modelID } = eventModelRef(event);
        const modelKey = `${providerID}/${modelID}`;
        let supported = (providerID && modelID && variantsByModel.get(modelKey)) || null;
        if (providerID && modelID && (!supported || !supported.length) && !refreshedModels.has(modelKey)) {
          refreshedModels.add(modelKey);
          try {
            const models = await ctx.model.list();
            const model = (models.data || []).find((m) => m && m.providerID === providerID && m.id === modelID);
            supported = modelVariantIDs(model);
            variantsByModel.set(modelKey, supported);
          } catch {}
        }
        // Map Jev's low/medium/high onto the model's real variants (minimal/xhigh/max
        // included). Unknown models keep the verified 3 values; models whose variants
        // are empty or only "thinking" get no override (fail open, no provider rejection).
        const mapped = supported ? pickEffortVariant(supported, effort) : effort;
        const stateKey = `${providerID}/${modelID}|${mapped}`;
        event.options = event.options || {};
        if (mapped && lastStateKey.get(sessionID) !== stateKey) {
          lastStateKey.set(sessionID, stateKey);
          // Persist the selection so native clients show the effort, not just the outgoing request.
          if (sessionID && supported) {
            try {
              await ctx.session.switchModel({ sessionID, model: { providerID, id: modelID, variant: mapped } });
            } catch {}
          }
          // Server plugins cannot toast (V2); ./tui and ./gui-experimental poll this file.
          try {
            writeSessionState(sessionID, { effort: mapped, rawEffort: effort, ts: Date.now(), sessionID, model: `${providerID}/${modelID}` });
          } catch {}
        }
        if (!mapped) return; // model has no effort variants — leave model defaults untouched
        if (/anthropic/i.test(providerID)) {
          event.options.effort = mapped;
        } else {
          event.options.reasoningEffort = mapped;
        }
      } catch (e) {
        // Fail open
      }
    });
  }
});