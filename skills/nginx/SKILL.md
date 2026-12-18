---
name: nginx
description: nginx reverse proxy: upstreams, proxy_pass, static asset caching, gzip, TLS, Docker. Use for reverse proxy and web server configuration.
compatibility: coding-agent
---

# nginx

## Quick patterns

Reverse proxy:

```nginx
upstream app { server 127.0.0.1:8000; }
server {
  listen 80;
  location /api/ { proxy_pass http://app; proxy_set_header Host $host; }
  location / { root /var/www; try_files $uri /index.html; }
}
```

Long-lived asset cache:

```nginx
location ~* \.(js|css|png|jpg|svg|woff2)$ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}
```

Gzip:

```nginx
gzip on;
gzip_types text/plain text/css application/json application/javascript;
```

## Pitfalls

- Hash filenames for cached assets; otherwise bust caches manually.
- Set `proxy_read_timeout` for slow endpoints.
- Terminate TLS at nginx; don't expose app ports.
- Test config with `nginx -t` before reload.
- In Docker, use service names as upstream hosts.
