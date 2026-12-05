import { Plugin } from "@opencode/plugin";
import { readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const ALLOWED_ROOT = "/Volumes/PANDORA/PROJECTS";
const REPO_ROOT = "/Volumes/PANDORA/PROJECTS/mac-mini-m4";
const ENDPOINT = "http://127.0.0.1:8787/event";
const EFFORT_PATH = path.join(homedir(), ".config", "opencode", "jev-effort-state.json");
const PRIMARY = new Set(["build", "general", "plan"]);
const ROBOT = new Map([["build", "builder"], ["general", "scout"], ["plan", "scout"]]);

function readEffort() {
  try {
    const state = JSON.parse(readFileSync(EFFORT_PATH, "utf8"));
    return state?.sessions && typeof state.sessions === "object" ? state.sessions : {};
  } catch {
    return {};
  }
}

function inRepo(directory) {
  return directory === ALLOWED_ROOT || directory.startsWith(ALLOWED_ROOT + path.sep);
}

function send(payload) {
  try {
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(1500),
    }).catch(() => {});
  } catch { /* app may be down; events are lossy by design */ }
}

export default Plugin.define({
  id: "gamify-live",
  setup(ctx) {
    const directory = ctx.location?.directory || "";
    console.log(`gamify-live setup directory=${directory}`);
    console.log(`gamify-live loaded directory=${directory}`);
    if (!inRepo(directory)) {
      console.log("gamify-live: not in target repo; hooks disabled");
      return;
    }

    const efforts = readEffort();
    const inflight = new Set();
    const counts = { commands: 0, skills: 0, tools: 0 };
    const registrations = [];

    const lastModel = new Map();
    const lastAgent = new Map();
    const lastSent = new Map();
    const robotFor = (agent) => (PRIMARY.has(agent) ? (ROBOT.get(agent) || "scout") : "pixel");
    const base = (sessionID, agent, state, detail) => {
      const effort = efforts[sessionID]?.effort || "low";
      const subagent = !PRIMARY.has(agent);
      send({
        sessionID,
        agent: robotFor(agent),
        modelID: lastModel.get(sessionID) || "",
        effort,
        subagent,
        state,
        detail: detail || "",
        status: {
          working: inflight.size > 0,
          commands: counts.commands,
          skills: counts.skills,
          tools: counts.tools,
          directory,
        },
      });
    };

    const pollSessions = async () => {
      try {
        const page = await ctx.session.list({ directory, limit: 50 });
        const rows = Array.isArray(page) ? page : (page.data || page.items || page.sessions || []);
        const dirs = new Set([directory]);
        try {
          for (const entry of readdirSync(ALLOWED_ROOT, { withFileTypes: true })) {
            if (entry.isDirectory() && !entry.name.startsWith(".")) dirs.add(path.join(ALLOWED_ROOT, entry.name));
          }
        } catch { /* keep current directory only */ }
        for (const dir of dirs) {
          const page = await ctx.session.list({ directory: dir, limit: 20 });
          const rows = Array.isArray(page) ? page : (page.data || page.items || page.sessions || []);
          const valid = rows.filter((row) => row?.id);
          const children = valid.filter((row) => row.parentID).slice(0, 10);
          const roots = valid.filter((row) => !row.parentID)
            .sort((a, b) => (b.time?.updated || 0) - (a.time?.updated || 0))
            .slice(0, 5);
          const seen = new Set();
          const recent = [...children, ...roots].filter((row) => {
            if (seen.has(row.id)) return false;
            seen.add(row.id);
            return true;
          });
          appendFileSync("/tmp/gamify-agents.log", `dir=${dir} rows=${recent.map(r=>(r.agent||"none")+":"+(r.parentID?"child":"root")+":"+r.title).join("|")}\n`);
          for (const row of recent) {
            const last = lastSent.get(row.id) || 0;
            if (Date.now() - last < 30_000) continue;
            lastSent.set(row.id, Date.now());
            const effort = readEffort()[row.id]?.effort || "low";
            const agent = row.parentID ? "subagent" : (row.agent || "general");
            send({
              sessionID: row.id,
              agent: robotFor(agent),
              modelID: lastModel.get(row.id) || "",
              effort,
              subagent: !!row.parentID || !PRIMARY.has(agent),
              state: "session",
              detail: row.title || agent,
              title: row.title || agent,
              status: { working: inflight.size > 0, commands: counts.commands, skills: counts.skills, tools: counts.tools, directory: dir },
            });
          }
        }
      } catch { /* session list unavailable */ }
    };
    const pollTimer = setInterval(pollSessions, 15_000);
    void pollSessions();

    const contextHook = ctx.session.hook("context", (event) => {
      try {
        lastAgent.set(event.sessionID, event.agent);
        if (event.model?.id) lastModel.set(event.sessionID, event.model.id);
        base(event.sessionID, event.agent, "thinking", "thinking");
      } catch { /* never fail the model call */ }
    });
    registrations.push(contextHook);

    const beforeHook = ctx.tool.hook("execute.before", (event) => {
      try {
        lastAgent.set(event.sessionID, event.agent);
        inflight.add(event.id);
        const name = event.tool || "";
        const isSkill = name.includes("skill");
        counts.commands++;
        if (isSkill) counts.skills++;
        else counts.tools++;
        base(event.sessionID, event.agent, isSkill ? "skill" : name.includes("shell") ? "tool" : "tool", name);
      } catch { /* never fail tool execution */ }
    });
    registrations.push(beforeHook);

    const afterHook = ctx.tool.hook("execute.after", (event) => {
      try {
        inflight.delete(event.id);
        base(event.sessionID, event.agent, "done", event.tool || "");
      } catch { /* never fail tool execution */ }
    });
    registrations.push(afterHook);

    const idleController = new AbortController();
    void (async () => {
      for await (const event of ctx.event.subscribe({ types: ["session.idle"], signal: idleController.signal })) {
        try {
          const sessionID = event.data?.sessionID;
          if (!sessionID) continue;
          base(sessionID, lastAgent.get(sessionID) || "general", "idle", "session idle");
        } catch { /* never fail event processing */ }
      }
    })().catch(() => {});

    const permissionHook = ctx.permission.hook("evaluate", (event) => {
      try {
        const state = event.effect === "ask" ? "question" : "idle";
        base(event.sessionID, event.agent || "general", state, event.action || "");
      } catch { /* never fail a permission decision */ }
    });
    registrations.push(permissionHook);

    return () => {
      clearInterval(pollTimer);
      idleController.abort();
      for (const registration of registrations) {
        Promise.resolve(registration).then((r) => r?.dispose?.()).catch(() => {});
      }
    };
  },
});

