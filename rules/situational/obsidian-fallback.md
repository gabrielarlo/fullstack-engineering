# Obsidian Write Fallback (REST down)

Scope: any task that must read or write the canonical vault at `<storage>/Obsidian`, when the Local REST API plugin is unreachable (Obsidian app closed, `curl` returns `000`/connection refused on `https://127.0.0.1:27124`). Complements `rules/situational/obsidian-plugins.md`, which stays the source of truth for plugin config and the REST interface itself.

## Protocol (in order)

1. **Try REST first** (preferred, so Obsidian re-indexes and link-updates fire):
   `curl -sk -H "Authorization: Bearer $API_KEY" https://127.0.0.1:27124/vault/<path>`
   Key lives in the Local REST API plugin `data.json`; see `rules/situational/obsidian-plugins.md`. Insecure port 27123 is disabled: a `000` there is expected, not a bug.
2. **REST down (app closed): fall back to direct file access on the vault directory.**
   - Write with the native `write`/`edit` tools (or any filesystem tool); the vault is a plain folder on disk.
   - New note: `<storage>/Obsidian/<subfolder>/<name>.md`; memory notes go under `Memory/`.
   - Read: read the file directly; do not conclude "vault missing" from REST failing.
   - `PATCH`-style append: read the file, then `edit` (append at end) or rewrite via `write`.
3. **Never launch the Obsidian app on your own initiative** to make REST work; ask the user first.
4. **Re-verify when REST returns**: once Obsidian is running again, `GET` the written path over REST and confirm the served bytes match the file (byte count or hash). Until then, on-disk validation (JSON parses, content present) is the accepted check.
5. **Tell the user**: any note written via fallback is safe on disk but invisible to Obsidian features (Dataview, Tasks, backlink updates, canvas rendering) until the app next opens.

## Fallback caveats

- Obsidian does not watch the folder while closed: no re-index, no link renaming, no plugin hooks until it opens.
- JSON Canvas files must be written with a real serializer and validated (unique ids, resolving edges, no em dashes) since nothing else will check them.
- Do not delete vault files without explicit user approval, in any mode.

## Verified example (2026-11-26)

Direct writes made while Obsidian was closed (`Memory/ports-strict-allocation.md`, `Memory/global-guidelines-governance.canvas`) were later served by REST byte-identical (19,859 bytes) once the app opened; the canvas parsed with 50 nodes and valid edges. The fallback is proven lossless for plain notes and canvas JSON.

This is a global guideline; changing it requires syncing the governance canvas per `rules/guidelines-canvas-sync.md`.
