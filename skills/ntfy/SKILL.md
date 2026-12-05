---
name: ntfy
description: ntfy push notifications: publish alerts with curl/HTTP/Python, subscribe via JSON/SSE/raw streams, priorities, emoji tags, markdown formatting, action buttons, attachments, bearer-token auth, and self-hosting (docker + Tailscale). Use when the user mentions ntfy, push notifications, phone/desktop alerts, or notifying on job failure.
compatibility: opencode
---

# ntfy

ntfy = HTTP pub/sub for notifications. `POST` text to a topic, every subscriber gets it (phone app, browser, `curl`, script).

## Topic rules that bite

- `https://ntfy.sh/<topic>`: the topic name **is** the credential. Anyone who guesses it can read **and** publish. Use a long random topic (`openssl rand -hex 12`) or self-host.
- Never put secrets (tokens, passwords, customer data) in a message body: notifications land on phones, lockscreens and possibly history.
- `/` in a topic = path segments, fine; spaces/case matter (`MyTopic` ≠ `mytopic`).
- ntfy.sh caches messages 12h by default; a new subscriber immediately receives the cache.

## Publish

```bash
# minimal
curl -d "Backup finished" ntfy.sh/mytopic

# full: body = message, headers = metadata
curl ntfy.sh/mytopic \
  -H "Title: Backup failed" \
  -H "Priority: high" \
  -H "Tags: warning,floppy_disk" \
  -H "Click: https://grafana.example/d/backup" \
  -d "exit 1 after 3 retries"

# JSON (batch, multiple messages, or fields ntfy doesn't expose as headers)
curl -H "Content-Type: application/json" \
  -d '{"topic":"mytopic","title":"Deploy","message":"v1.2.3 live","priority":4,"tags":["rocket"]}' \
  ntfy.sh
```

Headers: `Title`, `Priority`, `Tags` (comma list, emoji shortcodes), `Click`, `Attach` (URL), `Markdown: yes`, `Delay` (`30m`, `tomorrow 9am`), `Email`, `Cache: no`, `Firebase: no`.

Priority (`Priority: <name|1-5>`): `1 min`, `2 low`, `3 default`, `4 high`, `5 max` (`urgent` = 5, bypasses Do-Not-Disturb).

Auth: `-H "Authorization: Bearer tk_XXXXXXXX"` or `-u user:pass`. HTTP codes: `200` ok, `400` bad request, `401/403` auth/topic denied, `429` rate limited (ntfy.sh free tier), `507` over message size.

Python (no SDK needed):

```python
import requests

def notify(msg, topic="mytopic", **headers):
    # shortcut: no retry/backoff: call again or queue if the alert must not be lost
    requests.post(f"https://ntfy.sh/{topic}", data=msg.encode(),
                  headers={"Title": "job failed", "Priority": "4", **headers}, timeout=10)
```

Node: `await fetch("https://ntfy.sh/mytopic", {method:"POST", body:"msg", headers:{Title:"x"}})`.

## Tags & emoji

Tags are ntfy's emoji channel: a tag matching a short code from <https://docs.ntfy.sh/emojis/> is rendered as that emoji, anything else shows as a plain text chip (still useful: hostnames, script names). Header aliases: `X-Tags`, `Tags`, `tag`, `ta`. Comma-separated: `-H "Tags: rotating_light,mailsrv13"` → 🚨 mailsrv13.

Use the **short code, not the emoji itself**: ntfy accepts UTF-8 in headers but several HTTP clients and languages mangle non-ASCII, so a pasted 🚨 arrives as `?`. Short codes travel as ASCII. If you must send raw non-ASCII, RFC 2047-encode it (`=?UTF-8?B?8J+HqfCfh6o=?=`).

Codes worth memorising:

