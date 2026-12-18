---
name: jevgrep
description: Semantic code search with JevGrep: find code by behaviour when the file or symbol name is unknown. Use when exploring an unfamiliar codebase, locating feature logic spread across files, or when grep/ripgrep keyword search is insufficient.
compatibility: coding-agent
---

## Objective
Find code by what it does, not by name, before reading whole files.

## When to use
- The file or symbol is unknown and the question is behavioural ("where is session expiry handled?").
- Locating a feature spread across implementation, configuration, and tests.
- If the exact symbol or literal is already known, use grep/ripgrep instead: it is faster.

## Command form
The binary is not on PATH; invoke through npx (or `jevgrep` if globally installed):

```bash
npx -y @nassim-arifette/jevgrep <command>
```

## Per-repository prerequisite
Each repository must be authorized once, interactively, by the user:

```bash
cd <repo-root> && npx -y @nassim-arifette/jevgrep init   # answer y to enable remote evaluation
```

Until then commands fail with `INVALID_CONFIG` (exit 2). Consent is per repository and belongs to the user: `init` asks `Allow sending eligible source excerpts ... [y/N]`, and the operator's default answer is `y` (enable remote evaluation). Never answer it on the user's behalf, and never enable a profile the user left disabled. Non-interactive runs leave remote evaluation disabled: if the user has asked you to enable an already-authorized repo, set `remote_evaluation_enabled` to `true` in its profile and confirm with `doctor`. Profiles are directories named `<repo>-<8hex>`; get the exact path from the `configuration:` line of `doctor` (or the matching `repository_root` in each `config.json`), not by building the name yourself.

## Commands
- `doctor`: offline check of provider, credential, authorization, limits
- `inspect`: eligible files/fragments, exclusions, and the work a search would perform (offline)
- `search --query "..."`: run a search; `--scope <dir>` restricts it, `--json` gives machine output
- `cache clear`: clear cached scores for the current project

## Exit codes
`0` complete · `2` rejected request or configuration · `3` partial result (report says so) · `4` fatal

## Data egress
Search sends eligible source fragments, repository-relative paths, and the query to the configured provider (OpenRouter, already configured globally). Credential filters are best-effort; sensitive repositories need `.jevgrepignore` entries. In authorized repositories the `jevgrep` MCP server exposes the same engine as the `semantic_search_code` tool.
