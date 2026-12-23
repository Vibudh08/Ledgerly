# Ledgerly

## Expense & Purchase Management System

Ledgerly is a full-stack web application for a small business to record operating expenses, purchases, vendors, and payment transactions. A database-backed dashboard summarizes spending, purchase payments, outstanding balances, payment methods, expense categories, and purchase GST status.

The project is a TypeScript monorepo. The React frontend communicates with an Express API, which reads and writes PostgreSQL through Prisma.

> **Scope:** Authentication and user roles are not implemented. Do not expose the app to the public internet with real business data until access control is added. GST amounts are operational estimates; GST returns and ITC reconciliation are outside the project scope.

## Features

- **Dashboard:** all-time, monthly, and yearly views of expenses, purchases, paid amounts, outstanding balances, payment modes, categories, and GST/non-GST purchases.
- **Expenses:** create, view, edit, search, and delete expense records with payment method and optional GST.
- **Purchases:** manage vendor invoices, calculate GST and totals, record payments, and show paid, partial, or unpaid status and the remaining balance.
- **Vendors:** maintain supplier details and prevent deletion while purchases still reference a vendor.
- **Transactions:** record income, expense mirrors, and purchase payments. Purchase payments link to a purchase; expense transactions stay linked to their expense.
- **Forms and feedback:** client and server validation, clear success/error messages, confirmation before deletion, and page-specific loading skeletons.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Lucide React |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL, Prisma ORM 7, `pg` adapter |
| Development | npm workspaces, concurrently |

## Architecture

```mermaid
flowchart LR
  Browser[React app] -->|/api requests| Vite[Vite development proxy]
  Vite --> API[Express routes and middleware]
  API --> Controllers[Controllers and services]
  Controllers --> Prisma[Prisma ORM and pg adapter]
  Prisma --> DB[(PostgreSQL / Neon)]
```

The Vite proxy forwards frontend requests under `/api` to the backend during development. Backend routes apply Zod validation before controller and service logic runs. Prisma stores monetary amounts as PostgreSQL `DECIMAL` values.

### Data model and financial rules

- A **Vendor** can have many **Purchases**. A vendor with linked purchases cannot be deleted.
- A **Purchase** belongs to one vendor and can have multiple linked `PURCHASE_PAYMENT` transactions. Its paid amount, outstanding balance, and payment status are based on those linked payments.
- An **Expense** can have one linked `EXPENSE` transaction. This transaction is a mirror of the expense and is kept in sync to avoid counting the same spending twice.
- **Transactions** support `INCOME`, `EXPENSE`, and `PURCHASE_PAYMENT`. Purchase and expense references are validated for the relevant type.
- GST and totals are calculated by the backend. Dashboard totals use the database; expense mirror transactions and income are excluded from purchase-payment totals.

The Prisma schema and migration history are in [`backend/prisma`](backend/prisma).

## Project layout

```text
.
├── backend/
│   ├── prisma/              # PostgreSQL schema and committed migrations
│   ├── scripts/             # Isolated database integration checks
│   └── src/
│       ├── config/          # Environment and Prisma setup
│       ├── controllers/     # HTTP request handlers
│       ├── middleware/      # Validation, errors, and request timing
│       ├── routes/          # API route definitions
│       ├── services/        # Financial and database operations
│       ├── types/
│       └── validators/      # Zod request schemas
├── frontend/
│   └── src/
│       ├── components/      # Forms, tables, shared UI, skeletons
│       ├── hooks/
│       ├── layouts/
│       ├── pages/           # Dashboard and resource pages
│       ├── services/        # API clients
│       ├── types/
│       ├── utils/
│       └── validators/
├── neon.ts                  # Neon project configuration
├── package.json             # Root workspace scripts
└── README.md
```

## Requirements

- Node.js **22.12 or later**
- npm **10 or later**
- PostgreSQL **15 or later**, or a compatible managed PostgreSQL service such as Neon

## Setup

Run these commands from the repository root.

1. Install workspace dependencies:

   ```powershell
   npm install
   ```

2. Create the backend environment file from the example:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

3. Edit `backend/.env` and set `DATABASE_URL` to your PostgreSQL connection string. Keep credentials out of source files and Git. Local PostgreSQL URLs use this general format:

   ```text
   postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public
   ```

   For Neon, use its **pooled** connection string for `DATABASE_URL`. Set the optional `DATABASE_URL_UNPOOLED` to Neon's **direct** connection string for Prisma migrations. Use the connection strings supplied by Neon; do not commit them.

4. Validate the Prisma schema, generate the Prisma Client, and apply pending committed migrations:

   ```powershell
   npm run db:validate
   npm run db:generate
   npm run db:migrate:deploy
   ```