| tag | emoji | tag | emoji | tag | emoji |
|---|---|---|---|---|---|
| `white_check_mark` | ✅ ok | `warning` | ⚠️ warn | `rotating_light` | 🚨 alert |
| `x` | ❌ fail | `boom` | 💥 crash | `skull` | 💀 dead |
| `rocket` | 🚀 deploy | `tada` | 🎉 done | `sparkles` | ✨ new |
| `floppy_disk` | 💾 backup | `chart_with_upwards_trend` | 📈 up | `chart_with_downwards_trend` | 📉 down |
| `hourglass` | ⏳ queued | `fire` | 🔥 hot | `mag` | 🔍 inspect |
| `loudspeaker` | 📢 announce | `no_entry_sign` | 🚫 blocked | `heavy_check_mark` | ✔️ pass |

Full list: <https://docs.ntfy.sh/emojis/>: or just pick the obvious one; a wrong guess degrades to a text chip, not an error.

## Markdown

Off by default. Enable with `Markdown: yes` (aliases `X-Markdown`, `md`; values `yes`/`true`/`1`), or `Content-Type: text/markdown`, or `"markdown": true` in JSON. Supported: bold, italic, links, images, inline code, fenced code blocks, headings, ordered/bullet lists, blockquotes, horizontal rules.

Ops alerts should almost always use it: a multi-line failure reads as a wall otherwise:

```bash
curl https://ntfy.sh/mytopic \
  -H "Markdown: yes" \
  -H "Title: backup failed" \
  -H "Priority: high" \
  -H "Tags: rotating_light,floppy_disk" \
  -H "Click: https://grafana.example/d/backup" \
  -d $'**backup failed** on `mailsrv13`\n\n- exit 1 after 3 retries\n- lasted 12m\n\n[logs](https://logs.example/backup)'
```

The server stores the text verbatim; each client renders it (web app, Android, iOS). `raw` subscriptions and `/json` show the source, so never parse markdown back out of a message.

## Subscribe

```bash
curl -sN ntfy.sh/mytopic/json          # one JSON object per line (event: open|keepalive|message)
curl -sN ntfy.sh/mytopic/sse           # server-sent events
curl -sN ntfy.sh/mytopic/raw           # plain messages only
curl -s "ntfy.sh/mytopic/json?poll=1&since=all"   # drain history, exit
curl -s "ntfy.sh/mytopic/json?since=30m&id=<last-id>"  # resume without gaps
```

`-N` (`--no-buffer`) is required: without it curl buffers a stream into nothing when stdout is a file or pipe, and the subscriber looks dead.

Use `.../json?since=all` for "check what happened while we were down"; use `/json` streaming for a daemon. Each message has `id`: persist it and pass `?since=<id>` so restarts don't drop alerts.

## Actions (buttons in the notification)

```bash
curl ntfy.sh/mytopic -H 'Actions: view, Open logs, https://logs.example, clear=true; http, Restart, https://api.example/restart, method=POST, headers.Authorization=Bearer tk_x'
```

`view` opens a URL, `broadcast` re-sends to a local topic, `http` calls an endpoint (one tap = one action; keep `method` GET unless you mean it).

## Deployed instance: pop-os

Runs on `pop-os` (Docker, v2.37.2), public as **`https://ntfy.correa.top`** via a Cloudflare Tunnel.

### Domain and tunnel

| Item | Value |
|---|---|
| Public hostname | `ntfy.correa.top` (proxied) |
| Zone | `correa.top`, DNS on Cloudflare (`chris.ns.cloudflare.com`, `tess.ns.cloudflare.com`) |
| DNS record | auto-created CNAME → `dfac34db-d041-4f4c-9bb7-b2be235470e6.cfargotunnel.com` |
| Tunnel | Cloudflare-managed (dashboard ingress), connector = `cloudflared.service` on pop-os |
| Ingress | `ntfy.correa.top → http://localhost:2586`, everything else → 404 |
| Retired | `ntyf.correa.top`: a typo that was published first and then corrected; do not use |

Changing the hostname means three places at once: the dashboard route, `base-url` in `~/ntfy/server.yml` (+ `docker compose up -d` to reload), and the phone/web app server URL.

