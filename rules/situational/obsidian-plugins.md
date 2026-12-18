# Obsidian community plugins (vault: <storage>/Obsidian)

Canonical vault for all coding-agent memory / second-brain work is `<storage>/Obsidian`
(Memory subfolder at `Memory/` holds scoped notes; vault root holds daily notes like `2026-11-22.md`).
`.obsidian/community-plugins.json` is the source of truth for enabled plugins.

## Installed (2026-11-22, verified via manifest + REST)

| id | name | version | notes |
|---|---|---|---|
| `dataview` | Dataview | 0.5.68 | Query engine. Decision 2026-11-22: install **Dataview**, not Datacore (beta). |
| `templater-obsidian` | Templater | 2.27.0 | `Templates/` holds `memory-note.md` + `daily-note.md`; folder location set in `data.json` (`templates_folder: Templates`). |
| `obsidian-tasks-plugin` | Tasks | 8.6.0 | Checklist superset. |
| `calendar` | Calendar | 1.5.10 | `weekStart: locale`, no weekly note yet. |
| `obsidian-local-rest-api` | Local REST API with MCP | 5.5.2 | REST + MCP server (Adam Coddington). This is the 867k-install main plugin. |
| `periodic-notes` | Periodic Notes | 0.0.17 | Daily enabled: format `YYYY-MM-DD`, folder root, template `Templates/daily-note.md`. Weekly/monthly disabled. |

Not installed (intentionally skipped): Excalidraw (visual-only, no agent gain), `MCP REST` by swarogan (3k, unreviewed), `Local REST API Second Brain MCP Extension` and `Local REST API - Periodic Notes` helper variants: add only if you need their narrow bridge.

## Local REST API: the agent interface

`data.json`: `port 27124` (secure, cert-pinned), `insecurePort 27123` but `enableInsecureServer: false`. So **use https://127.0.0.1:27124** with `-k` (self-signed), not http.

ApiKey (from data.json, keep in keychain, never log raw in canvas): `<redacted-local-only>`

Cert/CA are in `data.json` (`crypto.cert`, `caCert`). For `curl`:

```bash
curl -sk -H "Authorization: Bearer $API_KEY" https://127.0.0.1:27124/vault/
curl -sk -H "Authorization: Bearer $API_KEY" https://127.0.0.1:27124/vault/path/to/note.md
curl -sk -X POST -H "Authorization: Bearer $API_KEY" -H "Content-Type: text/markdown" --data-binary "@note.md" https://127.0.0.1:27124/vault/new-note.md
curl -sk -X PATCH -H "Authorization: Bearer $API_KEY" -H "Content-Type: text/markdown" --data-binary "append line" https://127.0.0.1:27124/vault/note.md
curl -sk -X DELETE -H "Authorization: Bearer $API_KEY" https://127.0.0.1:27124/vault/note.md
```

If `enableInsecureServer` is later toggled on, `http://127.0.0.1:27123` works without `-k`. Until then, insecure port returns empty: not a bug.

MCP is bundled in this plugin (5.5.2). No separate `*mcp*` plugin dir expected.

Vault fs fallback still works (`<storage>/Obsidian/*.md`) but prefer REST so Obsidian re-indexes and link-updates fire.

`obsidian` CLI (`Obsidian.com` wrapper) is **not** on PATH on this host: use REST or direct file writes instead. Do not install npm `obsidian-cli` (unrelated).

## Agent usage per plugin

**Dataview**: emit ` ```dataview ` blocks. Examples:
```dataview
TABLE file.mtime as modified, tags FROM "Memory" WHERE contains(tags, "#project") SORT file.mtime DESC LIMIT 20
LIST FROM #task WHERE !completed
TASK FROM "Memory" WHERE !completed GROUP BY file.link
```
Agent reads via REST/file, Obsidian renders. No Datacore SQL (`SELECT`): that is a different plugin.

**Tasks**: use Tasks-compatible checklist syntax so the plugin indexes it:
```markdown
- [ ] Do thing #task ⏰ 2026-11-30 📅 2026-11-28
- [x] Done thing ✅ 2026-11-22
```
Query via Dataview `TASK` or Tasks search. Don't reinvent task storage.

**Templater**: templates are `<% tp.file.title %>`, `<% tp.date.now("YYYY-MM-DD") %>`, `<% tp.file.creation_date() %>`. On first templated note, ensure folder `Templates/` exists and set `Settings → Templater → Template folder location`. Prefer `REST POST` with rendered content over `eval` for bulk creates.

**Calendar**: reads daily notes at vault root (`YYYY-MM-DD.md`). Verified `calendar/data.json` (`weekStart: locale`); daily `2026-12-07.md` at root lights up dots.

**Periodic Notes**: complements Calendar. Defaults create `daily → root/YYYY-MM-DD.md`, weekly/monthly disabled (`showWeeklyNote: false`). If you need weekly notes, set format/folder in Settings → Periodic Notes first, then agent can create `Weekly/YYYY-WW.md` etc.

## Verification (run after any plugin change)

```bash
cat <storage>/Obsidian/.obsidian/community-plugins.json
ls -1 <storage>/Obsidian/.obsidian/plugins/
# REST liveness (must return {"files": [...]})
curl -sk -H "Authorization: Bearer $API_KEY" https://127.0.0.1:27124/vault/ | python3 -m json.tool
# Dataview/Tasks render check: create a note with a dataview block + a task, open Obsidian Reading view
```

Add new plugins to the table above and keep `community-plugins.json` in sync with what you claim.

## Security

ApiKey + privateKey are in `data.json` on disk: don't commit, don't echo in screenshots. The secure server uses a self-signed cert; `-k` is expected. If you expose beyond 127.0.0.1, re-evaluate.
