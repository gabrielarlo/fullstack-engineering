---
name: postgresql
description: PostgreSQL 19 (default for production): use its highlights efficiently:
- REPACK CONCURRENTLY for online table maintenance instead of VACUUM FULL/pg_repack.
- pg_plan_advice for query plan control and plan regression testing.
- Parallel autovacuum on large/partitioned tables.
- Dynamic wal_level=logical (no restart) for logical replication; sync sequences.
- WAIT FOR LSN for read-your-writes on standbys.
- LZ4 default TOAST compression, JIT off by default, radix sort.

compatibility: coding-agent
---

# PostgreSQL

## Quick patterns

Connect (asyncpg):

```python
import asyncpg
conn = await asyncpg.connect("postgresql://user:pass@host:5432/db")
```

RLS:

```sql
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
CREATE POLICY items_owner ON items
  USING (owner_id = current_setting('app.user_id')::int);
```

pgvector:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE docs (id bigserial, embedding vector(768));
CREATE INDEX ON docs USING hnsw (embedding vector_cosine_ops);
SELECT id FROM docs ORDER BY embedding <=> $1 LIMIT 5;
```

## Pitfalls

- Set `app.user_id` (or JWT claim) before queries when using RLS; superusers bypass RLS.
- Use migrations (Alembic) instead of ad-hoc DDL.
- Index foreign keys and filter columns; avoid sequential scans on large tables.
- Use connection pooling; don't open per-request connections in prod.
- Match embedding dimensions to the model (e.g., nomic-embed-text = 768).
