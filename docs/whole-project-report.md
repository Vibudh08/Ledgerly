# Expense & Purchase Management System
## Whole Project Report — Phases 1–6

**Project:** Expense & Purchase Management System  
**Workspace:** `D:\Desktop\assign`  
**Report scope:** Full assignment implementation from initial setup through Phase 6 verification. No Phase 7 work is included.

## 1. Project overview

This project is a TypeScript monorepo for managing vendors, expenses, purchases, related payment transactions and database-backed financial summaries. The frontend provides data-entry and record-management pages plus a dashboard. An Express API applies validation and financial rules, and Prisma stores the records in PostgreSQL. The app is configured to use the project's Neon PostgreSQL database.

The system uses real API/database records for its CRUD features and dashboard. Financial calculations use PostgreSQL decimal values and Prisma Decimal operations instead of floating-point arithmetic.

## 2. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Lucide React and Zod |
| Backend | Node.js, Express 5, TypeScript, Zod and Prisma ORM 7 |
| Database | PostgreSQL, hosted on Neon for the live setup |
| Tests | Node built-in test runner and assertion library; isolated live API/database integration script |
| Repository | npm workspaces monorepo |

## 3. Architecture

The frontend calls the API under `/api`. During local development, Vite proxies `/api` to the Express service. The Express request flow is:

```text
Route and Zod validation → Controller → Service → Prisma → PostgreSQL
```

Routes validate requests, controllers translate HTTP data, and services enforce business rules and transactional updates. Shared middleware formats validation, not-found and unexpected errors. The health endpoint checks that the API responds; it does not test the database connection.

Main folders:

```text
frontend/src/   components, forms, hooks, layouts, pages, services, types, utilities, validators
backend/src/    config, controllers, middleware, routes, services, types, validators
backend/prisma/ schema, migrations, seed script
docs/           architecture, API, phase reports, checklist, AI prompt log
```

## 4. Database design

All four main entities use UUID primary keys and `createdAt`/`updatedAt` timestamps. Money uses PostgreSQL `DECIMAL(14,2)`; GST rates use `DECIMAL(5,2)`. GST amount and invoice totals are calculated on the server and rounded to two decimal places.

| Entity | Relationship and role |
| --- | --- |
| **Vendor** | A vendor can have many purchases. GSTIN is optional and unique when supplied. Vendor deletion is restricted while purchases depend on it. |
| **Expense** | Canonical expense record with date, category, amount, GST mode/rate/amount, total, payment mode, reference and notes. It can have at most one linked expense transaction. |
| **Purchase** | Belongs to one vendor. Stores invoice reference, category, date, tax details, total and payment status. A supplied invoice number is unique per vendor. |
| **Transaction** | `INCOME` is unlinked; `EXPENSE` references one expense; `PURCHASE_PAYMENT` references one purchase. Database constraints reject invalid parent/type combinations. |

An expense transaction is a mirror of its canonical expense and is not counted as another expense. Deleting either through the supported expense/transaction flow removes the linked pair atomically, with the transaction page warning about this consequence. Purchase-payment transactions are linked to purchases; their sum determines amount paid, outstanding balance and Paid/Partial/Unpaid status. Payment operations are transactional, and overpayment is rejected. Transaction creation uses idempotency keys.

The project contains the initial schema and assignment-alignment migrations. The Phase 4 report records that both migrations and the tables/constraints were verified on Neon without resetting the database.

## 5. Work completed by phase

### Phase 1 — Project foundation

- Inspected the existing workspace and created the frontend/backend npm workspaces and documentation structure.
- Configured React/Vite/Tailwind and an Express/TypeScript API.
- Added the initial Prisma/PostgreSQL schema, environment examples, root commands and API health endpoint.
- Added a minimal frontend health view. No CRUD, dashboard or sample business records were in Phase 1 scope.

### Phase 2 — Database finalization and backend APIs

