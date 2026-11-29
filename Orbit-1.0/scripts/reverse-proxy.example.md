# Reverse proxy examples

Set in `/srv/orbit/.env`: `ORBIT_BIND=127.0.0.1`, `ORBIT_TRUST_PROXY=true`, `ORBIT_SITE_URL=https://orbit.example.com`,
then `sudo docker compose up -d`.

## Caddy (automatic HTTPS)

```caddy
orbit.example.com {
    encode zstd gzip
    request_body {
        max_size 160MB
    }
    reverse_proxy 127.0.0.1:8095
}
```

## Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name orbit.example.com;
    # ssl_certificate / ssl_certificate_key …

    client_max_body_size 160m;   # product video uploads

    location / {
        proxy_pass http://127.0.0.1:8095;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Traefik (Docker)

Add a `docker-compose.override.yml` in `/srv/orbit` that attaches `orbit-web` to your Traefik network and sets the
router labels. Updates never overwrite this file.
