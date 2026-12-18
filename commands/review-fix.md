---
description: Run the reviewer subagent (/review), or the /ponytail-review skill with --ponytail, then fix all findings, verify, report summary
---

**Input:**

$ARGUMENTS

Parse the optional flag (order-insensitive):

- `--ponytail`: review with the `ponytail-review` skill instead of the `reviewer` subagent, then fix. Strip the flag; everything else is the target/scope.

Pass-through: forward everything else unchanged as the target/scope (paths, globs, commit/branch/PR, or free-form hint). No args → review the uncommitted changes.

Uncommitted changes (status + staged and unstaged diff) for the default case:

!`git status --porcelain && git diff HEAD`

**Steps**

1. **Review**: read-only, no fix yet. With `--ponytail`: load and follow the `ponytail-review` skill on the input (or the uncommitted diff above when no input) and capture its full findings list. Otherwise: spawn the `reviewer` subagent with the same target, capture its full findings list, and do not review from memory.
2. **Route UI findings (default path only)**: If findings are UI-heavy, ask Laya through `tools.laya.decide` whether to `spawn_design_engineer` or `handle_directly`. Use Jev when Laya is unavailable, invalid, or below 0.60 confidence. Select the higher-confidence valid result and proceed at >= 0.70. If confidence is 0.60-0.69, do one context pass and re-judge once; if still below 0.70, or both are below 0.60, ask the user. Spawn for substantial UI builds, redesigns, screenshot-to-component work, animation references, multi-file frontend fixes, or work needing the full design-engineer stack. Keep tiny UI tweaks and non-UI fixes direct. Persist attachments to child-readable paths before spawning, or handle directly. If parent permissions deny spawning, handle directly or report the block.
3. **Fix**: Address every finding from step 1, in priority order (bugs/security first). Default = smallest complete change per ponytail: fix root cause once in shared code, update callers/tests/fixtures the change breaks. Route per AGENTS.md §1: Laya (`tools.laya.decide`) first, Jev fallback: (a) OpenSpec only if `openspec/` exists and surface is governed; (b) load a skill only at confidence >= 0.70 (`ui-ux-pro-max` for UI, `docker` for containerized runtime, `jevgrep` if behavior location unknown). If a finding is invalid or intentionally skipped, say why (one line each). Then convert each addressed behavior-changing finding into AC ids (AC1, AC2...: one verifiable behavior each; pure refactors/nits with no observable behavior get no AC). When at least one AC exists, spawn the `unit-tester` subagent with the task text, the AC list with stable ids, the changed paths, and `--dir` if the user supplied one; it derives scenarios (cap ≤4 per AC) and writes the tests. When no AC exists, hand-write the minimal regression test instead of spawning.
4. **Verify**: Run the smallest deterministic check that fails if wrong: one existing test, `tsc`/`lint`, or targeted assert self-check. UI change → Playwright. Containerized → `docker compose up --build -d <service>` for affected only. No check run = not done. When step 3 spawned `unit-tester`, run its new test file/suite as this check and report pass/fail.

**Response**: do not narrate intermediate steps (review counts, routing/decision-pass): only the final concise summary, max ~10 lines: what was reviewed, findings fixed (bullets with files), check run + result, anything skipped with reason. No full diff dump.