- Aligned the schema with vendor registration, expense/purchase tax data, transaction types and assignment requirements.
- Added validated vendor, expense, purchase and transaction APIs.
- Implemented precise GST calculations, expense mirrors, linked purchase payments, payment status/balance recalculation, idempotency, duplicate protections and deletion restrictions.
- Committed a non-resetting migration with integrity checks. EPERM output issues were investigated; standard Prisma generation, TypeScript builds and tests subsequently ran successfully.

### Phase 3 — Frontend UI and CRUD

- Added dashboard, vendors, expenses, purchases and transactions pages.
- Added reusable forms, tables, detail views, modals, delete confirmations, loading/empty/error states and notifications.
- Connected pages to typed API services and client/server validation.

### Phase 4 — PostgreSQL and Neon integration

- Configured the app for Neon using environment variables and Prisma's PostgreSQL adapter.
- Applied the committed migrations to the production branch without resetting the database.
- Earlier verification recorded the four application tables and their foreign keys, checks, indexes and uniqueness constraints.

### Phase 5 — Dashboard, analytics and sample data

- Added live summary and breakdown APIs for expenses, purchases, payments, outstanding balance, payment modes, GST/non-GST invoices and expense categories.
- Added four summary cards, a category chart, a cash-versus-online chart, date filters, INR formatting and loading/error/empty states.
- Added repeatable fictional seed data. The Phase 5 report records two successful runs with 5 vendors, 15 expenses, 8 purchases, 10 explicit transaction records and 15 expense mirror transactions. The seed was not rerun in Phase 6.

### Phase 6 — Final testing and submission preparation

- Added a safe isolated live integration script with unique markers, narrowly scoped cleanup and a read-only database preflight.
- Added empty-dashboard unit tests, health endpoint verification to the integration script, configurable Vite port/proxy settings and the assignment checklist/AI prompt log.
- Removed the unused `@neon/env` dependency. No new third-party dependency was added.
- Reviewed expense transaction deletion behavior and retained its documented atomic pair deletion.
- Follow-up fixes addressed slow first requests and page loading feedback: longer aligned API/database transaction timeouts, in-flight GET deduplication, stable transaction retry keys, database timeout diagnostics, and data-shaped skeletons on the dashboard and CRUD pages.

## 6. Financial dashboard and rules

The dashboard reports total expenses, total purchases, total amount paid and total outstanding payments. It also compares expense categories, cash/online/non-cash modes, and GST/non-GST purchases. It supports all-time, current-month and current-year ranges using UTC date boundaries.

- Total expenses sum canonical expense rows.
- Total purchases sum purchase invoice totals.
- Amount paid sums canonical expenses and purchase-payment transactions; expense mirrors and income are excluded.
- Outstanding is the current balance for purchases in the selected purchase-date range, not a historical period-end snapshot.
- Purchase payment changes recalculate status and outstanding balance. A payment cannot exceed the remaining balance.
- Non-GST records store zero GST rate and amount.

## 7. Verification results

| Check | Result |
| --- | --- |
| Prisma schema validation | Passed — schema valid |
| Prisma Client generation | Passed — Prisma Client 7.10.1 generated |
| TypeScript typecheck | Passed — backend and frontend |
| Standard unit suite | Passed — 17 tests, 0 failures |
| Production build | Passed — backend TypeScript and frontend Vite build |
| Health route smoke check | Passed — HTTP 200 with `status: ok` |
| Vite page/API proxy smoke check | Passed — frontend and proxied health route returned HTTP 200 |
| Live CRUD and dashboard integration | Passed in an earlier Neon run; the full matrix and cleanup result are recorded in the Phase 6 report |
| Latest live Neon recheck from verifier | Blocked — the isolated suite's read-only preflight returned `P1001`; that attempt stopped before writes |
| Final marker audit from verifier | Blocked — exact documented audit SQL failed with Prisma `P2010`; DNS returned `ENOTFOUND` for Neon and control names `example.com` and `neon.tech`. No rows were returned, so marker status is unknown. The user later reported app save/delete operations are working |
| Migration status recheck | Blocked — Prisma could not reach the Neon host |
| Seed verification | Phase 5 report records two successful, idempotent runs; not repeated during Phase 6 |
| Default local startup ports | Still reported in use on a retry, even after the user said they were cleared; owner is not visible to the available process tools |
| Visual browser review/screenshots | Not completed; no application screenshots are claimed |

