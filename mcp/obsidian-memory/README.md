# obsidian-memory MCP server

Zero-dependency Node MCP stdio server. Gives OpenCode a persistent memory stored as
markdown notes in an Obsidian vault at `/Volumes/PANDORA/Obsidian/Memory`.

## Tools

- `memory_remember({ topic, text, summary?, tags? })` — append a dated entry to a
  topic note (create it if absent). The topic slug is lowercase letters/digits/hyphens.
- `memory_recall({ query, limit? })` — literal, case-insensitive search across notes.
- `memory_list()` — list notes with summary, tags and updated date.
- `memory_get({ note })` — read one note by slug.
- `memory_forget({ note, confirm })` — delete one note. `confirm` must equal the slug.

## Design notes

- No index file: `memory_list` derives summaries from note frontmatter on demand.
- Vault is resolved lazily; if the external drive is unmounted, tools return
  `isError: true` instead of killing the server.
- All request handlers are serialized through one promise chain; note writes are
  temp-file → fsync → rename.
- `memory_recall` invokes ripgrep with an argv array and `--fixed-strings --`;
  the query is never interpreted by a shell.
- Only files with `type: memory` frontmatter count as notes. `README.md` is ignored
  and cannot be deleted through the tools.
