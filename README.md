# remei-platform

Multi-location agricultural management platform. First location: Remei India.

- `frontend/` Next.js (App Router), Tailwind, TanStack Query, React Hook Form, Zod, Recharts
- `backend/` Express, TypeScript, Prisma, PostgreSQL 17, REST under `/api/v1`
- `docker/` single application image (web + API)
- Docs: [deployment](docs/deployment.md), [database](docs/database-design.md), [permissions](docs/permissions.md), [API](docs/api.md)

## Local development
Use a **separate development database**, never the production one.
```bash
docker run -d --name remei-dev-db -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=remei_dev -p 127.0.0.1:5433:5432 postgres:17
npm install
cp .env.example .env
```
In `.env` set:
```env
NODE_ENV=development
APP_URL=http://localhost:3000
DATABASE_URL=postgresql://postgres:devpass@localhost:5433/remei_dev
AUTH_SECRET=any-local-string-of-at-least-32-characters
UPLOAD_STORAGE_PATH=./uploads
```
Then:
```bash
npm run db:generate
npm run db:migrate:deploy
DEV_SEED_PASSWORD='choose-10-plus-chars' npm run db:seed:dev   # fictional sample data
npm run dev                                                    # http://localhost:3000
```
Sample users: `ceo@`, `ops@`, `mis@`, `production@`, `zonal@`, `officer@dev.invalid`, with the password you chose.

To create a new migration after a schema change: `npm run db:migrate:dev` (development database only).
Cross-location triggers are hand-written SQL: a new location-owned table needs its own `enforce_same_location` trigger in that migration.

## Scripts
`dev`, `build`, `start`, `lint`, `typecheck`, `test`, `db:generate`, `db:migrate:dev`, `db:migrate:deploy`, `db:seed`, `db:seed:dev`, `admin:bootstrap`

`npm run start` runs the built apps outside Docker. Production uses `docker/start.sh`.

## Tests
The tests **wipe** the database they are given.
```bash
docker exec remei-dev-db createdb -U postgres remei_test
DATABASE_URL=postgresql://postgres:devpass@localhost:5433/remei_test npx -w backend prisma migrate deploy
TEST_DATABASE_URL=postgresql://postgres:devpass@localhost:5433/remei_test npm test
```

## How the backend is organised
Record modules declare fields, relations, scope and filters in `backend/src/modules/<module>/resources.ts`.
One engine (`modules/common`) provides validation, data access, routes and audit; `modules/reviews` provides the workflow.
Modules with their own behaviour (auth, users, locations, reviews, sync, dashboard, reports, attachments) have their own routes.
The frontend builds lists and forms from `/api/v1/meta`.

## Adding a location
A platform admin opens **Locations**, adds it, then adds its first admin. Country-specific labels and disabled modules are set in that location's **Settings**. No new database or schema change is needed.

## Known limitations
- The interface is English only; the language setting is stored but not applied.
- Offline: new records only, with the page already open. No offline editing, and the app cannot be loaded without a connection.
- Offline entries sit unencrypted in the browser until synced (ID and bank numbers are never stored).
- Reports are filtered tables with CSV export. FFL, ROC, ICS, TraceNet and DPP formats are not built.
- Farmer photos are uploaded as documents; the photo reference field is filled by hand.
- File storage is local disk (`backend/src/services/storage.ts` is the swap point).
- The UI components are small hand-written shadcn-style components, not the shadcn/ui library.
