---
description: Apply a planned task by implementing its OpenSpec tasks via the openspec-apply-change skill
---

**Input:**

$ARGUMENTS

Parse the input above:

- First token that looks like a change id (matches an existing change under `openspec/changes/`) is the change id; the rest is optional guidance (which task to start at, constraints, extra context).
- No change id -> resolve it in step 1.

**Steps**

1. **Resolve the change id.** If empty:
   - Resolve the project root: `pwd`, then `git rev-parse --show-toplevel` (fall back to `pwd`).
   - List active changes: `openspec list --json` (or `openspec list`).
   - If none: stop and say there is nothing to apply; suggest `/new-task`.
   - If one: confirm with the user before using it.
   - If several: ask the user which one (use the `question` tool when available, otherwise a plain numbered question) and wait. Never pick one silently.
2. **Check the plan.** Run `openspec status --change <change>` and read `openspec/changes/<change>/tasks.md`. If the change is not planned yet (missing tasks or unapproved plan), stop and suggest `/new-task` or `/update-task` first.
3. Load the `openspec-apply-change` skill (from the session's available skill list, or `.agents/skills/` / `.coding-agent/skills/` in the project, or the global `~/.agents/skills/`) and follow it to completion with the resolved change id and any parsed guidance. If it does not exist, fall back: work through `tasks.md` in order, implementing each task per the change's specs and design, marking tasks done as they complete, and following the normal AGENTS.md route for each (skills, verification, smallest complete change). Say the fallback ran and why.
4. **Verify before claiming done.** After the tasks are implemented, run `openspec validate <change>` and the smallest deterministic check for the changed code (test or targeted self-check). Report what ran and its result; do not report success without that evidence.
5. **Report.** Tasks completed (and any left open with why), files touched, validation and test results, and the next step (`/complete-task` to verify and archive, or `/update-task` if the plan changed mid-way: stop applying, revise the plan, then re-run `/apply-task`). If a task reveals the plan is wrong, do not improvise the scope: recommend `/update-task`.

`/apply-task` only parses the change id and guidance and delegates; task selection and implementation detail belong to `openspec-apply-change`. It consumes what `/new-task` or `/update-task` produced, and hands off to `/complete-task` when done.
