// Builds the scoped, ranked memory block injected into model requests.
// Pure logic kept separate from the plugin entrypoint so it can be asserted.

import {
  VAULT,
  slug,
  allNotes,
  backlinks,
  stale,
  readIndex,
  writeIndex,
  hash,
} from "../../mcp/obsidian-memory/store.js";
import { embed, cosine, EMBED_MODEL } from "./ai.js";

const MAX_NOTES = 8;
const STOP = new Set(
  "the a an and or but if then than that this these those is are was were be been being it its to of in on at for from with by as into about over after before between out up down when where who whom which what how why all any both each few more most other some such no nor not only own same so too very can will just should now do does did done have has had having i you he she we they them us our your their my me him her".split(
    " ",
  ),
);

function collect(value, out) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collect(v, out));
  else if (value && typeof value === "object") {
    for (const [key, val] of Object.entries(value)) {
      if (key === "id" || key === "sessionID" || key === "messageID") continue;
      collect(val, out);
    }
  }
  return out;
}

function tokens(text) {
  const words = String(text)
    .toLowerCase()
    .match(/[a-z][a-z0-9_-]{2,}/g);
  return new Set((words || []).filter((w) => !STOP.has(w)));
}

function field(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export async function buildInjection({ project = "shared", agent = "shared", messages = [] } = {}) {
  const scope = { project, agent };
  const notes = await allNotes(scope);
  if (!notes.length) return null;

  const queryText = collect(messages, []).join(" ");
  const query = tokens(queryText);

  let queryVector = null;
  let index = null;
  let indexChanged = false;
  try {
    queryVector = await embed(queryText, 120);
    index = await readIndex(scope);
  } catch {
    queryVector = null;
    index = null;
  }

  const scored = [];
  for (const note of notes) {
    const fm = note.fm;
    const summary = field(fm.summary) || "(no summary)";
    const tags = Array.isArray(fm.tags) ? fm.tags.join(", ") : field(fm.tags);
    const text = `${note.note} ${summary} ${tags} ${field(fm.topic)}`;
    const lexicalTokens = tokens(text);
    let hits = 0;
    for (const t of query) if (lexicalTokens.has(t)) hits += 1;
    const lexical = query.size ? hits / query.size : 0;

    let semantic = 0;
    if (queryVector && index) {
      const key = `${EMBED_MODEL}:${hash(text)}`;
      let vector = index[note.note]?.vector;
      if (!vector || index[note.note]?.key !== key) {
        try {
          vector = await embed(text, 120);
        } catch {
          vector = null;
        }
        if (vector) {
          index[note.note] = { key, vector };
          indexChanged = true;
        }
      }
      if (vector) semantic = Math.max(0, cosine(queryVector, vector));
    }
    scored.push({ note: note.note, summary, tags, updated: field(fm.updated), lexical, semantic });
  }
  if (indexChanged && index) await writeIndex(scope, index).catch(() => {});

  for (const row of scored) row.score = queryVector ? 0.55 * row.semantic + 0.45 * row.lexical : row.lexical;
  scored.sort((a, b) => b.score - a.score || String(b.updated).localeCompare(String(a.updated)));

  const links = await backlinks(scope).catch(() => new Map());
  const shown = scored.slice(0, MAX_NOTES).map((r) => {
    const linked = links.get(r.note);
    const suffix = linked?.length ? ` — linked from ${linked.slice(0, 3).join(", ")}` : "";
    return `- ${r.note}.md — ${r.summary}${r.tags ? ` [${r.tags}]` : ""}${suffix}`;
  });
  if (scored.length > MAX_NOTES) shown.push(`- and ${scored.length - MAX_NOTES} more (use memory_list)`);

  const old = await stale(scope, 30).catch(() => []);
  const lines = [
    "<obsidian-memory>",
    `Scope: project=${slug(project)} agent=${slug(agent)}. Use memory tools for details.`,
    "Known memories (most relevant first):",
    ...shown,
  ];
  if (old.length) {
    lines.push(`Review suggested for: ${old.slice(0, 3).map((n) => n.note).join(", ")}`);
  }
  lines.push("</obsidian-memory>");
  return lines.join("\n");
}
