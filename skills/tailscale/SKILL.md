---
name: tailscale
description: Tailscale VPN operations: status, up/down, serve, funnel, SSH, device management. Use when exposing services over Tailscale, configuring tailnet access, or troubleshooting connectivity.
compatibility: coding-agent
---

## Objective
Manage Tailscale on the host with minimal commands; prefer `tailscale serve`/`funnel` for exposing local services.

## Common commands
- Status: `tailscale status`
- Bring up: `tailscale up`
- Bring down: `tailscale down`
- Expose local port to tailnet: `tailscale serve http://localhost:PORT` (tailnet-only)
- Expose publicly: `tailscale funnel http://localhost:PORT`
- Reset serve config: `tailscale serve reset`
- Check serve status: `tailscale serve status`
- SSH to a device: `tailscale ssh user@device`

## Safety
- Never run `tailscale up --advertise-exit-node` or change ACLs without explicit request.
- Confirm before `tailscale funnel` (public exposure).
- Don't print auth keys or tailnet IPs to logs unnecessarily.

## Troubleshooting
- Daemon not running: `sudo systemctl status tailscaled` / `brew services list`.
- Not connected: `tailscale up` (may require auth URL).
- DNS issues: `tailscale dns status`.