# Expense & Purchase Management System
## Phase 2 Final Verification Report — Database Finalization and Backend APIs

### Later Neon setup update

After this report was written, the project was linked to its Neon `production` branch. The committed migrations were applied, and the four application tables, constraints, unique indexes and migration records were verified. The API then returned HTTP 200 for the health endpoint and each resource list through the frontend proxy. The lists were empty; no business records were inserted. The verification, remaining setup and scope sections below record the state at the time this report was first produced.

## 1. Phase 2 Objective

Phase 2 finalizes the database design and adds the backend APIs and financial rules for vendors, expenses, purchases and transactions. The existing React frontend shell remains in place; this phase does not add frontend CRUD screens or a dashboard.

## 2. Architecture Implemented

The backend follows this request flow:

```text
HTTP request → Route and Zod validation → Controller → Service → Prisma → PostgreSQL
```

- **Routes** define the HTTP endpoints and attach request validation.
- **Controllers** translate HTTP input into service calls and return consistent JSON responses.
- **Services** implement business rules, derived money values and atomic database operations.
- **Middleware** handles validation failures, malformed JSON, not-found routes and database errors.
- **Prisma** provides typed PostgreSQL access through the configured PostgreSQL adapter.

All successful responses use `{ "data": ... }`, except successful deletes, which return `204 No Content`. Errors use `{ "error": { "code", "message", "details?" } }`.

## 3. Database Design

The finalized Prisma schema uses PostgreSQL UUID primary keys, `DECIMAL(14,2)` monetary values, `DECIMAL(5,2)` GST rates and timestamps on all four entities.

| Entity | Design and relationships |
| --- | --- |
| **Vendor** | Name, required phone and address, optional unique GSTIN, optional email and registration status. One vendor can have many purchases. |
| **Expense** | Date, description, category, base amount, GST mode/rate/amount, total, payment mode, optional bill reference and notes. One expense can have at most one linked expense transaction. |
| **Purchase** | Vendor, optional invoice number, category, date, taxable amount, GST fields, invoice total, notes and payment status. Invoice number is unique per vendor when supplied. |
| **Transaction** | Type, date, description, positive amount, payment mode, optional reference and remarks. Purchase payments link to purchases; expense transactions link to expenses; income has no parent. |

Database foreign keys restrict deletion of referenced rows. A transaction check constraint enforces the valid type/reference combinations. Unique indexes protect vendor GSTIN, vendor invoice numbers, expense transaction links, transaction idempotency keys and purchase payment references.

The new migration is `backend/prisma/migrations/20261222010000_assignment_alignment/migration.sql`. It preserves existing rows and checks for missing vendor contact details, duplicate invoice/payment references, multiple transactions per expense, expense amount mismatches and purchase overpayments. If a preflight fails, it stops with an explanation so the records can be reconciled without deleting history.

## 4. APIs Implemented

All endpoints are prefixed with `/api`.

| Resource | Endpoints |
| --- | --- |
| Vendors | `GET /vendors`, `GET /vendors/:id`, `POST /vendors`, `PUT /vendors/:id`, `DELETE /vendors/:id` |
| Expenses | `GET /expenses`, `GET /expenses/:id`, `POST /expenses`, `PUT /expenses/:id`, `DELETE /expenses/:id` |
| Purchases | `GET /purchases`, `GET /purchases/:id`, `POST /purchases`, `PUT /purchases/:id`, `DELETE /purchases/:id` |
| Transactions | `GET /transactions`, `GET /transactions/:id`, `POST /transactions`, `PUT /transactions/:id`, `DELETE /transactions/:id` |

Request bodies, enum values, response formats and validation errors are documented in [docs/api.md](api.md).

## 5. Financial and Integrity Rules

- GST amount and total are calculated on the server using Prisma Decimal arithmetic and half-up rounding to two decimal places. Client-supplied calculated values are not used.
- Non-GST expenses and purchases store zero GST rate and zero GST amount.
- Purchase amount paid is derived from linked purchase-payment transactions. Balance due and paid status are returned from that sum.
- Creating, updating or deleting a purchase payment and updating purchase status happen in one serializable transaction. Overpayments and purchase totals below payments already recorded are rejected.
- An expense row is canonical. Its linked `EXPENSE` transaction is a consistency mirror and must not be added as a second expense in future summaries.
- Expense changes synchronize the mirror transaction atomically. Deleting an expense transaction deletes the linked expense and mirror together.
- Vendor deletion is blocked while purchases exist. Purchase deletion is blocked while payment history exists.
- A UUID `Idempotency-Key` is required for transaction creation. Repeating the same request returns the existing transaction; reusing the key with different data returns a conflict.
- Income is unlinked. There is no internal-transfer or advance transaction type in this phase.

