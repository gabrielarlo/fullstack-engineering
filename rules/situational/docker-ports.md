# Docker port allocation

Applies whenever adding or changing a published host port (`ports:`) in `docker-compose.yml` / `compose.yml` / `Dockerfile -p` / `docker run -p`.

## Rule

Never assign a host port without first proving it is free across running containers, stopped containers, and the host. A stopped container still owns its port reservation on next `up`, so `docker ps` alone is not enough.

## Required check (in order)

1. **Running containers:** `docker ps --format '{{.Names}} {{.Ports}}'`
2. **All containers including stopped:** `docker ps -a --format '{{.Names}} {{.Status}} {{.Ports}}'`
3. **Direct conflict probe:** `docker ps -a --filter publish=<port>` (repeat per candidate port, e.g. `publish=8080`)
4. **Repo declarations:** `grep -rn "ports:" --include="*compose*.yml" --include="Dockerfile" .` plus `docker compose config | grep -A2 ports` in the target project
5. **Host listener (Docker down counts):** `lsof -iTCP:<port> -sTCP:LISTEN -P -n` or `ss -ltn | grep :<port>` (a busy host port fails even if Docker shows nothing)

## Bind address (loopback vs all interfaces)

Default publish (`"8090:8000"`) binds `0.0.0.0`, which collides with any listener already holding the port on a single interface. The usual case: a host-level proxy on the same port (e.g. `tailscale serve --https=8090 http://127.0.0.1:8090` listens on the Tailscale IP).

- When a host reverse proxy/daemon must share the port, bind the container to loopback only: `"127.0.0.1:8090:8000"`. The proxy then reaches it at `127.0.0.1:8090` while listening on its own interface.
- A `0.0.0.0` bind fails with `EADDRINUSE` even if the other socket holds only one interface address, so always probe the exact address you intend to bind.
- `lsof` / `netstat` may show nothing for a root-owned holder (e.g. `tailscaled`); a failed bind probe is the reliable check:
  `python3 -c "import socket; s=socket.socket(); s.bind(('0.0.0.0',8090))"`
- `docker ps` can report the published mapping while the host port is actually unreachable (stale forwarder after a conflict). Free the port, then recreate: `docker compose up -d --force-recreate <service>`.
- Verify with `curl` on the bound address (expect 200) and on the LAN IP (expect refused when loopback-bound).

## On conflict

- Pick the next free port, do not force (`-f`) or remove someone else's container to free it.
- Reserved: `11434` = Ollama only, `11435` = Ollaya only (see scoped memory `ports-strict-allocation`). Never assign these to app containers.
- Record the chosen mapping in the compose file and in the reply (command run + observed result).

## Verification

Report done only with evidence: the `docker ps -a --filter publish=` output showing no conflict (or the conflicting owner and the new port chosen), plus the host listener check. No check = task not done.
