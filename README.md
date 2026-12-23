# Expense & Purchase Management System

The project is a TypeScript monorepo for recording expenses, purchases, vendors and related transactions. It includes a React/Vite frontend with CRUD screens and a financial dashboard, an Express/Prisma API, and PostgreSQL migrations. The dashboard loads live database aggregates for expense and purchase totals, payment modes, categories, GST and outstanding balances. Authentication is not included.

## Technology stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts and Lucide React
- **Backend:** Node.js, Express 5 and TypeScript
- **Database:** PostgreSQL with Prisma ORM 7
- **Validation:** Zod for environment configuration and backend request validation

## Folder structure

```text
expense-management/
├── frontend/
│   └── src/
│       ├── components/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── types/
│       └── utils/
├── backend/
│   ├── prisma/
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── types/
│       └── validators/
├── docs/
│   ├── architecture.md
│   └── api.md
├── package.json
└── README.md
```

## Prerequisites

- Node.js 22.12 or later (Node.js 24 LTS is suitable)
- npm 10 or later
- PostgreSQL 15 or later for local database setup

## Installation

From the repository root, install the workspace dependencies:

```powershell
npm install
```

Copy the environment examples and edit the backend database connection string:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

`backend/.env` contains `DATABASE_URL`, `PORT`, `NODE_ENV` and `FRONTEND_ORIGIN`. Use a PostgreSQL URL with the form `postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public`. The example password is a placeholder; replace it with your PostgreSQL credentials. Do not commit `.env` files.

For a managed Neon database, set `DATABASE_URL` to Neon's pooled connection string for the API and optionally set `DATABASE_URL_UNPOOLED` to its direct connection string for Prisma migrations. For local PostgreSQL or a provider without separate pooler URLs, set only `DATABASE_URL`; Prisma migrations will use it as a fallback. Put production values in the backend host's secret environment settings, never in frontend variables or source control.

`frontend/.env` defaults to `/api`. The Vite development proxy forwards that path to `VITE_API_PROXY_TARGET`, which defaults to `http://localhost:4000`. `VITE_PORT` defaults to 5173. Both frontend settings can be overridden when a default port is occupied.

The frontend and API can start without a configured database URL. Schema validation and Prisma Client generation also work without a live database. Applying migrations or making database queries requires a real `DATABASE_URL`.

## Database setup

1. Create an empty PostgreSQL database named `expense_management` (or update the database name in `DATABASE_URL`). For local development, start PostgreSQL first; for live use, create a managed PostgreSQL project such as Neon.
2. Ensure the configured PostgreSQL user can connect and create tables in that database. For Neon, keep the pooled URL in `DATABASE_URL` and the direct URL in `DATABASE_URL_UNPOOLED`.
3. Put the real values in `backend/.env` for local work, or in the backend host's secret settings for deployment. Then, from the repository root, validate the schema, generate the client and apply committed migrations:

```powershell
npm run db:validate
npm run db:generate
npm run db:migrate:deploy
```

The migration chain includes the Phase 1 foundation and the Phase 2 schema alignment. Prisma Migrate uses `DATABASE_URL_UNPOOLED` when set, otherwise `DATABASE_URL`. The Phase 2 migration checks missing vendor phone/address values, duplicate invoice/payment references, expense transaction mismatches and purchase overpayments before adding constraints. If a preflight check fails, fill or reconcile the data without deleting records, then retry. Do not reset or drop a database. Use Prisma Migrate rather than `db push` so SQL checks and indexes are retained.

The repository is linked to the Neon project configured by `neon.ts`. Neon manages the production PostgreSQL branch; its pooled URL is used by the API and direct URL by Prisma migrations. Local credentials are stored in the ignored `backend/.env` file. The Phase 4 report records that both committed migrations were applied to the production branch at that time; the latest migration-status recheck could not reach Neon, so current migration status still needs a successful recheck.

## Dashboard sample data

The dashboard reads real API/database aggregates and starts with zero values when there are no records. To add repeatable fictional sample data to the configured database, run:

```powershell
npm run db:seed
```

The seed creates or updates only its reserved stable IDs: 5 fictional vendors, 15 expenses, 8 purchases, 6 purchase-payment transactions, 4 income transactions, and 15 automatically maintained expense mirror transactions. The minimum of 10 explicitly seeded transaction records is the 6 purchase payments plus 4 income records; expense mirrors are separate. It never resets the database or deletes unrelated records. Existing rows with a reserved seed ID but without the seed ownership marker cause the seed to stop before changing data.

Dashboard ranges are `All time`, `This month` and `This year`. Expense dates filter expense metrics, purchase dates filter invoice totals and current outstanding balances, and transaction dates filter purchase payments included in amount paid. Successful expense, purchase and transaction changes refresh an open dashboard. See [docs/api.md](docs/api.md) for endpoint response fields and formulas.

See the [Phase 4 and Phase 5 report](docs/phase-4-and-5-report.md) for the database and dashboard verification results.

## Start the applications

Start the API and frontend together:

```powershell
npm run dev
```

- Frontend: <http://localhost:5173>
- API health: <http://localhost:4000/api/health>

The health endpoint checks that the API is serving requests; it does not check the database connection.

You can also start each app separately:

```powershell
npm run dev --workspace backend
npm run dev --workspace frontend
```

If the default ports are occupied, use two PowerShell terminals and select unused ports. For example, the backend can use 4100 and Vite 5180:

```powershell
# Backend terminal
$env:PORT = '4100'
$env:FRONTEND_ORIGIN = 'http://localhost:5180'
npm run dev --workspace backend

# Frontend terminal
$env:VITE_PORT = '5180'
$env:VITE_API_PROXY_TARGET = 'http://localhost:4100'
npm run dev --workspace frontend
```

## Other commands

```powershell
npm run typecheck
npm run build
npm test
npm run db:validate
npm run db:generate
npm run db:migrate:dev
npm run db:migrate:deploy
```

The live database integration suite is opt-in because it creates temporary records in the configured database. It uses unique identifiers and removes only records created by that run:

```powershell
$env:PHASE6_RUN_ISOLATED_DB_TESTS = '1'
npm run test:db-integration
Remove-Item Env:PHASE6_RUN_ISOLATED_DB_TESTS
```

## Submission files

- [Whole project report — Phases 1–6](docs/whole-project-report.md)
- [Architecture and financial rules](docs/architecture.md)
- [API reference](docs/api.md)
- [Phase 4 and 5 report](docs/phase-4-and-5-report.md)
- [Phase 6 final verification report](docs/phase-6-final-report.md)
- [Assignment requirements checklist](docs/assignment-requirements-checklist.md)
- [Chronological AI prompt log](docs/ai-prompt-log.md)

## Known limitations

- No application screenshots or visual browser checks are included: local browser access reported `Browsers: Error: Local browser access is unavailable for this chat`. Manual capture instructions are in [docs/submission-screenshots/README.md](docs/submission-screenshots/README.md).
- The Codex verification environment could not resolve the Neon hostname during final remediation (`ENOTFOUND`, also reproduced for public DNS control names), so the exact read-only marker audit failed with Prisma `P2010` before returning rows. The user subsequently reported app save/delete operations are working, which indicates the running app can reach its database for those operations. Current leftover test-marker status is still unknown and no cleanup was performed. Earlier Neon migration, seed, dashboard, and isolated CRUD verification results are recorded in the phase reports. See [the Phase 6 report](docs/phase-6-final-report.md) before treating the marker audit or full live matrix as freshly verified.
- Authentication and the assignment's optional inventory, invoice PDF, payment gateway, and advanced GST filing features are out of scope.
#   L e d g e r l y  
 