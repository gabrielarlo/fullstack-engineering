---
description: Start a new OpenSpec change from a ticket description, delegating to /opsx-ff
---

**Input:**

$ARGUMENTS

Parse the input above:

- If it starts with `-t <number>` (first token or first line), treat `<number>` as the ticket reference and remove it from the input. No `-t` → no ticket reference.
- Everything remaining is the task description: possibly multiple lines (Type, Title, Description, AC). Pass it through unchanged.

Worktree (before delegating): work in the main work tree: do not create a worktree unless the user explicitly requested one. If the user did request one, create it named after the task (kebab-case) via `tools.opencode.worktree_create`, move the session via `tools.opencode.session_move`, then delegate; after moving, run `jevgrep init` in that directory to avoid MCP errors. See AGENTS.md §3.

Then delegate to `/opsx-ff`:

- If a ticket reference was parsed, prepend a `Ticket: <number>` line to the description handed to `/opsx-ff` so it is recorded in the change artifacts.
- Resolve the project root before looking for files: run `pwd`, then `git rev-parse --show-toplevel` (fall back to `pwd` if not a git repo). Never judge existence from a relative `.opencode/commands` path against an arbitrary CWD: report the absolute paths you checked.
- Locate `/opsx-ff` (first hit wins):
  1. The registered slash-command list for this session (if `opsx-ff` is registered, invoke it directly: no file lookup needed).
  2. `<project-root>/.opencode/commands/opsx-ff.md`: read and follow it.
  3. `~/.config/opencode/commands/opsx-ff.md` (global).
- If `/opsx-ff` does not exist in any of these, fall back: plan the change directly in the conversation from the description: scope, approach, acceptance criteria, open questions: without OpenSpec artifacts and without implementing anything. Say the fallback ran and why, including the absolute paths checked.

**Plan challenge (mandatory, auto):** After the plan is produced (by `/opsx-ff` or the fallback), spawn the `plan-challenger` subagent via the Task tool with the plan file path (or the pasted plan if it exists only in conversation), including the parsed ticket number (or any ticket reference in the prompt) and any PR-comment context from the user prompt so the challenger can validate AC and PR-comment coverage. Wait for its verdict. If `block`, address every must-fix item and re-run; `block` always escalates to the user. If `revise`, address every must-fix item and re-audit at most once; if still `revise` after that re-audit, report residual findings to the user and proceed only with explicit user acceptance. Do not implement anything until the challenger returns `approve` (or explicit user acceptance after the re-audit cap). This step is not optional and must not be skipped.

**Concise summary (mandatory):** After the challenger returns `approve` (or explicit user acceptance), output a concise summary of the generated plan: max ~10 lines covering: scope, approach, acceptance criteria, challenger verdict, and next step / open questions. Keep it scannable; link to the full plan artifact instead of pasting it.

`/new-task` only parses `-t` and forwards. Do not implement anything: planning is the whole job, delegated or fallback.
