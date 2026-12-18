---
name: env-config
description: Env files and configuration: .env, .env.staging, .env.prod, DB_HOST/DB_PORT/DB_NAME/DB_USERNAME/DB_PASSWORD/DB_SCHEMA, secrets handling. Use for app configuration and environment setup.
compatibility: coding-agent
---

# Env config

## Convention

Files: `.env`, `.env.staging`, `.env.prod`.

Database env format:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=app
DB_USERNAME=app
DB_PASSWORD=secret
DB_SCHEMA=public
```

Load with python-dotenv / pydantic-settings / Vite `import.meta.env`.

## Pitfalls

- Never commit real secrets; commit `.env.example` only.
- Validate required vars at startup; fail fast.
- Use different files per environment; don't overwrite prod with dev.
- Redact secrets in logs.
- Prefer platform secret managers in production.
