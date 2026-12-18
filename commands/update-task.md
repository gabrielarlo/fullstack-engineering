---
description: Update a planned task's OpenSpec artifacts (proposal, specs delta, design, tasks) via the openspec-update-change skill
---

**Input:**

$ARGUMENTS

Parse the input above:

- First token that looks like a change id (matches an existing change under `openspec/changes/`) is the change id; the rest (possibly multiple lines) is the revision request: what to change in the plan.
- `--apply` (anywhere in the input): after the update succeeds, run `/apply-task` for the same change. Remove the flag from the revision text; it is not part of the request.
- No change id -> leave it empty now; resolve it in step 1.
- No revision text (after removing `--apply`) -> ask the user what to revise; do not guess.

**Steps**

1. **Resolve the change id.** If empty:
   - Resolve the project root: `pwd`, then `git rev-parse --show-toplevel` (fall back to `pwd`).
   - List active changes: `openspec list --json` (or `openspec list`).
   - If none: stop and say there is nothing to update.
   - If one: confirm with the user before using it.
   - If several: ask the user which one (use the `question` tool when available, otherwise a plain numbered question) and wait. Never pick one silently.
   - Also ask what to revise if no revision text was given, and wait.
2. Load the `openspec-update-change` skill (from the session's available skill list, or `.agents/skills/` / `.coding-agent/skills/` in the project, or the global `~/.agents/skills/`) and follow it to completion with the resolved change id and the revision request. If it does not exist, fall back: read the change's artifacts (`openspec show <change>` and the files under `openspec/changes/<change>/`), apply the revision directly to the affected artifacts, keep proposal/specs/design/tasks coherent, and validate with `openspec validate <change>`. Say the fallback ran and why.
3. **Apply without re-confirming.** Per the global AGENTS.md, revisions to the affected OpenSpec artifacts are applied directly (no confirmation prompt) once the change id and revision request are known. Only ask again when the revision would delete an artifact or change scope the user did not request.
   - **Any stage is valid:** `/update-task` accepts revisions before implementation, mid-way, or after every task is implemented. Already-completed tasks are still eligible for revision; when a revision invalidates their implementation, note that in `tasks.md` (reopen or add a follow-up task) so `/apply-task` picks it up again.
4. **Apply (only with `--apply`):** once the update is validated, run `/apply-task` with the same change id (and any guidance from the input) so the revised plan is implemented. If validation failed or artifacts are inconsistent, do not apply: report and stop.
5. **Report.** Show which artifacts changed (proposal, specs/ delta, design.md, tasks.md), a one-line summary per file, and the `openspec validate` result. If tasks were added or removed, say how the count changed, and point to `/apply-task` when something is now open for implementation. With `--apply`, include the `/apply-task` result (tasks completed, checks run).

`/update-task` only parses the change id and revision text and delegates; artifact editing rules and coherence checks belong to `openspec-update-change`. It sits between `/new-task` (plan) and `/apply-task` (implement), and can be re-run at any point of that lifecycle; `/complete-task` (verify+archive) should only run once no revision is pending.
