---
name: security
description: AppSec: OWASP Top 10, authz, injection, secrets, crypto, supply chain. Use for security reviews and hardening.
compatibility: coding-agent
---

# AppSec

OWASP Top 10 (2025), trust-boundary model, least privilege.

## Quick patterns

Authz + injection guard:

```python
# FastAPI: authz before action
if not policy.can(user, "create", Item): raise HTTPException(403)
# SQL: always param-bind, never interpolate
cur.execute("SELECT * FROM items WHERE id=%s", (item_id,))
```

Secrets:

```bash
# never commit .env; scan
gitleaks detect --source . && trufflehog filesystem .
# rotate via env, mask in logs
```

Crypto:

```python
import secrets, hashlib
token = secrets.token_urlsafe(32)  # CSPRNG
# compare with hmac.compare_digest(a,b): not ==
```

## Pitfalls

- Injection (SQL/shell/template/XSS/path) from interpolated user input: param-bind / escape / allowlist.
- IDOR / missing authz: check on every handler, test negative case.
- Hardcoded secrets, JWT `alg:none`/no `exp`/`aud`, `pickle`/`yaml` unsafe deserialization, `eval`.
- Broad CORS/RLS, unpinned deps: pin + `npm audit`/`pip audit`/`composer audit`/`cargo audit`.
