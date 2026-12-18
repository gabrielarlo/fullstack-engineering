# Global Laya-First Policy

Enforced globally for every user instruction in every project/session.

**Rule: one triage per instruction.**

On each user instruction, call `tools.laya.decide` once, before acting, with a single binary question: does this instruction need a plan (multi-file change, route choice, public contract, risk surface, ambiguous scope) or is it a fast path (single file, known symbol, no contract or risk surface)? Then act. Do not re-query Laya before every tool call, read, grep, shell command or MCP call: one triage per instruction, re-judged only after a failed attempt or when the work genuinely branches.

Design and UI direction choices (modal vs page, layout, interaction) are decisions too and get the same single triage.

**Reconciliation (Jev fallback by default):**

- Laya is primary, Jev is fallback for every judgement.
- When Laya answers with confidence >= 0.60 and has the required tools available, use Laya's answer. Jev is not needed.
- If Laya fails (error, timeout, invalid output), is unavailable, lacks the required tools, or answers below 0.60, ask Jev the same question (`jev_decide` / `jev_classify` / `jev_verify`) and take the higher-confidence answer.
- If both are below 0.60, use the safe default: read-only work takes the fast path; anything mutating asks the user before proceeding.

**Deterministic risk pre-check (no model):** before acting, if the instruction touches any of these surfaces, route to the operator risk gate (show the exact change, get explicit approval) regardless of the triage answer:

- credentials, secrets, tokens, keychains
- SSH, firewall, DNS, VPN, proxy, port bindings
- package install/remove, service restarts, launch agents
- deleting or moving files outside the project, `sudo`, disk or boot changes

**No exceptions:** the fast path does not skip the single triage call, and read-only work does not skip it either.

**Status tag:** one-line `[LAYA]`/`[JEV]` (score) after the triage judgement.

## Verified `decide` call shapes (do not guess, copy these)

```js
// choice: criteria is an option->description map, one key per choice; never a bare string
questions: { q: { type: "choice", question: "does this need a plan?", choices: ["plan", "fast"], criteria: { plan: "multi-file, route choice, contract or risk surface", fast: "single file, known symbol" } } }
// score: criteria is an ordered list, low to high
questions: { q: { type: "score", instructions: "rate confidence", criteria: ["low", "medium", "high"] } }
// noul: criteria may be {}
questions: { q: { type: "noul", instructions: "is this true", criteria: {} } }
```

Gotchas (each caused a real `Failed` in 2026-12-07 session): `questions` must be a **map** keyed by id, never an array; every question needs `type` **and** `criteria`; for a `choice`, `criteria` must be an option->description map, because `{type:"text",text:...}` makes the model emit `text` as the choice (a malformed answer, seen as `(low, malformed)` and forced onto Jev); never pass `questions` and `preset` together; in `execute`, `search` takes a **single** argument.
