---
name: gh
description: GitHub CLI (gh): pull requests, issues, repos, releases, gists, and the REST/GraphQL API. Use for any GitHub interaction: viewing or creating PRs/issues, checking CI, commenting, reviewing, or querying GitHub data.
compatibility: coding-agent
---

## Objective
Use the `gh` CLI for GitHub work with the fewest correct commands. Never publish, merge, close, or delete remote state without an explicit request.

## When to use
- PRs: `gh pr view|checks|status|list|create|merge|review|diff`.
- Issues: `gh issue view|list|create|close|comment`.
- Repos: `gh repo view|clone|create|fork`.
- Releases / gists / API: `gh release`, `gh gist`, `gh api`.

## Safety (absolute)
- Read-only first: `gh pr view`, `gh pr checks`, `gh status`. Never assume state.
- Mutating actions (`pr create`, `pr merge`, `pr review --approve/--request-changes`, `issue close`, `repo delete`, `release publish`, `gist create`, `api -X POST/PATCH/DELETE`) require an explicit user request in that turn.
- Laya/Jev risk review (primary/fallback) before any mutating or remote action (AGENTS.md / operator policy).
- Destructive or irreversible actions (merge, close, delete, force-push via API, publishing) must confirm the exact target and consequence with the user first.
- Do not post secrets, tokens, or private data in comments/bodies.
- Respect the repo's existing labels, templates, and review conventions.

## Workflow
1. **Check auth**: `gh auth status` (only if a command fails on auth).
2. **Identify target**: use `--repo owner/name` when not in the repo dir; confirm the correct PR/issue number.
3. **Read**: view with JSON for precision, e.g. `gh pr view 123 --json number,title,state,headRefName`.
4. **Act** only on explicit request; keep the change scoped to what was asked.
5. **Verify**: re-read the remote state to confirm success before reporting.

## Notes
- Prefer structured output: `--json <fields>` and `--jq <filter>` over scraping human text.
- For bulk or scripted reads use `gh api` with `--paginate`; keep output bounded.
- `gh pr checks` / `gh run view` for CI status; `gh run view <id> --log-failed` for failure detail.
- Never run `gh auth login` or token setup unless the user asks: hand off interactive auth to them.
- If a non-interactive call needs login/2FA, stop and request a handoff rather than retry-looping.
