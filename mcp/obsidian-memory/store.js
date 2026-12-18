// Shared memory store. All paths are scoped to <vault>/<project>/<agent>/.
// Used by the MCP adapter and by the coding-agent plugin's bound-scope tools.

import fs from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const CONFIG_PATH = path.join(process.env.HOME || "", ".config/coding-agent/obsidian-memory.json");

function config() {
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  } catch {
    return {};
  }
}

const settings = config();
const RG = process.env.OBSIDIAN_RG || settings.rg || "rg";
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
const RESERVED = new Set(["readme", "index"]);

export const VAULT = process.env.OBSIDIAN_VAULT || settings.vault || "<storage>/Obsidian/Memory";

export function slug(value) {
  return (
    String(value ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "shared"
  );
}

function checked(value, label) {
  const s = slug(value);
  if (!SLUG_RE.test(s)) throw new Error(`invalid ${label}: use lowercase letters, digits and hyphens`);
  if (RESERVED.has(s)) throw new Error(`reserved ${label}: ${s}`);
  return s;
}

export function scopeDirIn(vault, { project = "shared", agent = "shared" } = {}) {
  const p = checked(project, "project");
  const a = checked(agent, "agent");
  const root = path.resolve(vault);
  const projectDir = path.resolve(root, p);
  const dir = path.resolve(projectDir, a);
  if (path.dirname(projectDir) !== root || path.dirname(dir) !== projectDir) {
    throw new Error("scope escapes vault");
  }
  return dir;
}

export function scopeDir(scope) {
  return scopeDirIn(VAULT, scope);
}

function notePath(scope, note) {
  const s = checked(note, "note slug");
  const dir = scopeDir(scope);
  const file = path.resolve(dir, `${s}.md`);
  if (path.dirname(file) !== dir) throw new Error("note path escapes scope");
  return file;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function inline(value) {
  return String(value ?? "").replace(/\s+/g, " ").replace(/---/g, "—").trim();
}

export function parseNote(content) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(content);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i <= 0) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      value = value.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    }
    fm[key] = value;
  }
  if (fm.type !== "memory") return null;
  return { fm, body: content.slice(m[0].length) };
}

function serializeNote(fm, body) {
  const tags = Array.isArray(fm.tags) ? fm.tags : [];
  return [
    "---",
    "type: memory",
    `topic: ${inline(fm.topic)}`,
    `summary: ${inline(fm.summary)}`,
    `tags: [${tags.map(inline).join(", ")}]`,
    `updated: ${inline(fm.updated) || today()}`,
    "---",
    "",
    body.trim(),
    "",
  ].join("\n");
}

async function vaultFor(write = false) {
  let st;
  try {
    st = await fs.stat(VAULT);
  } catch (e) {
    throw new Error(`vault unavailable at ${VAULT}: ${e.message}`);
  }
  if (!st.isDirectory()) throw new Error(`vault path is not a directory: ${VAULT}`);
  if (write) {
    try {
      await fs.access(VAULT, fs.constants.W_OK);
    } catch (e) {
      throw new Error(`vault not writable at ${VAULT}: ${e.message}`);
    }
  }
}