The latency and skeleton changes passed the recorded typecheck/build checks. During later dashboard investigation, direct read-only calls measured the summary API at 2.75 and 3.30 seconds while `/api/health` returned in about 7 ms. The summary used four database calls; it was changed to one PostgreSQL statement, reducing dashboard database calls from seven to four. The production build passed after this change, but a live before/after measurement was not possible because the API stopped accepting requests during the verification window. The report distinguishes the user's subsequent report that app saves/deletes work from the verifier's own DNS and runtime limitations.

One intermediate Phase 6 integration retry lost connectivity during its cleanup fallback. Its random marker was not printed by that older script version, so its cleanup cannot be independently confirmed. The exact marker audit was attempted during final remediation but the Codex verification environment could not resolve the database hostname; the query failed before returning results. The user later reported that app save/delete operations work, indicating the running app can reach its configured database for those operations. No database writes, cleanup, or integration suite run were performed by the verifier during remediation. Do not treat the present database state as freshly reverified until the audit succeeds and the live suite completes. Any cleanup must be limited to records identified by the marker and reviewed relationships, and requires explicit approval.

For local runtime, the README includes an alternate port setup using backend port 4100 and frontend port 5180. Both services logged ready there, and the Vite/API smoke test passed.

## 8. Commands to install, configure, run and verify

Install dependencies from the project root:

```powershell
npm install
```

For a new local PostgreSQL database, copy the environment examples, set a real backend `DATABASE_URL`, then validate, generate and apply migrations:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
npm run db:validate
npm run db:generate
npm run db:migrate:deploy
```

For the already configured Neon environment, keep secrets in ignored backend environment settings and never put them in frontend variables or source control. When Neon is reachable, review the marker audit in the Phase 6 report before rerunning the live suite.

Start both applications:

```powershell
npm run dev
```

Default URLs are `http://localhost:5173` and `http://localhost:4000/api/health`. If those ports are unavailable, use the alternate-port commands in the README. Other checks:

```powershell
npm run typecheck
npm test
npm run build
npm run db:seed
```

The live database suite is opt-in because it writes isolated temporary records:

```powershell
$env:PHASE6_RUN_ISOLATED_DB_TESTS = '1'
npm run test:db-integration
Remove-Item Env:PHASE6_RUN_ISOLATED_DB_TESTS
```

## 9. Submission documents

- [README and setup instructions](../README.md)
- [Architecture and financial rules](architecture.md)
- [API reference](api.md)
- [Phase 1 assignment understanding](assignment-and-phase-1-report.md)
- [Phase 2 report](phase-2-report.md)
- [Phase 4 and 5 report](phase-4-and-5-report.md)
- [Phase 6 final verification report](phase-6-final-report.md)
- [Assignment requirements checklist](assignment-requirements-checklist.md)
- [Chronological AI prompt log](ai-prompt-log.md)

## 10. Remaining limits and phase boundary

Current outstanding work is to run the read-only marker audit from an environment with working DNS, review any exact matching records and relationships, obtain explicit approval before any deletion, rerun the database integration suite, and obtain genuine browser screenshots/visual checks. Local browser access reported `Browsers: Error: Local browser access is unavailable for this chat`; manual screenshot instructions are in `docs/submission-screenshots/README.md`. Default port ownership remains unresolved because the tools report `EADDRINUSE` while process enumeration shows no owner. No credentials are included in this report.

**Phase status:** Phases 1–6 are implemented and documented. The report distinguishes successful earlier live checks from the latest blocked recheck. No Phase 7 work was started.
