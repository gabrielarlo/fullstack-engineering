// Global plugin: hard-gates code writes until plan-challenger has run this session.
// Bypass: set coding-agent_SKIP_PLAN_CHALLENGER=1
export default {
  id: "plan-challenger-gate",

  async setup(ctx) {},

  async server({ client } = {}) {
    const challenged = new Set();
    const getSession = (input) => input?.sessionID || input?.sessionId || "default";

    const isPlanFile = (filePath) => {
      if (!filePath) return false;
      return /\.md$/i.test(filePath) && /plans?\//i.test(filePath);
    };

    const isCodeWrite = (tool) => tool === "write" || tool === "edit" || tool === "apply_patch" || tool === "patch";

    return {
      "tool.execute.before": async (input, output) => {
        if (process.env.coding-agent_SKIP_PLAN_CHALLENGER === "1") return;

        const tool = input?.tool;
        const session = getSession(input);

        // Track plan-challenger invocations
        if (tool === "task") {
          const args = output?.args || {};
          const sub = args.subagent_type || args.agent || args.name || args.description;
          const blob = JSON.stringify(args || {}).toLowerCase();
          if (sub === "plan-challenger" || blob.includes("plan-challenger")) {
            challenged.add(session);
          }
          return;
        }

        // Gate code writes
        if (isCodeWrite(tool)) {
          const args = output?.args || {};
          const filePath = args.filePath || args.path || args.file || args.target;
          if (isPlanFile(filePath)) return; // allow plan markdown files
          if (challenged.has(session)) return; // plan-challenger already ran
          throw new Error(
            "Blocked: plan-challenger subagent has not run this session. " +
            "Spawn plan-challenger via the Task tool with the current plan/context first, " +
            "wait for verdict (approve), then retry. " +
            "Bypass (emergency only): set coding-agent_SKIP_PLAN_CHALLENGER=1."
          );
        }
      },
    };
  },
};