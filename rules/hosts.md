# Host aliases (Tailscale SSH): persistent

When user says `kvm4` or `pop-os`, it means **SSH hosts**, not local volumes.

- `kvm4` → `ssh kvm4` (HostName `kvm4` / `kvm4.mule-qilin.ts.net`, `100.73.106.93`, user `root`, `ControlMaster auto`, Linux `tagged-devices`). Opencode global: `kvm4:/root/.config/opencode` (`agents/`, `skills/`, `rules/`, `AGENTS.md`, `commands/`). Local mount `/Volumes/PANDORA/PROJECTS/kvm4` is **not** the host: it is a volume alias.
- `pop-os` → `ssh pop-os` (HostName `pop-os`, `100.74.179.3`, user `ninecloud`, `ControlMaster auto`). Opencode global: `pop-os:/root/.config/opencode` or `/home/ninecloud/.config/opencode` (check both).

**Sync rule:** `sync to kvm4` / `sync to pop-os` always `rsync -av` to the **host** (`kvm4:/root/.config/opencode/...`), not just the local volume. Never overwrite host `opencode.json` MCP creds without explicit instruction. Alias `kmv4` is a typo for `kvm4`: treat as `kvm4`.

Persisted 2026-11-22: also stored as memory topic `hosts`.
