// Hardened ingest helpers. Default-deny network hosts and filesystem roots.

import fs from "node:fs";
import path from "node:path";
import dns from "node:dns/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { sanitizeExternal } from "./ai.js";

const execFileAsync = promisify(execFile);
const MAX_BODY = 1024 * 1024;
const MAX_FILE = 20 * 1024 * 1024;
const TIMEOUT = 8000;
const CONFIG = path.join(process.env.HOME || "", ".config/coding-agent/obsidian-memory.json");

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  } catch {
    return {};
  }
}

const SETTINGS = readConfig();
const PDF = process.env.OBSIDIAN_PDF || SETTINGS.pdf || "pdftotext";

function allowedHosts() {
  const hosts = new Set(
    (process.env.OBSIDIAN_CLIP_HOSTS || "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );
  for (const host of SETTINGS.clipHosts || []) hosts.add(String(host).trim().toLowerCase());
  return hosts;
}

const ROOTS_DEFAULT = ["<storage>/Obsidian", path.join(process.env.HOME || "", "Downloads"), path.join(process.env.HOME || "", "Documents")];
const configuredRoots = process.env.OBSIDIAN_INGEST_ROOTS
  ? process.env.OBSIDIAN_INGEST_ROOTS.split(",").map((r) => r.trim()).filter(Boolean)
  : Array.isArray(SETTINGS.ingestRoots) ? SETTINGS.ingestRoots.map(String) : null;
const ROOTS = configuredRoots && configuredRoots.length ? configuredRoots : ROOTS_DEFAULT;

function privateIP(ip) {
  const a = String(ip).toLowerCase();
  if (a === "::1" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe80:")) return true;
  const v4 = a.replace(/^::ffff:/, "").split(".").map(Number);
  if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n))) return false;
  const [x, y] = v4;
  return (
    x === 0 ||
    x === 10 ||
    x === 127 ||
    x === 169 && y === 254 ||
    x === 172 && y >= 16 && y <= 31 ||
    x === 192 && y === 168 ||
    x === 100 && y >= 64 && y <= 127 ||
    x === 224
  );
}

async function assertHost(rawUrl) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("only https URLs are allowed");
  const host = url.hostname.toLowerCase();
  if (!allowedHosts().has(host)) throw new Error("host not allowed — add it to clipHosts in ~/.config/coding-agent/obsidian-memory.json");
  const addresses = await dns.lookup(host, { all: true });
  if (!addresses.length || addresses.some((a) => privateIP(a.address))) {
    throw new Error("private or blocked address");
  }
  return url;
}

function htmlToText(html) {
  return sanitizeExternal(
    String(html)
      .replace(/<(script|style|noscript|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_BODY),
  );
}

export async function clip(rawUrl) {
  let url = String(rawUrl || "");
  const seen = new Set();
  for (let hop = 0; hop <= 3; hop += 1) {
    await assertHost(url);
    if (seen.has(url)) throw new Error("redirect loop");
    seen.add(url);
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { "user-agent": "obsidian-memory-ingest/1.0" },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const next = response.headers.get("location");
      if (!next) throw new Error("redirect without location");
      url = new URL(next, url).toString();
      continue;
    }
    if (!response.ok) throw new Error(`fetch ${response.status}`);
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_BODY) throw new Error("response too large");
    const text = await response.text();
    if (text.length > MAX_BODY) throw new Error("response too large");
    return { title: new URL(url).hostname, body: htmlToText(text) };
  }
  throw new Error("too many redirects");
}

function safeFile(input) {
  const file = path.resolve(String(input || ""));
  if (!ROOTS.some((root) => {
    const r = path.resolve(root);
    return file === r || file.startsWith(r + path.sep);
  })) {
    throw new Error("path outside allowed roots");
  }
  const st = fs.lstatSync(file);
  if (!st.isFile()) throw new Error("not a regular file");
  if (st.size > MAX_FILE) throw new Error("file too large");
  return file;
}

export async function pdf(input) {
  const file = safeFile(input);
  const { stdout } = await execFileAsync(PDF, ["-l", "40", "-", file], {
    timeout: TIMEOUT,
    maxBuffer: MAX_FILE,
  });
  return { title: path.basename(file, path.extname(file)), body: sanitizeExternal(stdout.slice(0, MAX_BODY)) };
}

export async function email(input) {
  let raw;
  if (input?.text !== undefined) {
    raw = String(input.text);
  } else {
    const file = safeFile(input?.path);
    raw = fs.readFileSync(file, "utf8");
  }
  if (raw.length > MAX_BODY) throw new Error("email too large");
  const header = (name) => {
    const m = new RegExp(`^${name}:\\s*(.+)$`, "im").exec(raw);
    return m ? m[1].trim() : "";
  };
  const separator = /\r?\n\r?\n/.exec(raw);
  const body = separator ? raw.slice(separator.index + separator[0].length) : raw;
  return {
    title: header("subject") || "email",
    body: sanitizeExternal(`From: ${header("from")}\nSubject: ${header("subject") || "email"}\n\n${body}`),
  };
}
