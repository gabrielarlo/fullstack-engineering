---
name: sqlite-fts5
description: SQLite FTS5 full-text search: virtual tables, MATCH queries (phrases, NEAR, boolean), bm25 ranking, snippet/highlight, tokenizers, external content tables with triggers, rebuild/optimize, and safety/performance notes. Use when implementing or debugging SQLite full-text search.
compatibility: coding-agent
---

# SQLite FTS5

FTS5 is available when SQLite is compiled with `ENABLE_FTS5` (most builds; check `PRAGMA compile_options`). Trigram tokenizer requires SQLite ≥3.34.

## Quick patterns

Create an indexed table:

```sql
CREATE VIRTUAL TABLE docs USING fts5(title, body, tokenize='porter unicode61');
INSERT INTO docs(title, body) VALUES ('hello world', 'the quick brown fox');
```

Search (implicit AND across terms; phrase with quotes; `OR`/`NOT`):

```sql
SELECT rowid, title FROM docs WHERE docs MATCH 'quick AND fox';
SELECT rowid FROM docs WHERE docs MATCH '"quick brown"';
SELECT rowid FROM docs WHERE docs MATCH 'quick OR fox';
SELECT rowid FROM docs WHERE docs MATCH 'fox NOT quick';
SELECT rowid FROM docs WHERE docs MATCH 'NEAR(quick fox, 5)';   -- within 5 tokens
```

Column filter and prefix:

```sql
SELECT rowid FROM docs WHERE docs MATCH 'title:hello';
SELECT rowid FROM docs WHERE docs MATCH 'qui*';                -- prefix query
```

Ranking (bm25 returns negative scores; sort ASC for best first):

```sql
SELECT rowid, bm25(docs) AS score
FROM docs WHERE docs MATCH 'quick fox'
ORDER BY score ASC;
-- weights per column: bm25(docs, 10.0, 1.0)
```

Snippets/highlight (requires `detail=full`, the default):

```sql
SELECT snippet(docs, 1, '<b>', '</b>', '…', 10) AS s,
       highlight(docs, 0, '<mark>', '</mark>') AS h
FROM docs WHERE docs MATCH 'quick';
-- snippet(tbl, colIndex, openTag, closeTag, ellipsis, tokenCount)
```

## Tokenizers

- `unicode61` (default): case-folding, diacritic stripping, separators.
- `porter`: stemming on top of unicode61.
- `trigram`: substring matching, good for CJK/short tokens; SQLite ≥3.34.
- `ascii`: ASCII-only.

```sql
CREATE VIRTUAL TABLE t USING fts5(x, tokenize='trigram');
```

## Design options (set at CREATE time)

- `detail=full|column|none`: `none` disables phrase/NEAR/snippet; smaller/faster.
- `columnsize=0`: skip per-column token counts (saves space; breaks some ranking helpers).
- `prefix='2 3'`: add prefix indexes for faster prefix queries.
- `UNINDEXED` columns: stored but not searchable: `CREATE VIRTUAL TABLE t USING fts5(a, b UNINDEXED)`.
- `content='external_table'`, `content_rowid='id'`: external content table.

## External content tables

Keep FTS in sync with a base table via triggers:

```sql
CREATE TABLE articles(id INTEGER PRIMARY KEY, title TEXT, body TEXT);
CREATE VIRTUAL TABLE articles_fts USING fts5(title, body, content='articles', content_rowid='id');

CREATE TRIGGER articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;
CREATE TRIGGER articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, title, body) VALUES ('delete', old.id, old.title, old.body);
END;
CREATE TRIGGER articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, title, body) VALUES ('delete', old.id, old.title, old.body);
  INSERT INTO articles_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;
```

Maintenance (run after bulk changes or to repair):

```sql
INSERT INTO articles_fts(articles_fts) VALUES ('rebuild');   -- rebuild from content table
INSERT INTO articles_fts(articles_fts) VALUES ('optimize');  -- merge segments
INSERT INTO articles_fts(articles_fts) VALUES ('merge', 500);-- merge up to 500 segments
```

## Pitfalls & safety

- Treat user input as data, not FTS syntax: a raw `MATCH ?` bind is safest; if you must build expressions, quote/escape or strip FTS operators to avoid injection and syntax errors.
- `bm25` scores are negative; `ORDER BY score ASC` (or `ORDER BY rank`).
- External-content indexes go stale without triggers; run `'rebuild'` after fixing.
- `detail=none` breaks `snippet`, `highlight`, phrase and NEAR queries.
- Prefix queries (`qui*`) can be slow without `prefix=` indexes.
- Dropping the base table leaves a dangling FTS table; drop both.

## Reference

Exhaustive syntax: https://www.sqlite.org/fts5.html