## 6. Dependencies and Commands

No new third-party packages were added in Phase 2. Unit tests use Node's built-in `node:test` and `node:assert` modules.

Once PostgreSQL is available and `backend/.env` contains a real `DATABASE_URL`, run these commands from the repository root:

```powershell
npm run db:validate
npm run db:generate
npm run db:migrate:deploy
npm run dev
npm test
```

Create the database before applying migrations. Do not use database reset/drop commands to bypass migration errors. See [README.md](../README.md) for environment setup.

## 7. Verification Results

| Check | Result |
| --- | --- |
| Prisma schema validation | **Passed** with root command `npm run db:validate`. |
| Prisma Client generation | **Passed** with root command `npm run db:generate`; Prisma Client 7.10.1 generated successfully. |
| TypeScript typecheck | **Passed** with root command `npm run typecheck` for backend and frontend. |
| Production build | **Passed** with root command `npm run build`; backend TypeScript build and frontend Vite production build completed. |
| Standard test command | **Passed** with root command `npm test`; 8 tests passed and 0 failed. |
| Built API runtime | **Passed**. `GET /api/health` returned HTTP 200. An invalid vendor UUID returned HTTP 400 with the documented validation response. `GET /api/vendors` without `DATABASE_URL` returned HTTP 503 `DATABASE_NOT_CONFIGURED`. |
| PostgreSQL availability | **Unavailable**. Windows service `postgresql-x64-17` is stopped, TCP port 5432 has no listener, `backend/.env` is absent and `DATABASE_URL` is unset. The service query was run read-only. |
| PostgreSQL connection / CRUD integration | **Not run** because there is no configured database connection. |
| Migration application / table verification | **Not run**. The migration was not applied, so existence of the four tables and constraints has not been verified against a live database. |

### EPERM investigation

The earlier Prisma generation and TypeScript output attempts returned `EPERM`. On re-check, the target folders and files were not read-only, their ACLs allowed modification, no Node process was running, and safe create/delete probes succeeded in both `backend/dist` and `backend/src/generated/prisma`. Re-running the standard commands then succeeded: Prisma Client generation, full build and standard tests all passed. This points to a transient output-file access conflict rather than a persistent ACL/configuration problem. The original file holder had already cleared, so the exact process that caused the first transient failure could not be identified.

## 8. Transaction Deletion Semantics Review

The implementation intentionally keeps the current behavior: deleting a linked `EXPENSE` transaction also deletes its canonical `Expense` row in the same database transaction. An expense transaction is a one-to-one mirror created and synchronized by the expense service. Removing only the mirror would leave the canonical expense without its required transaction and break the invariant. `DELETE /expenses/:id` removes the same pair, so both entry points have the same result. The consequence is documented: deleting an expense transaction deletes the expense too.

Deleting a `PURCHASE_PAYMENT` transaction has a different, deliberate effect: it removes only that payment and recalculates the purchase's paid amount, balance and status. The purchase remains. Deleting an `INCOME` transaction removes only that income row. These behaviors follow which record is canonical for each transaction type. No deletion behavior was changed during verification.

## 9. Remaining Setup and Checks

1. Start PostgreSQL (the service may require an administrator account or Windows Services access).
2. Create or select a PostgreSQL database and application account using the user's own authorized credentials; no credentials or accounts were created here.
3. Put the database URL in `backend/.env` without sharing or committing the secret.
4. Run `npm run db:validate`, `npm run db:generate` and `npm run db:migrate:deploy` from the repository root. The migration is committed and does not reset the database; it can stop on documented data preflight failures.
5. Verify tables, indexes, foreign keys and check constraints, then run DB-backed tests for all CRUD operations, GST/non-GST, duplicate invoices, vendor restrictions, purchase payment transitions, payment deletion/recalculation, overpayment and expense mirror consistency.

## 10. Scope Confirmation

Phase 2 backend APIs, schema design and documentation are implemented. The migration remains unapplied until PostgreSQL is configured. No frontend CRUD, dashboard, charts, sample business records, authentication or Phase 3 features were implemented.