async function readNote(scope, note) {
  const file = notePath(scope, note);
  let content;
  try {
    content = await fs.readFile(file, "utf8");
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
  const parsed = parseNote(content);
  if (!parsed) throw new Error(`${note}.md is not a memory note`);
  return parsed;
}

async function atomicWrite(file, content) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    const handle = await fs.open(tmp, "wx", 0o600);
    try {
      await handle.writeFile(content, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await fs.rename(tmp, file);
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

export async function remember(scope, args) {
  await vaultFor(true);
  const topic = inline(args.topic);
  const text = inline(args.text);
  if (!topic || !text) throw new Error("topic and text are required");
  const note = slug(topic);
  const dir = scopeDir(scope);
  await fs.mkdir(dir, { recursive: true });
  const existing = await readNote(scope, note);
  const fm = existing ? { ...existing.fm } : { type: "memory", topic, tags: [] };
  fm.topic = topic;
  if (args.summary !== undefined) fm.summary = inline(args.summary);
  else if (!existing) fm.summary = text.slice(0, 120);
  if (args.tags !== undefined) {
    if (!Array.isArray(args.tags) || !args.tags.every((t) => typeof t === "string")) {
      throw new Error("tags must be an array of strings");
    }
    fm.tags = args.tags.map(inline).filter(Boolean);
  }
  fm.updated = today();
  let body = existing ? existing.body : "";
  if (!body.includes("## Entries")) body = `${body.trim()}\n\n## Entries`.trim();
  body = `${body.trimEnd()}\n\n- ${today()}: ${text}\n`;
  await atomicWrite(path.join(dir, `${note}.md`), serializeNote(fm, body));
  return `Saved memory to ${scope.project || "shared"}/${scope.agent || "shared"}/${note}.md`;
}

export async function recall(scope, args) {
  await vaultFor(false);
  const query = String(args.query ?? "");
  if (!query.trim()) throw new Error("query is required");
  const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
  const dir = scopeDir(scope);
  try {
    await fs.access(dir);
  } catch {
    return "No memories matched that query.";
  }
  let stdout;
  try {
    ({ stdout } = await execFileAsync(
      RG,
      ["--fixed-strings", "--json", "-i", "-n", "--", query, dir],
      { maxBuffer: 4 * 1024 * 1024 },
    ));
  } catch (e) {
    if (e.code === 1) return "No memories matched that query.";
    throw e;
  }
  const byFile = new Map();
  for (const line of stdout.split("\n")) {
    if (!line.trim()) continue;
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event.type !== "match") continue;
    const data = event.data || {};
    const file = data.path?.text;
    if (!file) continue;
    if (path.dirname(file) !== dir || path.extname(file) !== ".md") continue;
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push({ line: data.line_number, text: (data.lines?.text || "").trimEnd() });
  }
  const results = [];
  for (const [file, matches] of byFile) {
    let valid = false;
    try {
      valid = !!parseNote(await fs.readFile(file, "utf8"));
    } catch {
      valid = false;
    }
    if (!valid) continue;
    const note = path.basename(file, ".md");
    for (const m of matches) {
      results.push(`${note}.md:${m.line}: ${m.text}`);
      if (results.length >= limit) break;
    }
    if (results.length >= limit) break;
  }
  return results.length ? results.join("\n") : "No memories matched that query.";
}

export async function list(scope) {
  await vaultFor(false);
  const dir = scopeDir(scope);
  let files;
  try {
    files = await fs.readdir(dir);
  } catch (e) {
    if (e.code === "ENOENT") return "No memories stored yet.";
    throw e;
  }
  const rows = [];
  for (const file of files) {
    if (!file.endsWith(".md") || file === "README.md") continue;
    let parsed;
    try {
      parsed = parseNote(await fs.readFile(path.join(dir, file), "utf8"));
    } catch {
      continue;
    }
    if (!parsed) continue;
    rows.push({ note: file.slice(0, -3), ...parsed.fm });
  }
  rows.sort((a, b) => String(b.updated || "").localeCompare(String(a.updated || "")));
  if (!rows.length) return "No memories stored yet.";
  return rows
    .map((r) => `- ${r.note}.md — ${r.summary || ""} [${(Array.isArray(r.tags) ? r.tags : []).join(", ")}] (${r.updated || ""})`)
    .join("\n");
}

export async function get(scope, args) {
  await vaultFor(false);
  const note = String(args.note ?? "");
  const parsed = await readNote(scope, note);
  if (!parsed) throw new Error(`note not found: ${slug(note)}.md`);
  return serializeNote(parsed.fm, parsed.body).trimEnd();
}

export async function forget(scope, args) {
  await vaultFor(true);
  const note = String(args.note ?? "");
  const file = notePath(scope, note);
  if (String(args.confirm ?? "") !== slug(note)) throw new Error("confirm must exactly match the note slug");
  const parsed = await readNote(scope, note);
  if (!parsed) throw new Error(`note not found: ${slug(note)}.md`);
  await fs.unlink(file);
  const index = await readIndex(scope);
  if (index[note]) {
    delete index[note];
    await writeIndex(scope, index);
  }
  return `Deleted ${slug(note)}.md`;
}

export function hash(text) {
  return createHash("sha256").update(String(text)).digest("hex").slice(0, 16);
}

export async function allNotes(scope) {
  const dir = scopeDir(scope);
  let files;
  try {
    files = await fs.readdir(dir);
  } catch {
    return [];
  }
  const notes = [];
  for (const file of files) {
    if (!file.endsWith(".md") || file === "README.md" || file.startsWith(".memory")) continue;
    try {
      const parsed = parseNote(await fs.readFile(path.join(dir, file), "utf8"));
      if (parsed) notes.push({ note: file.slice(0, -3), ...parsed });
    } catch {
      // unreadable or malformed notes are skipped
    }
  }
  return notes;
}

export async function writeNote(scope, { slug: noteSlug, topic, summary, tags = [], body }) {
  await vaultFor(true);
  const name = checked(noteSlug, "note slug");
  const dir = scopeDir(scope);
  await fs.mkdir(dir, { recursive: true });
  const note = {
    type: "memory",
    topic: inline(topic || name),
    summary: inline(summary || body).slice(0, 160),
    tags: Array.isArray(tags) ? tags.map(inline).filter(Boolean) : [],
    updated: today(),
  };
  await atomicWrite(path.join(dir, `${name}.md`), serializeNote(note, String(body || "")));
  const index = await readIndex(scope);
  delete index[name];
  await writeIndex(scope, index);
  return `Saved ${scope.project || "shared"}/${scope.agent || "shared"}/${name}.md`;
}

export async function backlinks(scope) {
  const notes = await allNotes(scope);
  const byNote = new Map();
  for (const n of notes) {
    for (const match of String(n.body).matchAll(/\[\[([a-z0-9-]+)\]\]/gi)) {
      const target = slug(match[1]);
      if (!byNote.has(target)) byNote.set(target, []);
      byNote.get(target).push(n.note);
    }
  }
  return byNote;
}

export async function stale(scope, days = 30) {
  const cutoff = Date.now() - days * 86400000;
  return (await allNotes(scope))
    .filter((n) => {
      const t = Date.parse(String(n.fm.updated || ""));
      return Number.isFinite(t) && t < cutoff;
    })
    .map((n) => ({ note: n.note, summary: n.fm.summary || "", updated: n.fm.updated }));
}

async function indexFile(scope) {
  return path.join(scopeDir(scope), ".memory-index.json");
}

export async function readIndex(scope) {
  try {
    return JSON.parse(await fs.readFile(await indexFile(scope), "utf8"));
  } catch {
    return {};
  }
}

export async function writeIndex(scope, data) {
  await fs.mkdir(scopeDir(scope), { recursive: true });
  await atomicWrite(await indexFile(scope), JSON.stringify(data));
}
