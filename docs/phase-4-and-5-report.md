# Expense & Purchase Management System
## Phase 4 and Phase 5 Report

## Executive Summary

Phase 4 connected the application to Neon PostgreSQL and applied the committed Prisma migrations to the production branch without resetting the database. Phase 5 added the live financial dashboard, aggregate APIs, and repeatable sample data. The sample seed ran twice successfully and did not create duplicate rows.

The database now contains the Phase 5 fictional sample records. No Phase 6 features were started, and Phase 5 required no schema changes or new migrations.

## Phase 4 — PostgreSQL Setup and Integration

### Database setup

- The application is linked to the Neon project and its `production` branch.
- `DATABASE_URL` is used by the running API. `DATABASE_URL_UNPOOLED` is used by Prisma migrations when configured.
- Database credentials remain in the ignored backend environment file and are not included in this report or source code.
- Both committed migrations were applied without resetting or dropping the database.
- The four application tables, migration records, foreign keys, checks, indexes, and unique constraints were verified against PostgreSQL.

### API and data behavior

- The health endpoint and resource list endpoints returned HTTP 200 during the earlier Neon verification. The resource lists were empty at that point.
- Purchase payments remain linked to purchases. Expense rows remain canonical and their linked expense transactions are mirrors.
- Deleting an expense mirror transaction also removes its linked expense atomically. Deleting a purchase payment recalculates the purchase balance and payment status.

### Phase 4 verification limits

The retained verification record confirms database setup, migration application, table/constraint checks, and API health/list requests. It does not retain a complete passing CRUD integration-test log for every resource. Phase 5's live dashboard checks verified current Neon reads and aggregates, but they do not substitute for that CRUD matrix.

## Phase 5 — Dashboard and Financial Analytics

### Dashboard features

- Four summary cards: total expenses, total purchases, total amount paid, and outstanding payments.
- A category donut chart and a cash versus online/non-cash bar chart.
- GST and non-GST purchase totals and counts.
- All-time, this-month, and this-year date filters.
- Loading, empty, and error states, with retry and INR formatting.
- Successful expense, purchase, and transaction changes refresh an open dashboard.

### Dashboard API

All endpoints return the standard `{ "data": ... }` response:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/dashboard/summary` | Four summary totals and record counts |
| `GET /api/dashboard/expense-breakdown` | Expense totals grouped by category |
| `GET /api/dashboard/payment-mode-breakdown` | Cash, UPI, bank transfer, card, and other mode totals |
| `GET /api/dashboard/purchase-gst-breakdown` | GST and non-GST invoice totals and counts |

### Financial formulas

- **Total expenses:** Sum of canonical `Expense.totalAmount` values.
- **Total purchases:** Sum of purchase invoice totals.
- **Total amount paid:** Canonical expense totals plus actual purchase-payment transaction amounts. Expense mirrors and income are excluded.
- **Outstanding payments:** For purchases in the selected purchase-date range, sum each current invoice total minus its linked purchase-payment total. This is a current balance, not a historical end-of-period balance.
- **Cash versus online:** Cash is separate; UPI, bank transfer, and card are grouped as online/non-cash. Cheque and other methods are reported separately.
- **GST versus non-GST:** Purchase totals are grouped by each purchase's stored tax mode.
- Date filters use UTC calendar boundaries. Expenses use expense dates, purchases use purchase dates, and purchase-payment contributions use transaction dates.

Money aggregation uses PostgreSQL numeric sums and Prisma Decimal, with API amounts returned to two decimal places.

### Sample data

The `npm run db:seed` command uses stable IDs, ownership markers, and a single database transaction. It does not reset or delete records. It creates or updates only its own fictional sample records:

- 5 vendors
- 15 expenses
- 8 purchases: 3 paid, 3 partial, and 2 unpaid
- 10 explicit transactions: 6 purchase payments and 4 income records
- 15 expense mirror transactions, separate from the 10 explicit transactions

Each seeded purchase's payment status was checked against the sum of its linked payment transactions.

## Verification Results

| Check | Result |
| --- | --- |
| Neon connection and read-only database queries | **Passed** |
| Seed run 1 | **Passed** — 5 vendors, 15 expenses, 8 purchases, 10 explicit transactions, 15 mirrors |
| Seed run 2 / idempotency | **Passed** — same counts, no duplicates |
| Dashboard APIs against Neon | **Passed** — all four endpoints returned 200 |
| API total comparison with PostgreSQL aggregates | **Passed** |
| Invalid dashboard range | **Passed** — returned HTTP 400 |
| Purchase payment/status consistency | **Passed** — all 8 sample purchases matched their linked payment totals |
| `npm run db:validate` | **Passed** |
| `npm run typecheck` | **Passed** |
| `npm test` | **Passed** — 16 tests, 0 failures |
| `npm run build` | **Passed** — backend and frontend production builds completed |

Live all-time totals after seeding were ₹151,985.24 in expenses, ₹174,405.00 in purchases, ₹274,636.99 paid, and ₹51,753.25 outstanding. PostgreSQL contained 5 vendors, 15 expenses, 8 purchases, and 25 total transaction rows.

## Remaining Limits

- The full Phase 4 CRUD integration matrix is not present in the retained verification record; see the Phase 4 limit above.
- The machine already had processes using the default development ports 4000 and 5173, so the root `npm run dev` command could not start on those ports during the final check. Temporary servers reported ready on alternate ports and were stopped afterward.
- A dashboard screenshot and visual browser check could not be completed because Chrome detected user input during the preview and remained on the existing page. No screenshot is claimed as evidence.

## Scope Confirmation

Phase 4 database integration and Phase 5 dashboard work are documented above. Phase 5 added no database schema changes or migrations. No Phase 6 features were implemented; work stops here pending explicit approval.

## Related Documentation

- [README](../README.md)
- [API documentation](api.md)
- [Architecture documentation](architecture.md)
