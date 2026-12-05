---
description: Stage and commit current work on the current branch with a generated message; optional related directory (--dir, default .), base merge (--base), push (--push), and confirm before push (--ask implies --push)
---

**Input:**

$ARGUMENTS

Parse the flags (order-insensitive):

- `--dir=<path>` or `--dir <path>`: related directory to run all git operations in, default `.` (current directory). Must be an existing git worktree.
- `--base <branch>`: after committing, update the base and merge it into the current branch.
- `--push`: push the current branch after everything else succeeds.
- `--ask`: implies `--push`; show the push summary first and ask for confirmation before pushing.

**Steps**

1. **Normalize flags**: if `--ask` is present, treat `--push` as present as well (`--ask` implies `--push`). Accept `--dir=<path>` and `--dir <path>`; default `--dir` to `.`. Verify the directory is a git worktree (`git -C <dir> rev-parse --show-toplevel`); if not, stop and report. Every git command below runs as `git -C <dir> <subcommand>` against that directory. Stay on the current branch: never create or switch branches.
2. **Stage**: check `git -C <dir> diff --cached --name-only`: if empty, run `git -C <dir> add -A`. If there is still nothing to commit, say so and stop.
3. **Commit**: read the staged diff (`git -C <dir> diff --cached`), then commit with a short imperative title (≤ 72 chars) and a concise description (paragraph or a few bullets). No attribution footers.
4. **Base merge (only if `--base`)**: `git -C <dir> fetch origin <base>`, then on the current branch `git -C <dir> merge origin/<base>`: this also covers `--base` equal to the current branch, where it integrates the updated base. No remote configured → merge local `<base>` instead. On conflict: stop, list the conflicted files, never auto-resolve, never continue to push.
5. **Push (if `--push` or `--ask`)**: if `--ask` is present, first create a question (yes/no confirm) whose summary includes the directory, the current branch (`git -C <dir> branch --show-current`), the number of staged files and the number of unstaged files (`git -C <dir> status --porcelain`), the commit hash and title, number of files committed, merge result if `--base`, and what will be pushed: e.g. `git -C <dir> log --oneline @{u}..HEAD` / `git -C <dir> status -sb` and remote name. Only on explicit "yes" run `git -C <dir> push -u origin HEAD` when the branch has no upstream, otherwise `git -C <dir> push`. On "no" skip the push and report it was skipped. Without `--ask`, push immediately with the same `git -C <dir> push -u origin HEAD` / `git -C <dir> push` logic. Never force-push.

**Response**: always report the directory, current branch, commit hash and title, number of files committed, merge result (if `--base`), and push result (if `--push` or `--ask`: `skipped (declined)` when `--ask` was declined). If nothing was committed, say so explicitly.