`db:migrate:deploy` applies pending migrations without resetting the database. It does not create or seed a database. Existing providers with one connection string can leave `DATABASE_URL_UNPOOLED` unset.

### Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Backend | — | PostgreSQL connection used by the API; set this for database-backed pages. |
| `DATABASE_URL_UNPOOLED` | Prisma migrations | Optional | Direct migration connection, recommended for Neon. |
| `PORT` | Backend | `4000` | Express API port. |
| `FRONTEND_ORIGIN` | Backend | `http://localhost:5173` | Allowed frontend origin for CORS. |
| `VITE_API_BASE_URL` | Frontend | `/api` | API base path used by Axios. |
| `VITE_PORT` | Frontend | `5173` | Vite development server port. |
| `VITE_API_PROXY_TARGET` | Frontend | `http://localhost:4000` | Backend target for the Vite `/api` proxy. |

The frontend can use its defaults without a `.env` file. If you need custom frontend settings, start from [`frontend/.env.example`](frontend/.env.example). The backend example is [`backend/.env.example`](backend/.env.example). Local `.env` files are ignored by Git.

## Start the application

From the repository root, start both services:

```powershell
npm run dev
```

- Frontend: <http://localhost:5173>
- API health: <http://localhost:4000/api/health>

The health route confirms that Express is responding; it does **not** test the database. After health succeeds, open a database-backed page or check `GET /api/vendors` to confirm the configured PostgreSQL connection works.

To start services separately, use two terminals from the repository root:

```powershell
# Terminal 1: backend
npm run dev --workspace backend
```

```powershell
# Terminal 2: frontend
npm run dev --workspace frontend
```

### Use alternate ports

If default ports are occupied, choose unused ports and configure both sides consistently. Example using API port `4100` and frontend port `5180`:

```powershell
# Terminal 1: backend
$env:PORT = '4100'
$env:FRONTEND_ORIGIN = 'http://localhost:5180'
npm run dev --workspace backend
```

```powershell
# Terminal 2: frontend
$env:VITE_PORT = '5180'
$env:VITE_API_PROXY_TARGET = 'http://localhost:4100'
npm run dev --workspace frontend
```

## API overview

All endpoints return JSON. Resource APIs support list, detail, create, update, and delete operations.

| Resource | Base route |
| --- | --- |
| Health | `GET /api/health` |
| Vendors | `/api/vendors` |
| Expenses | `/api/expenses` |
| Purchases | `/api/purchases` |
| Transactions | `/api/transactions` |

For resource routes, use `GET` and `POST` on the base path; use `GET`, `PUT`, and `DELETE` on `/:id`.

Dashboard read endpoints:

- `GET /api/dashboard/summary?range=all_time`
- `GET /api/dashboard/expense-breakdown?range=all_time`
- `GET /api/dashboard/payment-mode-breakdown?range=all_time`
- `GET /api/dashboard/purchase-gst-breakdown?range=all_time`

Dashboard `range` values are `all_time`, `this_month`, and `this_year`.

## Sample data

To populate a local/demo database with fictional data, run:

```powershell
npm run db:seed
```

The repeatable seed manages its reserved sample records: 5 vendors, 15 expenses, 8 purchases, 6 purchase-payment transactions, 4 income transactions, and 15 expense mirror transactions. It does not reset the database or delete unrelated records. Run it only when you want demo records in the database you configured.

## Development checks

```powershell
npm run typecheck
npm test
npm run build
npm run db:validate
```

`npm test` runs the backend unit tests. The opt-in database integration suite creates temporary test records and must only be run against a database intended for testing:

```powershell
$env:PHASE6_RUN_ISOLATED_DB_TESTS = '1'
npm run test:db-integration
Remove-Item Env:PHASE6_RUN_ISOLATED_DB_TESTS
```

## Troubleshooting

- **Vite reports `vite:command-lock` or says port 5173 is already in use:** another Vite development server is running. Reuse it or stop it with `Ctrl+C` in the terminal that started it before launching another. If you cannot identify that process, use the alternate-port setup above. Do not bypass the lock while another instance may be active.
- **Health works but resource or dashboard requests fail:** the health route does not query PostgreSQL. Check that `DATABASE_URL` is valid and reachable from the backend environment, and that pending migrations have been applied.
- **Frontend cannot reach the API on alternate ports:** confirm `VITE_API_PROXY_TARGET` points to the same port configured in backend `PORT`, and that `FRONTEND_ORIGIN` matches the frontend URL.

## Known scope limits

- No authentication or role management.
- No inventory, invoice PDF generation, payment gateway, bank statement integration, GST return filing, or advanced accounting reports.
- The app is intended for the assignment's small-business workflow and does not replace accounting or tax software.
