# Architecture

## Application architecture

The repository is an npm workspaces monorepo. The React/Vite frontend and Express API build separately. The frontend's API service calls `/api`; Vite proxies that path to port 4000 in local development. `GET /api/health` checks the API process only and does not require a database connection.

The backend is organized as Routes → Controllers → Services → Prisma. Routes attach Zod request validation, controllers map HTTP requests and responses, and services own business rules and database transactions. Shared middleware formats not-found, validation, integrity and unexpected errors as JSON. Environment settings are validated with Zod; Helmet, request-size limits and configured CORS are applied by the Express app.

Prisma 7 uses the PostgreSQL driver adapter and lazy client creation. The frontend does not query PostgreSQL directly. Database credentials remain in the backend environment and are not returned by API responses.

## Database entities and relationships

All entities have UUID primary keys and `createdAt`/`updatedAt` timestamps. Monetary values use PostgreSQL `DECIMAL(14,2)` and tax rates use `DECIMAL(5,2)`. Application code uses Prisma Decimal operations for calculations; JSON monetary values are returned as decimal strings.

| Entity | Relationships and purpose |
| --- | --- |
| `Vendor` | One vendor can have many purchases. Optional GSTIN is unique when present; registration status is stored explicitly. |
| `Purchase` | Each purchase belongs to one vendor. It stores invoice and GST data plus a paid status. Invoice numbers are unique per vendor when present. |
| `Expense` | Stores the expense, GST, bill reference and payment mode. It has at most one linked `EXPENSE` transaction. |
| `Transaction` | `INCOME` has no parent; `EXPENSE` references one expense; `PURCHASE_PAYMENT` references one purchase. A database `CHECK` enforces these combinations and foreign keys reject missing parent rows. |

Vendor deletion is restricted while purchases exist. Purchase deletion is blocked while payment history exists. Expense service operations remove the linked mirror transaction and expense in one database transaction. Foreign keys use restrictive deletion rules so direct deletes cannot silently erase financial history.

## Financial rules

- GST is calculated on the server from the taxable/base amount and rate, rounded half-up to two decimal places. Client-supplied GST amount and total are not accepted. Non-GST records store a zero rate and zero GST amount.
- A purchase's `amountPaid` is the sum of its linked `PURCHASE_PAYMENT` transactions. `balanceDue` is `invoiceTotal - amountPaid`, and `paymentStatus` is updated in the same serializable transaction as a payment create, edit or delete.
- Purchase payments that exceed the balance are rejected. Lowering an invoice total below its existing payment sum is also rejected.
- An expense row is the canonical expense record. Its linked `EXPENSE` transaction is a consistency mirror, not a second expense to add to financial totals. Future summaries must sum the `Expense` table once and must not add these mirror transactions again.
- Creating or editing an expense creates or synchronizes its one mirror transaction atomically. Editing an expense transaction can change its description, date, payment mode, reference and remarks on the linked expense; the amount must be changed through the expense endpoint so GST is recalculated. Deleting an expense transaction deletes the linked expense and mirror atomically.
- Income transactions are unlinked. Internal transfers and advances are not transaction types in this phase, so they cannot be accidentally classified as expenses.
- A UUID `Idempotency-Key` is required when creating a transaction. Repeating an identical request returns the existing transaction; reusing that key with different data returns a conflict.

The application uses serializable database transactions around related expense and purchase-payment changes. PostgreSQL unique constraints and checks remain the final integrity guard for duplicate references, amounts and transaction parent combinations.

## Migration safety

`20261222010000_assignment_alignment` extends the Phase 1 schema with enum values and columns, then adds indexes and checks. It does not drop tables or delete rows. Before adding constraints, it checks for vendors missing phone/address values, duplicate vendor invoice numbers, duplicate purchase references, multiple transaction rows for one expense, legacy expense amount mismatches and existing purchase overpayments. If one exists, the migration stops with a specific exception; fill or reconcile the records without deleting history, then retry. Existing transaction money and payment method values are retained. Missing expense mirror transactions are added from their expense rows.

The migration has not been applied while PostgreSQL credentials/service are unavailable. Use the reviewed migration with `npm run db:migrate:deploy` after configuring and backing up the target database. Do not reset or drop a database to work around a preflight or migration error.
