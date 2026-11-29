# Orbit database

- Engine: **PostgreSQL 16** (container `orbit-db`, data in Docker volume `orbit_db`).
- Schema: [`web/prisma/schema.prisma`](../web/prisma/schema.prisma) — users and sessions, catalogue, configurator options,
  carts, orders/invoices/refunds/returns, quotes, waitlists, support, CMS content, settings, audit log, statistics.
- Migrations: [`web/prisma/migrations/`](../web/prisma/migrations) — applied automatically by `install.sh` and `update.sh`
  (`prisma migrate deploy`). Never edit an applied migration; add a new one with `npx prisma migrate dev --name …`.
- Initial data: [`web/prisma/seed-data.mjs`](../web/prisma/seed-data.mjs) and [`seed.mjs`](../web/prisma/seed.mjs).
  The seed is idempotent and only inserts missing records — it never overwrites changes made in the Admin Center.
- Money is stored as integer cents; catalogue prices are gross (incl. the base VAT rate, default 21 %).
- Back-ups: `backup.sh` (pg_dump custom format + uploads + .env) and `restore.sh` — see the main README.

Direct access (read-only queries, troubleshooting):

```bash
sudo docker exec -it orbit-db psql -U orbit -d orbit
```
