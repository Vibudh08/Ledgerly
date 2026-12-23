# Expense & Purchase Management System
## Assignment Understanding and Phase 1 Report

## 1. Purpose

The assignment is to build a working web application for a service-based company to record and manage expenses, purchases, vendors, payments and basic financial summaries. It must use real database records and be runnable locally. It is not intended to be a static UI prototype.

The supplied assignment PDF and master project brief both describe this complete product. Phase 1 was limited to the project foundation, so the business modules below have not been implemented yet.

## 2. Required Technology

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts and Lucide React
- Backend: Node.js, Express and TypeScript
- Database: PostgreSQL with Prisma ORM
- Validation: Zod on client and server when feature forms and APIs are implemented

## 3. Functional Assignment Scope

### Dashboard

The dashboard must show totals for expenses, purchases, payments and outstanding amounts. It must also compare cash and online expenses, GST and non-GST purchases, and expense categories. It needs at least two meaningful charts or visual summaries. Dashboard values must come from database records rather than hardcoded figures.

### Expense Management

Users need to add, view, edit and delete expenses. Records include a date, description, category, amount, payment mode, GST applicability and rate, GST amount, total amount, and optional bill reference. Suggested categories are rent, electricity, internet, travel, stationery, maintenance, employee expenses and miscellaneous. GST is calculated automatically.

### Purchase Management

Users need to manage purchases with a date, vendor, invoice number, category, taxable amount, GST rate and amount, invoice total, amount paid, balance due and payment status. GST, invoice total, outstanding balance and Paid, Partial or Unpaid status should be calculated or updated automatically. Both GST and non-GST purchases are required.

### Vendor Management

Users need vendor CRUD with a name, contact number, optional GSTIN, registration status and address. A vendor with purchases must not be deletable.

### Transaction Management

Transactions record Income, Expense or Purchase Payment, with date, description, reference where applicable, payment mode, amount and remarks. Purchase payments must link to purchases and update balances/status correctly. Internal transfers and advances must not be counted as ordinary business expenses.

## 4. Financial and Data Rules

- Store money precisely with decimal database types; avoid JavaScript floating-point math for financial calculations.
- Calculate GST consistently and keep GST fields zero for non-GST records.
- Calculate purchase balance as invoice total minus linked payments.
- Update payment status whenever related payment records change.
- Create or update related payment and purchase records atomically.
- Prevent invalid references, duplicate payment recording and deletion of linked financial records.
- Keep dashboard totals from counting a purchase or expense and its payment transaction twice.
- Document accounting assumptions that the assignment does not define.

## 5. Sample Data and Submission Requirements

The final application needs repeatable sample data with at least 5 vendors, 15 expenses, 8 purchases and 10 payment transactions. The sample set must include cash and online payments, GST and non-GST records, all three purchase payment statuses and multiple expense categories.

The final submission also requires source code in a Git repository, a working local application, screenshots or a short recording, architecture notes, known limitations and setup instructions.

An AI Prompt Log is mandatory. It must preserve actual substantive prompts in chronological order, identify the tool used, include important follow-ups and debugging prompts, describe significant manual changes, and note where AI output needed correction. Secrets must not appear in the log.

## 6. Scope That Is Not Mandatory

Authentication and roles, advanced GST returns or ITC reconciliation, inventory, PDF invoices, payment gateways, bank statement integration, advanced accounting reports and cloud deployment are not required for the assignment's core evaluation.

## 7. What Phase 1 Implemented

### Project Structure and Configuration

- Created an npm workspaces monorepo with `frontend/`, `backend/` and `docs/`.
- Added root scripts for development, build, typecheck, Prisma validation/client generation and database migrations.
- Added environment examples and `.gitignore` rules for secrets, generated clients, dependencies and build output.
- Added local Vite-to-Express API proxy configuration.

### Frontend Foundation

- Created a React and TypeScript application with React Router and Tailwind CSS.
- Organized source into components, pages, layouts, services, hooks, types and utilities.
- Added a simple landing page with a health indicator that calls the API using Axios and validates its response with Zod.
- Installed Recharts and Lucide React for later feature phases. No dashboard or charts were implemented.

### Backend Foundation

- Created an Express 5 and TypeScript API with route, controller, service, middleware, validator, type and configuration layers.
- Added `GET /api/health`, JSON not-found/error handling, Helmet headers, request-size limits and configured CORS.
- Added Zod validation for backend environment configuration.
- Added a lazy Prisma Client factory using the PostgreSQL driver adapter. The health route does not connect to the database.

### Initial Database Design

- Added the four requested entities: Vendor, Expense, Purchase and Transaction.
- Used UUID primary keys, PostgreSQL decimal amounts, date/timestamp types, created/updated timestamps and explicit foreign keys.
- Linked purchases to vendors and transactions to purchases or expenses.
- Added GST/non-GST tax mode, purchase payment statuses and SQL checks for monetary totals and transaction references.
- Restricted deletion where purchase or transaction history depends on a record.
- Added an initial Prisma migration and architecture notes.

## 8. Verification and Current Database Status

The following checks passed:

- `npm install` completed; `npm audit` reported zero vulnerabilities.
- Prisma schema validation and client generation passed.
- TypeScript typechecks and production builds passed for both workspaces.
- The combined development command started the frontend and API without database credentials.
- The frontend, API health endpoint and Vite API proxy returned HTTP 200. An unknown API route returned the expected 404 response.

The PostgreSQL connection itself has not been tested. A PostgreSQL 17 Windows service was detected but was stopped, `backend/.env` was absent, no `DATABASE_URL` was configured, and `psql` was not on PATH. Before applying the migration, start the PostgreSQL service, create a database and application user, then set a real `DATABASE_URL` in `backend/.env`.

## 9. Work Reserved for Later Phases

No expense, purchase, vendor or transaction CRUD was implemented in Phase 1. There is no dashboard, chart, financial summary, sample business data or authentication.

Before full CRUD is built, the current schema should be aligned with several assignment fields:

- Vendor registration status is not yet stored.
- Purchase category is not yet stored.
- Expense bill reference is not yet stored. Payment method currently belongs to linked transactions rather than directly to the expense record.
- Transactions do not yet have an assignment-level type or description. The current exactly-one-parent rule also does not allow an unlinked Income transaction.
- Amount paid and balance due should be derived from linked transaction amounts, while the purchase status is updated atomically when payments change.

Recommended Phase 2 order is to align the schema and add a migration first, then build validated backend APIs and payment rules, followed by the frontend CRUD workflows. Dashboard calculations, charts, sample data and final end-to-end verification can follow once those records and payment flows are available.