| Path | What |
|---|---|
| `~/ntfy/docker-compose.yml` | `ntfy` service, `127.0.0.1:2586 -> 80`, `restart: unless-stopped` |
| `~/ntfy/server.yml` | `base-url: https://ntfy.correa.top`, `auth-default-access: deny-all`, `behind-proxy: true`, `upstream-base-url: https://ntfy.sh` |
| `~/ntfy/cache/` | `cache.db` + attachments |
| `~/ntfy/token` | API token (`tk_...`), chmod 600: **use this in scripts** |
| `~/ntfy/admin-password.txt` | web-login password, chmod 600 |

### Credentials: where they live

Both files sit in `~/ntfy/` on `pop-os` (user `ninecloud`), mode `600`, inside the same directory as the compose stack: never in the repo, never in chat. Read them where they are:

```bash
ssh pop-os 'cat ~/ntfy/token'                # Bearer token for API/scripts
ssh pop-os 'cat ~/ntfy/admin-password.txt'   # web UI / basic auth, user admin
```

After any rotation, rewrite the file in the same step: otherwise the doc lies:

```bash
ssh pop-os 'PW=$(openssl rand -hex 12) && printf "%s\n%s\n" "$PW" "$PW" | docker compose -f ~/ntfy/docker-compose.yml exec -T ntfy ntfy user change-pass admin && printf "%s\n" "$PW" > ~/ntfy/admin-password.txt && chmod 600 ~/ntfy/admin-password.txt'
ssh pop-os 'cd ~/ntfy && docker compose exec -T ntfy ntfy token add admin | grep -o "tk_[A-Za-z0-9]*" > token && chmod 600 token'
```

Smartphone/web access: `https://ntfy.correa.top` (or web login `admin`). Cloudflare Tunnel is a **host** systemd unit (`cloudflared.service`, `--token-file /etc/cloudflared/token`), ingress lives in the Cloudflare dashboard, so the compose holds only `ntfy`.

local and tailnet paths:

```bash
ssh pop-os 'curl -d hi http://127.0.0.1:2586/topic'                     # box itself
ssh -N -L 2586:127.0.0.1:2586 pop-os                                    # then http://localhost:2586
ssh pop-os 'tailscale serve --bg --https=2586 http://127.0.0.1:2586'    # https://pop-os.mule-qilin.ts.net:2586
```

Loopback binding means LAN access (`192.168.100.13:2586`) needs `"2586:80"` plus a ufw allow: avoid it; tailnet covers laptops and phones. Auth is per user/topic, not per source IP: loopback gets no free pass.

With `deny-all`, grant per topic: `docker compose exec ntfy ntfy access <user> "<prefix>-*" read-write`.

Tunnel service URL depends on where cloudflared runs: container in the same compose → `http://ntfy:80`; host service (this setup) → `http://localhost:2586`. Never `https://` for the origin.

## Gotchas

- `ntfy.sh` free tier throttles (~burst + daily limit) and is best-effort: for reliable ops alerts self-host or accept drops.
- Web app and app deep-links both live at the server root; a path-based reverse proxy needs `base-url` set or the UI breaks.
- Attachments need a public URL; `Attach:` takes a link, not a file upload.
- Behind Tailscale, iOS app needs the server URL on the tailnet: Funnel or a public hostname otherwise.
- Always write the scheme: `curl ntfy.example.com/t` means port 80 → 301 with no body. Use `https://`.
- Cloudflare returns **502** for a route whose origin is down, **1033** for a disconnected tunnel, and **NXDOMAIN** for a misspelled hostname. NXDOMAIN therefore means a dashboard typo, not a propagation delay.
- A new hostname later fails in `curl`/browsers with `Could not resolve host` for up to the zone's SOA negative TTL (1800s) even though `dig` already answers: stale local negative cache. Flush: `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder` (macOS), `sudo resolvectl flush-caches` (Linux), or wait.
- Basic auth (`-u user:pass`) works but sends the full account password on every request and into shell history: use the `tk_` bearer token in scripts and rotate the web password if it is ever pasted somewhere.
