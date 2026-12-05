---
description: Read-only review: check all changed files/changes are within the authoritative scope (ticket -t, OpenSpec, PR comments, or context) and flag YAGNI/ponytail violations
---

**Input:**

$ARGUMENTS

Parse the flags (order-insensitive):

- `-t <ref>`: ticket reference. Highest-priority scope source.
- `--repo <path>`: repository to review. Optional.
- Everything remaining is free-form scope context, used only when no higher-priority source applies. No args → no context hint.

The resolved repo (step 1) is the operating context for the entire run: run EVERY git/gh command with `git -C <repo>` (or `cd <repo>` first) and resolve all paths relative to it: never against the process CWD.

**Steps**

1. **Resolve repo**: If `--repo <path>` was given, absolutize it and verify it is a git repo (`git -C <path> rev-parse --show-toplevel`); use that path. Otherwise run `pwd` then `git rev-parse --show-toplevel` for the current directory and use its root as the "current directory root repo". If multiple repos are present (several `.git` / worktrees / configured repos) and `--repo` was not given, do NOT scan them all: default to the current directory root repo. If `--repo` is unknown or ambiguous, list the candidate repos and ask. Always state the absolute repo path chosen.

2. **Determine authoritative scope**: stop at the first source that yields a usable scope (Laya first, Jev fallback per global reconciliation if the choice is ambiguous):
   1. Ticket (`-t`): try in order: `<repo>/local_gists/<ref>.md`, then `gh issue view <ref>` (if `gh` exists and the repo has a remote), then a configured ticket MCP tool. If none yields the ticket body, use the free-form context or ask. Scope = ticket description + acceptance criteria.
   2. OpenSpec (no `-t`): if `<repo>/openspec/` exists with an active change, scope = that change's requirements/tasks/spec delta.
   3. PR comments (no OpenSpec): detect an open PR for the current branch/HEAD with `gh pr view`; if found, scope = PR title/body + review comment threads (unresolved first): especially the comments being addressed. If `gh` is unavailable or no PR exists, continue.
   4. Context: otherwise scope = the free-form `$ARGUMENTS` plus the current conversation context. If still empty, stop and ask the user for the scope.
   State which source was used and the evidence (file path, change name, PR number, or the context text).

3. **Gather changes** in the resolved repo: `git -C <repo> status --porcelain`, `git -C <repo> diff` and `git -C <repo> diff --cached`, plus relevant non-ignored untracked files. Work from the net working-tree result and record the file list with a one-line change summary each. No changes → report NO CHANGES and stop.

4. **Scope check**: classify every changed file / logical change:
   - **IN SCOPE**: maps to a named scope item (cite which one).
   - **OUT OF SCOPE**: no mapping; cite evidence and why it looks unrelated.
   - **UNKNOWN**: insufficient evidence; decide with Laya (`tools.laya.decide`) first, Jev fallback, at confidence >= 0.70; otherwise ask the user.
   Also flag scope items that have no corresponding change (coverage gaps).

5. **YAGNI / ponytail check**: for each change, check it follows YAGNI / the ponytail plugin: flag speculative features, unnecessary abstraction/options/config/boilerplate "for later", and over-engineering, each with a one-line why and suggested cut. Do NOT flag necessary error handling, validation, security, accessibility, or verification (per make-it-better). Note that ponytail is active this session, so the "smallest complete change" bar applies.

6. **Report** (read-only; make no edits and no commits): verdict **IN SCOPE / OUT OF SCOPE / MIXED**; scope source + evidence; repo path; per-change classification list (file: classification: scope item: YAGNI note); out-of-scope and YAGNI findings as bullets; coverage gaps; anything unresolved needing user input. Keep it scannable (~10-15 lines); no full diff dumps.

**Response**: Do not narrate intermediate steps (flag parsing, routing/decision calls). Only the report above.

`/scope-review` only reviews and reports: it never edits, stages, or commits.
