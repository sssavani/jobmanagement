# Job Management Backend — Setup

## Prerequisites

- Node.js 20+
- MySQL 8+
- Redis 6+ (optional; email queue degrades gracefully without it)

## Install

```bash
cd Backend
npm install
```

## Environment

Copy `.env.example` to `.env` and adjust:

| Variable | Purpose |
|----------|---------|
| `DB_*` | MySQL connection |
| `DB_SYNC=true` | Auto-create schema in dev (disable in production) |
| `JWT_*` | Access/refresh secrets and TTL |
| `SEED_ADMIN_*` | Default super admin created on first boot |
| `STORAGE_LOCAL_PATH` | Upload directory (default `./uploads`) |
| `CORS_ORIGIN` | Frontend origin(s), comma-separated |

Create the database:

```sql
CREATE DATABASE job_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Run

```bash
# development
npm run start:dev

# production build
npm run build
npm run start:prod
```

- API base: `http://localhost:3001/api/v1`
- Swagger: `http://localhost:3001/api/docs`

Default login (after seed): username `superadmin`, password from `SEED_ADMIN_PASSWORD` (default `Admin@12345`).

## Migrations (optional)

With `DB_SYNC=true`, schema sync is enough for local dev. For migrations:

```bash
npm run migration:generate -- src/database/migrations/InitialSchema
npm run migration:run
```

Ensure compiled entities path matches `src/database/data-source.ts` when running against `dist`.

## Manual checks

1. MySQL running and credentials match `.env`.
2. Set `DB_SYNC=true` on first run if you are not using migrations.
3. Redis: start only if you plan to add BullMQ email workers later; the app starts without it.