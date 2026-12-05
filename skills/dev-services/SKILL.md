---
name: dev-services
description: Dev services: MailHog (dev email) and Silo (S3-compatible object storage, the maintained MinIO fork). Use for local email capture and object storage.
compatibility: opencode
---

# Dev services: MailHog + Silo

## Ready-to-use: pop-os over Tailscale (prefer this)

Already deployed in docker on `pop-os` (tailnet `100.74.179.3`, ssh alias `pop-os`, compose at `/home/ninecloud/dev-services/docker-compose.yml`, `restart: unless-stopped`, volume `dev-services_minio_data`). Endpoints below bind to `127.0.0.1` and are published tailnet-only via `tailscale serve --https`: not funnel, not LAN. SMTP is a raw `tailscale serve --tcp=1025` forwarder (plaintext; `--https` cannot front SMTP).

**Convention:** this network is tailscale-first: emit `https://pop-os.mule-qilin.ts.net:<port>` (or the bare host for raw TCP) in configs, docs and examples. Use `http://pop-os:<port>`, `localhost:<port>` or the compose service name only as a fallback when the client is off-tailnet or already on the host.

| Service | Tailnet URL | Local on pop-os |
|---|---|---|
| MailHog UI | `https://pop-os.mule-qilin.ts.net:8025` | `127.0.0.1:8025` |
| MailHog SMTP | `pop-os:1025` / `100.74.179.3:1025`: raw TCP, **plaintext, no TLS** | `127.0.0.1:1025` |
| Silo S3 API | `https://pop-os.mule-qilin.ts.net:9000` | `127.0.0.1:9000` |
| Silo console | `https://pop-os.mule-qilin.ts.net:9001` | `127.0.0.1:9001` |

Silo creds: user `minioee90a4c0`, password `weApEOW4gWUIac0E6L1j2jviZ258ozdr` (in `/home/ninecloud/dev-services/.env`, chmod 600). Docker host is the pgsty fork under its new name Silo (`pgsty/silo`); the deployed tag is still `pgsty/minio:latest`, and compose identifiers keep the old `minio` names (service `minio`, container `dev-services-minio-1`): do not rename those without a live migration. Upstream `minio/minio` no longer pulls and `dl.min.io` returns 410.

Fallback order when these are unreachable: (1) use the tailnet URLs; (2) `ssh pop-os` and use `127.0.0.1` there, `docker compose -f ~/dev-services/docker-compose.yml up -d` if stopped; (3) local docker (snippets below) on `localhost` ports; (4) in-process fake (MailHog→SMTP debug backend, Silo→moto/S3 mock).

Tear down / re-serve:

```bash
ssh pop-os 'cd ~/dev-services && docker compose down'
ssh pop-os 'tailscale serve --https=8025 off'   # same for 9000, 9001
ssh pop-os 'tailscale serve --tcp=1025 off'
```

## MailHog

**In this network use the tailnet addresses, not `http://pop-os:PORT` or `localhost`.** SMTP `pop-os.mule-qilin.ts.net:1025` (raw TCP: there is no `https://` for SMTP), UI `https://pop-os.mule-qilin.ts.net:8025`.

```python
# SMTP settings for dev (prefer tailnet; use 127.0.0.1:1025 only when the caller runs on pop-os)
SMTP_HOST=pop-os.mule-qilin.ts.net
SMTP_PORT=1025   # plaintext, no STARTTLS
```

Inside the `dev-services` compose network the service name is `mailhog:1025`.

Docker:

```yaml
mailhog:
  image: mailhog/mailhog
  ports: ["1025:1025", "8025:8025"]
```

## Silo

**Prefer the tailnet endpoint:** S3 `https://pop-os.mule-qilin.ts.net:9000`, console `https://pop-os.mule-qilin.ts.net:9001`.

```python
import boto3
s3 = boto3.client("s3", endpoint_url="https://pop-os.mule-qilin.ts.net:9000",
                   aws_access_key_id="minioee90a4c0",
                   aws_secret_access_key="weApEOW4gWUIac0E6L1j2jviZ258ozdr")
s3.create_bucket(Bucket="uploads")
```

Docker:

```yaml
silo:
  image: pgsty/silo   # deployed tag is still pgsty/minio:latest; upstream minio/minio no longer pulls
  command: server /data --console-address ":9001"
  ports: ["9000:9000", "9001:9001"]
  environment:
    MINIO_ROOT_USER: minio
    MINIO_ROOT_PASSWORD: minio123
```

## Pitfalls

- Never use MailHog/Silo defaults in production.
- Use presigned URLs for uploads/downloads; don't proxy large files through app.
- Create buckets on startup or via init container.
- Keep Silo data on a volume.
