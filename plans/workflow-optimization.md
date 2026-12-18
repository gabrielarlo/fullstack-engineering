# Plan: strict, reinforced, efficient agent workflow (rev 2)

## Goal

Implement the workflow suggestions: one Laya triage per instruction with Jev fallback, binary plan/fast triage, deterministic risk handling, and a lean always-on rule set with machine-enforced gates and just-in-time situational rules.

## Decisions after plan-challenger review

- Laya triage stays **binary**: `plan` vs `fast`. Risk is not a Laya outcome: a deterministic rules pre-check sends matching instructions to the operator risk gate. This matches the user's "Laya only checks if it needs a plan".
- Brainstorm note `agent-rule-enforcement` is already written at the vault path (AC satisfied).
- Hard invariants stay inline in `AGENTS.md` when their rule moves (reserved ports 11434/11435, Tailscale-first hosts, no localhost for dockerized apps).
- Machine gate uses the V2 `permissions` array in `coding-agent.json` first; no new plugin unless the config cannot express it.

## Changes

1. `rules/laya-first.md` (rewrite)
   - One `decide` call per user instruction, not per tool call. Binary question: does this need a plan?
   - Fallback by default: Laya error/unavailable/invalid/confidence < 0.60 -> ask Jev the same question; take the higher confidence.
   - Both < 0.60 -> safe default: read-only = fast, mutating = ask the user.
   - Deterministic risk pre-check (no model): secrets, SSH/firewall/DNS/VPN/proxy, ports, package install/remove, deletes outside project, sudo, service restarts, launch agents -> operator risk gate.
   - Re-judge only on a failed attempt or a genuine branch.
2. `AGENTS.md` (align + dedupe)
   - One-triage policy; point to `rules/laya-first.md` instead of restating.
   - Add a JIT index line for `rules/situational/`.
   - Keep hard invariants inline (ports, hosts, no localhost).
   - Keep evidence/success-proof requirements.
3. Situational rules move: `docker-ports.md`, `hosts.md`, `n8n.md`, `macos-service-naming.md`, `obsidian-fallback.md`, `obsidian-plugins.md` -> `rules/situational/`.
   - Update references in `commands/push-to-public-coding-agent.md`, `skills/docker/SKILL.md`, `skills/obsidian-cli/SKILL.md`, `skills/obsidian/SKILL.md`, and inside `rules/situational/obsidian-fallback.md` itself.
4. Machine gate: V2 `permissions` array in `coding-agent.json` with `ask` rules for dangerous shell commands and `allow` for skills; validate JSON.
5. Governance canvas sync for the changed laya-first/triage/fallback nodes.

## Acceptance criteria

- `rules/laya-first.md` describes one binary triage per instruction, Jev fallback on failure, safe default, and the deterministic risk list.
- `coding-agent.json` parses; `rules/*.md` no longer loads moved rules; `rules/situational/` contains all six files.
- `grep` finds no dangling references to old rule paths.
- `permissions` array validates against the V2 schema shape.
- Canvas parses, ids unique, edges resolve, no em dashes in edited nodes.
- Brainstorm note exists at the vault path (done).

## Risks

- Moving rules can hide guidance; mitigated by the JIT index plus inline hard invariants.
- Permission wildcard matching is whole-value; compound commands are scanned per subcommand, but patterns remain best effort.
- Config/permission changes need an coding-agent restart to take effect.
