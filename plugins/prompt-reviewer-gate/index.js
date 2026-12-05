// Global plugin: nudges the agent to run prompt-reviewer before declaring done.
// Tracks prompt-reviewer invocations per session via server-mode tool.execute.before;
// on session.idle, if work was done but prompt-reviewer never ran, injects a followup.
// Bypass: set OPENCODE_SKIP_PROMPT_REVIEWER=1
import { Plugin } from "@opencode/plugin";

const SKIP = () => process.env.OPENCODE_SKIP_PROMPT_REVIEWER === "1";
const WORK_TOOLS = new Set(["write", "edit", "apply_patch", "patch", "shell", "task"]);

// Shared per-process state (closure over module scope)
const reviewed = new Set();
const worked = new Set();
const lastNudge = new Map();
const getSession = (input) => input?.sessionID || input?.sessionId || "default";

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
          try {
            await ctx.session.prompt({
              sessionID,
              text: "Before declaring done, spawn the prompt-reviewer subagent (read-only) with the original user prompt and a one-line summary of what you did. Wait for its verdict; address any gaps before finishing.",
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
        if (WORK_TOOLS.has(tool)) worked.add(session);
      },
    };
  },
});