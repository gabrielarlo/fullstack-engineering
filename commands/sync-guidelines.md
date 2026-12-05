---
description: Sync global guidelines, rules, skills, and agents to one or more remote hosts, adapting the context to each host instead of blind-copying
---

**Input:**

$ARGUMENTS

Parse the hosts (order-insensitive, comma- or space-separated):

- `$ARGUMENTS` is a required host list, e.g. `/sync-guidelines kvm4` or `/sync-guidelines kvm4,pop-os`. At least one host is required.
- A host is an SSH host name or a Tailscale DNS name. `kmv4` is a typo for `kvm4`, normalize it.
- If no host is supplied, ask the user for the target host(s) and wait. Never guess.

**Steps**

1. **Resolve and validate**: split the input on commas/whitespace into a host list. For each host, run `ssh -o ConnectTimeout=5 <host> true`. If a host is unreachable, stop and report which one; do not continue to the others until the user confirms skipping it.
2. **Learn each host (one at a time)**: before writing anything, build the host context : 
   - Recall memory for the host (`recall` on the host name) and apply any stored facts (remote user, opencode dir, OS quirks).
   - Probe over SSH: `whoami`, `uname -s`, and which of the opencode global paths exist (`/root/.config/opencode`, `/home/<user>/.config/opencode`). Known defaults: `kvm4` → user `root`, dir `/root/.config/opencode`; `pop-os` → user `ninecloud`, dir `/home/ninecloud/.config/opencode` (fall back to `/root/.config/opencode`, check both).
   - First encounter (no memory and layout differs from the defaults): ask the user which user/dir to use and what host-specific adjustments apply, then `remember` the answers under topic `host-<name>` so the next run is non-interactive.
3. **Diff, don't dump**: the sync set is the global scope: `AGENTS.md`, `rules/`, `skills/`, `agents/`, `commands/` under `~/.config/opencode`. Compare each local file against the host copy by checksum (e.g. `sha256sum` over SSH). Only differing files are synced; identical files are left untouched and reported as skipped.
4. **Align, then write**: syncing is not copying. For each differing file, rewrite the host-specific bits before writing: home-dir paths, user names, host-only pins (ports, display/volume mounts, Tailscale IPs), and anything memory flags as host-local. Keep shared intent identical. Never touch host credential files (`opencode.json` MCP creds or equivalents). Stage adapted files in a temp dir, transfer with `rsync -av` (or `scp`), keep a `.bak-<date>` of every replaced host file, and verify the checksum after writing.
5. **Verify per host**: re-read one adapted file back from the host and confirm the host-specific values landed; report per host.

**Response**: always report per host: synced files (with what was adapted), skipped-identical files, backups left on the host, verification result, and any host that was unreachable or skipped. If no host was supplied and none chosen, say so explicitly.
