# coding-agent

Personal coding-agent configuration: agents, skills, rules, plugins, and commands.

- Public sanitized mirror: [gabrielarlo/fullstack-engineering](https://github.com/gabrielarlo/fullstack-engineering)
- License: [MIT](LICENSE)

## Layout

- `agents/` — custom subagents (kanban flow, reviewers, challengers)
- `skills/` — agent skills
- `rules/` — global guidelines loaded via `coding-agent.json` instructions
- `plugins/` — local plugins (`jev-effort`, `prompt-reviewer-gate`, etc.)
- `commands/` — custom slash commands
- `project/` — per-project overrides
- `mcp/` — MCP server helpers
- `AGENTS.md` — operating policy (source of truth)

## Setup

Requires coding-agent. Symlink or clone to `~/.config/coding-agent`.

## Key behaviors

- Plan triage, plan-challenger gate, and prompt-reviewer gate enforce review steps.
- Kanban editor/reviewer are test-driven and scope-aware (unit vs UI vs n/a via Laya/Jev).
- Memory plugin (`obsidian-memory`) provides scoped second-brain notes.
