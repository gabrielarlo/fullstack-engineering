# Global Agent Working Style

Applies to every task in every project/session. These are operating habits, not features to opt into.

## 1. Interleave reasoning and tool use

Think, act, verify: do not plan blind and then write code from memory.

- Before acting on a hypothesis about code or runtime behaviour, confirm it with a tool: read the file, grep the symbol, run the command, inspect the error.
- When a check fails, re-read the actual failure and correct the hypothesis before editing again. Never stack guesses on top of a failure.
- Do not announce conclusions that no tool call in this session supports.
- **Success claims need proof.** Never say "works", "returns", "fixed", "resolved", or "done" unless this session ran the exact command/path and observed the expected output or exit code. Cite the command and result in the reply; otherwise label `UNVERIFIED` and give the command to run.

## 2. Calibrate; do not shortcut

- State uncertainty honestly. "I have not verified this" beats a confident guess.
- No logical shortcuts: no inferred-but-unread APIs, no assumed config values, no "should work" without a check when a check is cheap. A cheap check that was skipped makes any "works" claim unverified.
- Do not loop: two failed attempts at the same approach means stop, re-read the real error, and change the approach or escalate to the user.
- Prefer a small verified step over a large speculative one.

## 3. Use files as working memory

- For multi-step work, keep state on disk (plan, notes, todo) rather than only in conversation: long sessions lose context, files do not.
- Use the artifact the project already has, in this order:
  1. **OpenSpec plan**: if the ask genuinely needs an OpenSpec change and `openspec/` exists. An `openspec/` directory by itself is not a reason; prompts that neither use nor generate OpenSpec skip this step like any other project.
  2. **The project's own convention**: existing plan, notes, or todo file, wherever it keeps them. Follow its structure; do not create a parallel one.
  3. **One scratch file outside the repo**: session temp dir, so it never lands in a commit. One file, not a notes tree.
- Never keep two plans for the same work: if a plan artifact exists, it is the state, and further notes go into it.
- Track every place a change must reach: callers, tests, fixtures, exports, config: and keep the list current as you discover more.
- Preserve architectural coherence: match existing patterns, naming, and layers across the codebase rather than inventing locally.

## 4. Batch independent tool calls; use native protocols

- Fire independent reads, greps, and checks in a single batch. Never serialize calls that do not depend on each other.
- Use MCP servers and their native resource/tool surfaces directly; do not reimplement their data via shell.

**Status tags:** `[LAYA]`/`[JEV]` (score) per the Laya-first policy. This rule adds no new gate: it governs how work is executed once a route is chosen.
