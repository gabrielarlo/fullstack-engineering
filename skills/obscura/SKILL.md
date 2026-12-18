---
name: obscura
description: Headless browser engine in Rust that speaks the Chrome DevTools Protocol, a lightweight drop-in for headless Chrome under Puppeteer and Playwright. Use when the user mentions Obscura, wants CDP automation without Chromium, needs a low-memory headless browser for scraping or agents, or is wiring Playwright MCP to a CDP endpoint.
---

# Obscura

Open-source headless browser engine written in Rust (V8 for JavaScript), built for web scraping and AI agent automation. It exposes a Chrome DevTools Protocol (CDP) server, so existing Puppeteer and Playwright clients can drive it as a drop-in replacement for headless Chrome.

- Repo: `github.com/h4ckf0r0day/obscura`
- Site: `obscura.sh`
- License: Apache-2.0

## Why use it

- Roughly 30 to 35 MB RAM per instance versus 200+ MB for headless Chrome.
- Fast startup (tens of ms) and fast page loads.
- Single binary, no Chrome, no Node.js runtime needed for the browser itself.
- Optional stealth mode: consistent fingerprint, and in the stealth build TLS impersonation plus tracker blocking.

## Install

Download a release from GitHub (`v0.2.x`). Pick the asset for the platform, e.g. `obscura-aarch64-macos.tar.gz` or `obscura-x86_64-linux.tar.gz`, and extract both binaries:

```bash
tar -xzf obscura-aarch64-macos.tar.gz -C ~/.local/bin obscura obscura-worker
chmod +x ~/.local/bin/obscura ~/.local/bin/obscura-worker
obscura --version
```

The render build is needed for screenshots and PDFs. The `-stealth` variants add anti-fingerprinting.

## Run

CDP server (what Playwright connects to):

```bash
obscura serve --host 127.0.0.1 --port 9222 --allow-private-network
```

Verify it is up:

```bash
curl -s http://127.0.0.1:9222/json/version
```

One-shot use:

```bash
obscura fetch https://example.com
obscura scrape https://example.com --help
```

Built-in MCP server (for agents that speak MCP directly):

```bash
obscura mcp                 # stdio
obscura mcp --http --port 3000
```

## Use from Playwright

Point any Playwright-based client at the CDP endpoint instead of launching Chromium:

```bash
npx -y @playwright/mcp --cdp-endpoint http://127.0.0.1:9222
```

In an MCP config:

```json
{"mcp":{"playwright":{"type":"local","command":["npx","-y","@playwright/mcp","--cdp-endpoint","http://127.0.0.1:9222"]}}}
```

Or from Playwright code: `chromium.connectOverCDP('http://127.0.0.1:9222')`.

The CDP server must already be running before the client connects, so run it as a service.

## Run as a service

- macOS: `~/Library/LaunchAgents/com.user.obscura-cdp.plist` with `RunAtLoad` and `KeepAlive`, `ProgramArguments` = the `obscura` binary, `serve`, host/port flags. Verify with `launchctl print gui/$(id -u)/com.user.obscura-cdp`.
- Linux: a systemd unit such as `obscura-cdp.service` (`ExecStart=/root/.local/bin/obscura serve --host 127.0.0.1 --port 9222 --allow-private-network`, `Restart=always`), then `systemctl enable --now obscura-cdp`.

Name the service after its function, not the interpreter.

## Flags that matter

- `--allow-private-network`: required to reach `localhost` or RFC1918 addresses. Blocked by default (SSRF protection).
- `--allow-file-access`: lets CDP clients open `file://` URLs. Off by default; enable only for trusted local testing.
- `--stealth`: consistent fingerprint; in the stealth build, TLS impersonation and tracker blocking.
- `--obey-robots`: respect robots.txt for fetch and scrape.
- `--proxy`, `--user-agent`: route or identify requests.
- `--workers N`, `--max-connections N`: concurrency limits. Each CDP connection runs its own V8 isolate.
- `--storage-dir`: persistent profile storage.

## Limits

- It implements a subset of CDP. Core navigation, DOM, forms, screenshots and console usually work; iframes, downloads, network interception and video are the likely gaps. Test a feature before relying on it.
- Stealth reduces automation signals but does not beat IP reputation or behavioural blocking.
- No visible UI: it is headless only.
- The project is young; check the release notes before assuming a flag exists.

## Verify before claiming done

Run a real navigation through the client and confirm the page title or content, not just that the process started:

```bash
curl -s http://127.0.0.1:9222/json/version
```

Then drive one page (Playwright `browser_navigate` or `connectOverCDP`) and assert the returned URL and title.
