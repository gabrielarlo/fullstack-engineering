---
name: docker
description: Docker and Docker Compose operations: build, up/down, logs, restart, context. Use when changes touch Dockerfiles, docker-compose*.yml, container configs, or when services need rebuilding to reflect code edits.
compatibility: coding-agent
---

## Objective
Run the smallest correct Docker/Compose action after local edits, with minimal tokens and no unnecessary container churn.

## When to use
- Editing a `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `docker-compose.*.yml`, or container entrypoint/config that affects an image.
- Changing code served by a containerized service and the runtime needs the new image.
- Need to inspect logs, restart, or rebuild a single service.

## Safety
- Never run destructive commands (`docker system prune -a`, `docker volume prune`, `rm -rf`) unless explicitly asked.
- Only touch containers/networks/volumes relevant to the task. Prefer rebuilding a single service over `down` of everything.
- If a command would affect other projects/services, stop and ask.
- Do not log secrets (env files, tokens). Redact if showing output.

## Workflow
1. **Detect**: check for `docker-compose.yml`, `compose.yml`, `Dockerfile`, `docker/`. Use `docker compose config` to verify before starting.
2. **Build+up after edits**: when local changes require the container to reflect them, run `docker compose up --build -d <service>` for affected services. If multiple, rebuild only what changed.
3. **Observe**: `docker compose logs --tail=50 <service>` on failure/startup. Don't dump full logs.
4. **Iterate**: if rebuild fails, fix and retry once with corrected context; escalate if it fails twice.
5. **Stop/clean**: `docker compose down` only if explicitly requested or to unblock a clean rebuild of a broken state.

## Notes
- Prefer `docker compose` (v2) over `docker-compose` (v1). Use the plugin if available.
- Volume-mounted source: sometimes restart is enough; rebuilding is only needed when the image itself changes (deps, Dockerfile, base image).
- `--build -d` is the default way to apply updated changes without blocking the shell.
- Port allocation: before adding/changing any `ports:` entry, follow `rules/situational/docker-ports.md` (check running + stopped containers via `docker ps -a --filter publish=<port>`, repo `ports:`, and host listener). Never reuse `11434`/`11435`.
