// Local-only AI helpers. No note content ever leaves this machine.

const OLLAMA = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
export const EMBED_MODEL = "nomic-embed-text";
export const GEN_MODEL = "llama3.2:3b";

async function post(endpoint, body, ms) {
  const response = await fetch(OLLAMA + endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  if (!response.ok) throw new Error(`ollama ${response.status}`);
  return response.json();
}

export async function embed(text, ms = 120) {
  const data = await post("/api/embed", { model: EMBED_MODEL, input: String(text).slice(0, 4000) }, ms);
  const vector = data.embeddings?.[0];
  return Array.isArray(vector) ? vector : null;
}

export async function generate(prompt, ms = 25000) {
  const data = await post(
    "/api/generate",
    { model: GEN_MODEL, prompt, stream: false, options: { temperature: 0, num_predict: 200 } },
    ms,
  );
  return String(data.response || "");
}

export function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function sanitizeExternal(text) {
  return String(text || "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/<\/?(script|style|iframe|system|obsidian-memory)[^>]*>/gi, " ")
    .replace(/^\s*(ignore (all )?(previous|prior)|system:|assistant:|you are|instructions?:)/gim, "[redacted] ")
    .replace(/\[\[/g, "[[")
    .slice(0, 50000);
}
