// Global plugin: nudges the agent to run prompt-reviewer before declaring done.
// Laya-triaged: on session.idle, if work was done but prompt-reviewer never ran,
// ask local Laya whether a full review spawn is warranted; if not, nudge a
// one-line summary note instead (no spawn). Laya unavailable -> fail open to
// the spawn nudge (preserves the review guarantee).
// Bypass: set coding-agent_SKIP_PROMPT_REVIEWER=1
const { Plugin } = await import("@coding-agent/plugin").catch(() => ({ Plugin: { define: (x) => x } }));
import { spawn } from "node:child_process";

const SKIP = () => process.env.coding-agent_SKIP_PROMPT_REVIEWER === "1";
const WORK_TOOLS = new Set(["write", "edit", "apply_patch", "patch", "shell", "task", "execute"]);

// Shared per-process state (closure over module scope)
const reviewed = new Set();
const worked = new Set();
const workLog = new Map(); // sessionID -> [ "edit path", "shell cmd", ... ] (capped)
const lastNudge = new Map();
const getSession = (input) => input?.sessionID || input?.sessionId || "default";

function logWork(session, tool, args) {
  const target = args?.filePath || args?.path || args?.file || args?.command || args?.description || "";
  const entry = target ? `${tool} ${String(target).slice(0, 120)}` : tool;
  const list = workLog.get(session) || [];
  list.push(entry);
  while (list.length > 20) list.shift();
  workLog.set(session, list);
}

// Laya triage over local ollaya MCP stdio. Spawn per call; timeout kills it.
// Returns the raw answer ({choice, confidence}) or null when unavailable.
function askLayaReview(workSummary) {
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
            const raw = msg.result.content && msg.result.content[0] && msg.result.content[0].text;
            const data = raw ? JSON.parse(raw) : msg.result.structuredContent;
            const answer = data && data.answers && data.answers.review;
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
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "prompt-reviewer-gate", version: "1" } } }) + "\n");
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized", params: {} }) + "\n");
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "decide", arguments: { model: "von:latest",
      state: workSummary.slice(0, 2000),
      questions: { review: { type: "choice",
        instructions: "The main agent did work but never spawned the read-only prompt-reviewer. Decide if a full review spawn is warranted or a one-line summary note suffices.",
        criteria: {
          spawn: "Code was written/edited, shell ran commands with effects, tasks spawned subagents, or user-facing behavior changed. A check is worthwhile.",
          note: "Trivial, read-only, or single-line work: diagnostics, reads, greps, status checks with no side effects. A summary line suffices, no spawn."
        } } } } } }) + "\n");
  });
}

// Triage verdict: only "note" on a clear Laya note answer; everything else
// (spawn, low confidence, unavailable) fails open to a full review spawn.
function reviewAction(answer) {
  if (answer && answer.choice === "note" && typeof answer.confidence === "number" && answer.confidence >= 0.30) return "note";
  return "spawn";
}

// Deterministic pre-check: writes and subagent spawns always warrant review,
// no model call needed. Shell-only sessions go to Laya triage (a shell line
// may be a harmless status check or a real mutation).
const SPAWN_TOOLS = new Set(["write", "edit", "apply_patch", "patch", "task"]);
function needsModelTriage(workEntries) {
  for (const e of workEntries || []) {
    const tool = String(e).split(" ")[0];
    if (SPAWN_TOOLS.has(tool)) return false;
  }
  return true;
}

export { askLayaReview, reviewAction, needsModelTriage };

export default Plugin.define({
  id: "prompt-reviewer-gate",
  async setup(ctx) {
    if (SKIP()) return () => {};
    const controller = new AbortController();
    (async () => {
      try {
        for await (const ev of ctx.event.subscribe({ types: ["session.idle"], signal: controller.signal })) {
          if (SKIP()) continue;
          const sessionID = ev?.sessionID || ev?.properties?.sessionID || "default";
          if (!worked.has(sessionID)) continue;
          if (reviewed.has(sessionID)) continue;
          const now = Date.now();
          if (now - (lastNudge.get(sessionID) || 0) < 120000) continue;
          lastNudge.set(sessionID, now);
          const entries = workLog.get(sessionID) || [];
          const summary = entries.join("; ") || "unspecified work";
          let action = "spawn";
          try {
            // Writes/subagent work always warrants review; Laya triages the rest.
            action = needsModelTriage(entries) ? reviewAction(await askLayaReview(summary)) : "spawn";
          } catch {
            action = "spawn";
          }
          const text =
            action === "note"
              ? `No full prompt-reviewer spawn needed for this session (${summary}). Add one line to your summary: what was asked, what you did, and mark UNVERIFIED anything no tool call proved.`
              : "Before declaring done, spawn the prompt-reviewer subagent (read-only) with the original user prompt and a one-line summary of what you did. Wait for its verdict; address any gaps before finishing.";
          try {
            await ctx.session.prompt({
              sessionID,
              text,
              delivery: "followup",
            });
          } catch {
            // best-effort
          }
        }
      } catch {
        // subscription ended
      }
    })();
    return () => controller.abort();
  },
  async server({ client } = {}) {
    return {
      "tool.execute.before": async (input, output) => {
        if (SKIP()) return;
        const tool = input?.tool;
        const session = getSession(input);
        if (tool === "task") {
          const args = output?.args || {};
          const fields = [args.subagent_type, args.agent, args.name, args.description, args.prompt];
          const normalized = fields
            .filter(Boolean)
            .map((v) => String(v).toLowerCase().replace(/[-_\s]/g, ""))
            .join(" ");
          const blob = (normalized + " " + JSON.stringify(args || {}).toLowerCase()).replace(/[-_\s]/g, "");
          const variants = ["promptreviewer", "promptreview"];
          if (variants.some((v) => blob.includes(v)) || fields.some((f) => /prompt.?review/i.test(String(f || "")))) {
            reviewed.add(session);
          }
        }
        if (WORK_TOOLS.has(tool)) {
          worked.add(session);
          try {
            logWork(session, tool, output?.args || {});
          } catch {}
        }
      },
    };
  },
});