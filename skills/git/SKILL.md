---
name: git
description: Git operations: status, diff, branch, worktree, merge/rebase, commit, and push. Use for any git question or task: inspecting history, isolating changes, staging, committing, or syncing with a remote.
compatibility: coding-agent
---

## Objective
Run the smallest correct Git operation. Never create history or mutate a remote unless the user explicitly asked for it in this turn.

## When to use
- Inspect state: `status`, `diff`, `log`, `show`, `blame`, `branch`.
- Isolate a change: worktree, branch, stash.
- Integrate: merge, rebase, cherry-pick.
- History/remote: commit, push, pull, fetch, reset, revert, clean.

## Safety (absolute)
- **Commits only on explicit request, in that turn.** Never `git add`, `git commit`, `git push`, or stage files unless asked in the same turn. A request covers that one commit only: not later work.
- Laya/Jev risk review (primary/fallback) before any mutating or remote operation: especially push, force-push, reset --hard, rebase of published commits, clean -fd, branch delete.
- Never `push --force` to a shared branch without explicit approval. Prefer `--force-with-lease`.
- Never `reset --hard`, `clean -fd`, or `checkout -- .` on work you did not create without confirming.
- Do not rewrite published history unless asked. Preserve uncommitted user work.

## Workflow
1. **Inspect first**: `git status --short --branch`, `git diff --stat`, `git log --oneline -5`. Never guess repository state.
2. **Choose route**: always edit in place in the main work tree. Create a worktree (`tools.coding-agent.worktree_create`) + `session_move` only when the user explicitly requests one; see AGENTS.md §3.
3. **Act** with the narrowest command that does the job.
4. **Verify**: re-run status/diff to confirm the intended result before reporting success.

## Conventions
- Main work tree is the default for all changes; worktrees only on explicit user request (AGENTS.md §3).
- Commit requests: commit only the files for that task; use the repo's message style; no speculative staging.
- Before removing a worktree: confirm `git status --porcelain` empty and branch merged (or explicitly abandoned with approval); `force: true` only after explicit approval.
- Match existing repo conventions; do not reformat or touch unrelated files.
- Never log secrets from diffs or config.
