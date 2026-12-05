# Global Laya-First Policy

Enforced globally for every user instruction in every project/session.

**Rule:**

On EVERY user instruction: including read-only diagnostics, tests, shell inspection, MCP calls, and single-file reads: call `tools.laya.decide` FIRST before any other tool, `read`, `shell`, `grep`, `edit`, or MCP call. Design and UI direction choices (modal vs page, layout, interaction) are decisions too and get the same treatment.

**Reconciliation:**

- Laya is primary, Jev is fallback for every judgement.
- Query Laya first for all risk judgements, route decisions, and plan triage.
- When Laya is called with high confidence (>= 0.60) and has the required tools available, Jev is not needed anymore: use Laya directly, skip Jev.
- If Laya is unavailable, lacks required tools, or confidence < 0.60, query Jev for the same judgement, then select the result with the highest confidence.
- If both < 0.60, ask the user before proceeding.

**No exceptions:** The Fast Path does not skip the Laya call. Read-only does not skip the Laya call. Testing an MCP server (including Jev itself) does not skip the Laya call.

**Status tag:** One-line `[LAYA]`/`[JEV]` (score) after each judgement.
