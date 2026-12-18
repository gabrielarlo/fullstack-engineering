---
description: Start a new OpenSpec change from a ticket description, delegating to the openspec-ff-change skill
---

**Input:**

$ARGUMENTS

Parse the input above:

- If it starts with `-t <number>` (first token or first line), treat `<number>` as the ticket reference and remove it from the input. No `-t` → no ticket reference.
- If any of `--nw`, `--new-worktree`, `--worktree` is present, set `worktree = true` and remove that flag from the input. Any of the three is equivalent. No flag → `worktree = false` unless the user explicitly asked for a worktree in the remaining text.
- Everything remaining is the task description: possibly multiple lines (Type, Title, Description, AC). Pass it through unchanged.

Worktree (before delegating): when `worktree = true` (flag present or explicitly requested), you MUST create a new git worktree for the task: never skip it and never reuse the main work tree. Steps, in order:
1. **Base branch:** from the project root, check which of `development`, `main`, `master` exists (local or `origin/`), taking the first in that order. If none exists, ask the user which base branch to use and wait: never guess.
2. **Branch name:** `<type>/<ticket-number>-<short-sensible-title>`, kebab-case title of 3-6 words. `<type>` follows the task (e.g. `feat`, `fix`, `chore`, `docs`, `refactor`, `test`). `<ticket-number>` comes only from the parsed `-t` reference: if no ticket was given, omit it (and its hyphen): `<type>/<short-sensible-title>`. Never invent a ticket number.
3. **Create:** `tools.coding-agent.worktree_create({ name })` with the branch name as `name` (if the tool rejects `/`, create with a kebab variant then rename inside the worktree with `git branch -m <desired>`), branching from the base branch from step 1. Verify the base: `git -C <worktree> merge-base --is-ancestor <base-branch> HEAD` must succeed; if it does not, stop and report instead of rewriting history. Move the session via `tools.coding-agent.session_move`, then run `jevgrep init` in that directory to avoid MCP errors.
4. If creation fails (not a git repo, no permission, name exists), stop and report the error: do not silently fall back to the main work tree.
When `worktree = false`, work in the main work tree and do not create one. See AGENTS.md §3.

Then run the OpenSpec lifecycle in order:

0. **OpenSpec root check:** resolve the project root first (`pwd`, then `git rev-parse --show-toplevel`, falling back to `pwd`). If `openspec/` does not exist there, say so explicitly and just mention how to create it (optional, do not run it yourself): `openspec init` in the project root creates `openspec/` with `config.yaml`, `changes/` and `specs/`. Then continue: planning can proceed without it, but no OpenSpec artifacts are written until it exists.
1. **Explore (when it helps):** if the description is vague, open-ended, or the affected codebase area is unfamiliar, load `openspec-explore` and map the problem first. Skip it when the description already names a concrete change with clear AC.
   - Context tools while exploring: `jevgrep` (`jevgrep.semantic_search_code`, after a per-repo `init`) when I know the behavior but not where it lives; plain grep when I know the exact symbol or literal. `graphify` only per `rules/graphify-delegate.md`: if `graphify-out/graph.json` exists and the question is architectural, delegate to the read-only `graphify` subagent; otherwise offer a build and wait for a yes, never build unprompted.
2. **Propose:** delegate to the `openspec-ff-change` skill (it drafts proposal, specs delta, design and tasks):

- If a ticket reference was parsed, prepend a `Ticket: <number>` line to the description handed to `openspec-ff-change` so it is recorded in the change artifacts.
- Resolve the project root before looking for files (already done in step 0): never judge existence from a relative path against an arbitrary CWD: report the absolute paths you checked.
- Locate `openspec-ff-change` (first hit wins):
  1. The available skill list for this session (if `openspec-ff-change` is listed, load it with the `skill` tool: no file lookup needed).
  2. `<project-root>/.agents/skills/openspec-ff-change/SKILL.md` or `<project-root>/.coding-agent/skills/openspec-ff-change/SKILL.md`: read and follow it.
  3. `~/.agents/skills/openspec-ff-change/SKILL.md` (global).
- If `openspec-ff-change` does not exist in any of these, fall back: plan the change directly in the conversation from the description: scope, approach, acceptance criteria, open questions: without OpenSpec artifacts and without implementing anything. Say the fallback ran and why, including the absolute paths checked.

**Plan challenge (mandatory, auto):** After the plan is produced (by `openspec-ff-change` or the fallback), spawn the `plan-challenger` subagent via the Task tool with the plan file path (or the pasted plan if it exists only in conversation), including the parsed ticket number (or any ticket reference in the prompt) and any PR-comment context from the user prompt so the challenger can validate AC and PR-comment coverage. Wait for its verdict. If `block`, address every must-fix item and re-run; `block` always escalates to the user. If `revise`, address every must-fix item and re-audit at most once; if still `revise` after that re-audit, report residual findings to the user and proceed only with explicit user acceptance. Do not implement anything until the challenger returns `approve` (or explicit user acceptance after the re-audit cap). This step is not optional and must not be skipped.

**Concise summary (mandatory):** After the challenger returns `approve` (or explicit user acceptance), output a concise summary of the generated plan: max ~10 lines covering: scope, approach, acceptance criteria, challenger verdict, and next step / open questions. Keep it scannable; link to the full plan artifact instead of pasting it. The next step after approval is implementation via `/apply-task` (the `openspec-apply-change` skill), with `/update-task` available for revisions at any stage, then `/complete-task` (verify + archive).

`/new-task` only parses `-t` and the worktree flags (`--nw` / `--new-worktree` / `--worktree`) and forwards. Do not implement anything: planning is the whole job, delegated or fallback.
