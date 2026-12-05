// Local decision model (Ollaya). Advisory only — never a hard gate or security boundary.

const OLLAYA = process.env.OLLAYA_HOST || "http://127.0.0.1:11437";
const MODEL = "laya:en";

export async function noul(state, instructions, ms = 3000) {
  try {
    const response = await fetch(`${OLLAYA}/api/decide`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        state: String(state ?? "").slice(0, 8000),
        questions: { q: { type: "noul", instructions } },
      }),
      signal: AbortSignal.timeout(ms),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const value = data?.answers?.q?.noul;
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}
