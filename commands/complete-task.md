---
description: Complete a task: archive the change via /opsx-archive and save a ticket gist to local_gists/
---

**Input:**
$ARGUMENTS

Parse the input above:
- `-t <number>` (first token or first line), optional → ticket reference.
- `---` separator, optional → everything after it is free-form notes (may span multiple lines).
- Anything else that is neither the ticket token nor the notes is a change-name hint for `/opsx-archive` (usually nothing).

**Steps**

1. Load the project's `/opsx-archive` command (`.opencode/commands/opsx-archive.md` or the registered command) and follow it to completion, passing the change-name hint if one was parsed. If `/opsx-archive` does not exist in this project, stop and say so: nothing was archived, so write no gist.
   - **Sync prompt:** when the workflow asks about spec syncing (sync now / archive without syncing / cancel), decide autonomously: Laya (`tools.laya.decide`) first, Jev (`jev_*`) as fallback, per the global AGENTS.md reconciliation rules, using the delta-spec analysis as evidence. Act on the chosen option at confidence >= 0.70; below 0.70, or when the analysis is genuinely ambiguous, present the workflow's own options to the user and wait.
2. Only after the archive succeeds, and only when a ticket reference was parsed, write `local_gists/<ticket>.md` in the project root (create the directory if needed):
   - New file: ticket number, today's date, the archived change name and archive location from the summary, and a `## Notes` section with the parsed notes.
   - Existing file: append a new dated entry: never overwrite what is already there.
   - No notes → omit the Notes section. No ticket → skip the file entirely.
3. Worktree merge + cleanup (after archive succeeds): if the current session is in a non-main worktree, merge its branch into the main worktree's branch first: from the main worktree run `git merge <worktree-branch>`, then classify the worktree as active vs abandoned before removing: run `git -C <current-worktree> status --porcelain` (non-empty = active/dirty), `git -C <current-worktree> rev-parse --abbrev-ref HEAD` + `git branch --merged main` (HEAD not merged = active/unmerged), `git -C <current-worktree> log -1 --format="%ci %h"` (recency), and check if any other session's cwd is this directory (in-use = active). If active (dirty / unmerged / recent / in-use), stop, report findings, and leave everything untouched: only proceed if clean + merged + not in-use, or explicitly approved abandoned. Only then `tools.opencode.worktree_remove({directory: <current-worktree>})` for that single directory (force only with explicit approval) and move the session back to the project root. Never remove any other worktree from `worktree_list()`. If merge conflicts or the directory is unavailable, stop, report, and leave everything untouched. If on main already, skip. See AGENTS.md §3.

`/complete-task` only parses `-t` and `---` and delegates; change selection, prompts, and spec sync all belong to `/opsx-archive`.