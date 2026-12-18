# Host aliases (Tailscale SSH): persistent

When user says `linux` or `linux`, it means **SSH hosts**, not local volumes.

- `linux` → `ssh linux` (HostName `linux` / `linux.mule-qilin.ts.net`, `100.73.106.93`, user `root`, `ControlMaster auto`, Linux `tagged-devices`). coding-agent global: `linux:/root/.config/coding-agent` (`agents/`, `skills/`, `rules/`, `AGENTS.md`, `commands/`). Local mount `<storage>/PROJECTS/linux` is **not** the host: it is a volume alias.
- `linux` → `ssh linux` (HostName `linux`, `100.74.179.3`, user `ninecloud`, `ControlMaster auto`). coding-agent global: `linux:/root/.config/coding-agent` or `~/.config/coding-agent` (check both).

**Sync rule:** `sync to linux` / `sync to linux` always `rsync -av` to the **host** (`linux:/root/.config/coding-agent/...`), not just the local volume. Never overwrite host `coding-agent.json` MCP creds without explicit instruction. Alias `linux` is a typo for `linux`: treat as `linux`.

Persisted 2026-11-22: also stored as memory topic `hosts`.
