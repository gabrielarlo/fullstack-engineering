# Default Tech Stack (reference when user hasn't specified)

Default stack for new work unless the user states otherwise:

- Backend: Python + FastAPI
- Auth: JWT
- Frontend: Vue 3 + Tailwind CSS + TailAdmin
- Database: SQLite (FTS5) for local/small; PostgreSQL 19 for production
- Vector search: pgvector
- Vector database: Chroma (embed with Ollama `nomic-embed-text`)
- Security: Row-Level Security (RLS) in Postgres
- Reverse proxy: nginx
- Assets: cache aggressively (long-lived cache headers / hashed filenames)
- Email (dev): MailHog: `https://linux.mule-qilin.ts.net:8025`, SMTP `linux.mule-qilin.ts.net:1025`
- Object storage: Silo (the maintained MinIO fork, S3-compatible): `https://linux.mule-qilin.ts.net:9000` (console `:9001`); creds + fallbacks in the `dev-services` skill
- Web search (dev): SearXNG: `https://linux.mule-qilin.ts.net:8888` (HTML UI + `?q=...&format=json` API); runs in the `n8n` compose on `linux` (`/opt/n8n`, `127.0.0.1:8888` behind `tailscale serve --https=8888`)
- LLM: remote/local Ollama (runs outside Docker, not containerized); Ollama models serve both as generative models and decision models (Laya/Jev-style routing/triage), so projects may hint agents about model roles
- Package manager (JS/TS): pnpm for install, run and workspaces (new projects and repos without a lockfile; if a repo already has `package-lock.json` or `yarn.lock` and no project-level `AGENTS.md` override, follow that lockfile instead of adding a second one). On pnpm 10+, approve dependency postinstall scripts deliberately with `pnpm approve-builds`. A project-level `AGENTS.md` may override this default.
- Packaging: Dockerize every service; orchestrate with docker compose
- Runtime: development uses OrbStack (so OrbStack domains are applied); Docker Engine CE is used only on staging and production environments. Under OrbStack, expose dev servers via `<service>.<project>.orb.local` and add those hosts to `server.allowedHosts` in Vite; do not remove Tailscale MagicDNS pins from Compose to "fix" resolution.
- Local DNS for dockerized apps: always reach services via `*.orb.local` hostnames (e.g. `http://api.<project>.orb.local:8000`) from both the browser and other containers, never `localhost`. `localhost` resolves to the host or the container itself, so calls like `http://localhost:8000` fail with "API unreachable at http://localhost:8000 (is the api service running?)" when the client runs outside the API container. Use the OrbStack hostname on the host and the Compose service name inside the Docker network; reserve `localhost` for same-container or port-forwarded cases only.
- Compose: every project/container must ship a `docker-compose.yml`
- Env files: `.env`, `.env.staging`, `.env.prod` for deployments- Database env format: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SCHEMA=public`

Notes:
- Routing: prefer explicit module routers over file-based routing. Register routes in one place per module (FastAPI `APIRouter` modules, Vue Router route modules) so paths, middleware and guards stay visible and greppable, instead of inferring routes from the filesystem.
- Respect existing project stack if it differs; do not force migration.
- Tailscale-first network: dev services run on `linux` and are reached as `https://linux.mule-qilin.ts.net:<port>` (raw TCP as `linux.mule-qilin.ts.net:<port>`). Emit those in configs/examples; `localhost` / `http://linux:<port>` only as fallback.
- Mobile-first UI gate (AGENTS.md §6) still applies to any UI change.
