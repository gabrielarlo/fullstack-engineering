// MCP stdio adapter for the shared memory store.
// Kept functional but no longer registered — the coding-agent plugin owns scoped tools.

import * as store from "./store.js";

const SERVER_INFO = { name: "obsidian-memory", version: "2026.11.17" };
const PROTOCOL_VERSION = "2024-11-05";
const encoder = new TextEncoder();

const scopeField = {
  type: "string",
  description: "Optional scope override. Normally bound automatically by the coding-agent plugin.",
};

const TOOLS = [
  {
    name: "memory_remember",
    description: "Append a dated entry to a topic memory note.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string" },
        text: { type: "string" },
        summary: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        project: scopeField,
        agent: scopeField,
      },
      required: ["topic", "text"],
    },
  },
  {
    name: "memory_recall",
    description: "Literal, case-insensitive search in the scoped memory folder.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
        project: scopeField,
        agent: scopeField,
      },
      required: ["query"],
    },
  },
  {
    name: "memory_list",
    description: "List notes in the scoped memory folder.",
    inputSchema: {
      type: "object",
      properties: { project: scopeField, agent: scopeField },
    },
  },
  {
    name: "memory_get",
    description: "Read one memory note.",
    inputSchema: {
      type: "object",
      properties: { note: { type: "string" }, project: scopeField, agent: scopeField },
      required: ["note"],
    },
  },
  {
    name: "memory_forget",
    description: "Delete one memory note. confirm must exactly equal the note slug.",
    inputSchema: {
      type: "object",
      properties: { note: { type: "string" }, confirm: { type: "string" }, project: scopeField, agent: scopeField },
      required: ["note", "confirm"],
    },
  },
];

const HANDLERS = {
  memory_remember: (a, s) => store.remember(s, a),
  memory_recall: (a, s) => store.recall(s, a),
  memory_list: (a, s) => store.list(s),
  memory_get: (a, s) => store.get(s, a),
  memory_forget: (a, s) => store.forget(s, a),
};

function write(obj) {
  process.stdout.write(encoder.encode(JSON.stringify(obj) + "\n"));
}

async function handleLine(line) {
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const id = req.id ?? null;
  let resp;
  try {
    switch (req.method) {
      case "initialize":
        resp = {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            serverInfo: SERVER_INFO,
            capabilities: { tools: {} },
          },
        };
        break;
      case "notifications/initialized":
        return;
      case "tools/list":
        resp = { jsonrpc: "2.0", id, result: { tools: TOOLS } };
        break;
      case "tools/call": {
        const p = req.params || {};
        const handler = HANDLERS[p.name];
        if (!handler) {
          resp = { jsonrpc: "2.0", id, error: { code: -32602, message: `unknown tool: ${p.name}` } };
          break;
        }
        const args = p.arguments || {};
        const scope = { project: args.project || "shared", agent: args.agent || "shared" };
        try {
          const text = await handler(args, scope);
          resp = { jsonrpc: "2.0", id, result: { content: [{ type: "text", text }] } };
        } catch (e) {
          resp = {
            jsonrpc: "2.0",
            id,
            result: { content: [{ type: "text", text: e.message || String(e) }], isError: true },
          };
        }
        break;
      }
      case "ping":
        resp = { jsonrpc: "2.0", id, result: {} };
        break;
      default:
        resp = { jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${req.method}` } };
    }
  } catch (e) {
    resp = { jsonrpc: "2.0", id, error: { code: -32603, message: e.message || String(e) } };
  }
  write(resp);
}

let buffer = "";
let chain = Promise.resolve();

async function main() {
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      chain = chain.then(() => handleLine(line)).catch((e) => {
        process.stderr.write(`obsidian-memory: handler error: ${e.message}\n`);
      });
    }
  });
  process.stdin.on("end", async () => {
    await chain;
    process.exit(0);
  });
}

main().catch((e) => {
  process.stderr.write(`obsidian-memory: fatal: ${e.message}\n`);
  process.exit(1);
});
