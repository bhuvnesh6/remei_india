# VPS deployment

Uses the existing `remei-db` PostgreSQL 17 container on `remei-network`. Nothing here creates, deletes or resets that container or its `remei_pgdata` volume. Run commands from the repository root.

## 1. Check what is already there
```bash
docker network inspect remei-network
docker ps
docker exec remei-db psql -U remei_user -d remei -c '\dt'
```
The first migration expects an **empty** `public` schema. If `\dt` lists tables, stop: back up and find out what they are first.

## 2. Configure
```bash
cp .env.example .env
openssl rand -base64 48        # use as AUTH_SECRET
nano .env                      # DATABASE_URL password, AUTH_SECRET, APP_URL
chmod 600 .env
```
`AUTH_SECRET` encrypts ID and bank numbers. Store a copy somewhere safe; do not change it later.

## 3. Build, migrate, start
```bash
docker compose build
docker compose run --rm --no-deps remei-app sh -c 'cd /app/backend && npx prisma migrate deploy'
docker compose up -d
docker compose logs -f remei-app
```
Migrations never run automatically on restart. The build downloads Prisma engines from `binaries.prisma.sh`, so the VPS needs access to it.

## 4. Create the first admin
Interactive (the password is visible while typing and must be changed at first sign-in):
```bash
docker compose exec remei-app sh -c 'cd /app/backend && node dist/prisma/bootstrap.js'
```
To let this admin also add locations later, put `-e BOOTSTRAP_PLATFORM_ADMIN=true` after `exec`.

Roles, permissions and the Remei India location are created by the command above. To re-run only that seed (repeatable, no users or sample data):
```bash
docker compose exec remei-app sh -c 'cd /app/backend && node dist/prisma/seed.js'
```

## 5. Nginx Proxy Manager
The app publishes no host port. Attach the proxy to the network once:
```bash
docker network connect remei-network <nginx-proxy-manager-container>
```
If the proxy is managed by Compose, add `remei-network` as an external network in its file so this survives recreation.
Add a Proxy Host: scheme `http`, forward host `remei-app`, port `3000`, request an SSL certificate and force SSL.
Sign-in requires HTTPS when `APP_URL` starts with `https://`.

If the proxy cannot join the network, add `ports: ["127.0.0.1:3000:3000"]` to the service and forward to the host.

## 6. Operations
```bash
docker compose logs -f remei-app
docker compose restart remei-app
docker inspect --format '{{.State.Health.Status}}' remei-app
docker compose exec remei-app node -e "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>r.text()).then(console.log)"
```

## 7. Update
Back up first (section 8). Keep the current image for rollback.
```bash
docker tag remei-app:latest remei-app:previous
git pull
docker compose build
docker compose run --rm --no-deps remei-app sh -c 'cd /app/backend && npx prisma migrate deploy'
docker compose up -d
```

## 8. Back up
```bash
mkdir -p ~/backups && chmod 700 ~/backups
docker exec remei-db pg_dump -U remei_user -Fc remei > ~/backups/remei-$(date +%F).dump
docker run --rm -v remei_uploads:/data:ro -v ~/backups:/out debian:bookworm-slim tar czf /out/uploads-$(date +%F).tgz -C /data .
```
Keep copies off the server, together with `.env`.

## 9. Restore into a separate test database
```bash
docker exec remei-db createdb -U remei_user remei_restore_test
docker exec -i remei-db pg_restore -U remei_user -d remei_restore_test --no-owner < ~/backups/remei-YYYY-MM-DD.dump
docker exec remei-db psql -U remei_user -d remei_restore_test -c 'select count(*) from farmers'
```

## 10. Roll back the application
```bash
APP_VERSION=previous docker compose up -d --no-build
```
This rolls back code only. Migrations are not reversed; if the old code cannot run on the new schema, restore the pre-update backup into a new database and point `DATABASE_URL` at it.

## Build-time and runtime variables
| When | Variables |
|---|---|
| Build | `BACKEND_INTERNAL_URL` (optional, default `http://127.0.0.1:4000`, passed as `--build-arg`) |
| Runtime | everything else in `.env.example` |

No secrets are needed at build time and none are exposed to the browser.
