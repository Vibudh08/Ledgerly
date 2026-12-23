# Backend API Contract

All routes are under `/api`. Successful reads and writes return `{ "data": ... }`, except successful deletes which return `204 No Content`. Monetary values in JSON are decimal strings with two digits after the decimal point. Dates on vendors and transactions use ISO timestamps; expense and purchase dates use `YYYY-MM-DD`.

## Vendors

| Method and path | Request | Result |
| --- | --- | --- |
| `GET /vendors` | — | Vendors ordered by name. |
| `GET /vendors/:id` | UUID path parameter | One vendor or `404 VENDOR_NOT_FOUND`. |
| `POST /vendors` | `{ name, phone, registrationStatus, address, gstin?, email? }` | `201` and created vendor. |
| `PUT /vendors/:id` | Any subset of the create fields | Updated vendor. Supplied values are validated. |
| `DELETE /vendors/:id` | UUID path parameter | `204`; returns `409 VENDOR_HAS_PURCHASES` if purchases reference the vendor. |

Registration status is `REGISTERED`, `UNREGISTERED`, `COMPOSITION` or `UNKNOWN`. GSTIN is optional and unique when supplied. Phone must contain a digit. Vendor email is optional.

## Expenses

| Method and path | Request | Result |
| --- | --- | --- |
| `GET /expenses` | — | Expenses ordered newest first. |
| `GET /expenses/:id` | UUID path parameter | One expense or `404 EXPENSE_NOT_FOUND`. |
| `POST /expenses` | Full expense body below | `201` and created expense. |
| `PUT /expenses/:id` | Full expense body below | Replaces expense fields and synchronizes the linked transaction. |
| `DELETE /expenses/:id` | UUID path parameter | `204`; removes the expense and its mirror transaction atomically. |

Body:

```json
{
  "expenseDate": "2026-12-22",
  "description": "Electricity bill",
  "category": "Electricity",
  "amount": "100.00",
  "paymentMode": "UPI",
  "gstApplicable": true,
  "gstRate": "18",
  "billReference": "BILL-001",
  "notes": "December statement"
}
```

`category` must be one of `Rent`, `Electricity`, `Internet`, `Travel`, `Stationery`, `Maintenance`, `Employee Expenses` or `Miscellaneous`. Expense payment mode must be `CASH`, `UPI`, `BANK_TRANSFER` or `CARD`. `billReference` and `notes` may be omitted or null. The server derives `gstAmount`, `totalAmount` and `taxMode`. Non-GST requests must use zero or omit `gstRate`.

## Purchases

| Method and path | Request | Result |
| --- | --- | --- |
| `GET /purchases` | — | Purchases ordered newest first, each with derived amount paid and balance due. |
| `GET /purchases/:id` | UUID path parameter | One purchase or `404 PURCHASE_NOT_FOUND`. |
| `POST /purchases` | Full purchase body below | `201` and created purchase with `UNPAID` status. |
| `PUT /purchases/:id` | Full purchase body below | Updated invoice and recalculated status. |
| `DELETE /purchases/:id` | UUID path parameter | `204`; returns `409 PURCHASE_HAS_PAYMENTS` if any payment history exists. |

Body:

```json
{
  "purchaseDate": "2026-12-22",
  "vendorId": "6aa3ba8a-0d14-4b19-8100-bc5baaf3f95f",
  "invoiceNumber": "INV-1001",
  "category": "Office Supplies",
  "taxableAmount": "1000.00",
  "gstApplicable": true,
  "gstRate": "18",
  "notes": "Printer paper"
}
```

The vendor must exist. Invoice numbers are unique per vendor. The server derives GST amount and invoice total. `amountPaid` is the sum of linked purchase-payment transactions, `balanceDue` is the remaining balance, and status is `PAID`, `PARTIAL` or `UNPAID`. A total below the existing payment sum and payments above the balance are rejected.

## Transactions

| Method and path | Request | Result |
| --- | --- | --- |
| `GET /transactions` | — | Transactions ordered newest first. |
| `GET /transactions/:id` | UUID path parameter | One transaction or `404 TRANSACTION_NOT_FOUND`. |
| `POST /transactions` | One of the bodies below and an `Idempotency-Key` header | `201` for a new record, `200` when the same key replays the same request. |
| `PUT /transactions/:id` | `{ transactionDate, description, amount, paymentMode, reference?, remarks? }` | Updates the existing type and relationship; type and parent cannot be changed. |
| `DELETE /transactions/:id` | UUID path parameter | `204`; purchase-payment status is recalculated. Deleting an expense transaction also deletes its linked expense atomically. |

`INCOME` body (no parent):

```json
{
  "type": "INCOME",
  "transactionDate": "2026-12-22T10:00:00.000Z",
  "description": "Customer payment",
  "amount": "2500.00",
  "paymentMode": "BANK_TRANSFER",
  "reference": "RCPT-15",
  "remarks": "Invoice settlement"
}
```

Expense transaction body uses `type: "EXPENSE"` and a required `expenseId` UUID. The transaction must match the linked expense's total, payment mode and descriptive fields. Expense creation already makes this transaction; creating another returns `409 EXPENSE_TRANSACTION_EXISTS`.

Purchase payment body uses `type: "PURCHASE_PAYMENT"` and a required `purchaseId` UUID. It accepts the same other fields as the income body. Payment modes are `CASH`, `UPI`, `BANK_TRANSFER`, `CARD`, `CHEQUE` and `OTHER`. A payment and the purchase status update commit together. Overpayment returns `409 PURCHASE_OVERPAYMENT`.

For each transaction POST, send a UUID header such as `Idempotency-Key: a1de4990-50e4-4d6b-ae1c-3111667a3404`. This prevents retrying a request from recording the payment twice. Reusing the key with different fields returns `409 IDEMPOTENCY_KEY_REUSED`. `reference` is unique per purchase when supplied.

Purchase payment transactions are the source of truth for paid/balance totals. Expense transactions mirror `Expense` rows; financial summaries should count the expense row once and exclude its linked mirror from any additional expense sum. Income is unlinked. This phase has no internal-transfer or advance transaction types.

## Errors

Errors use one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request did not pass validation.",
    "details": [{ "path": ["amount"], "message": "Amount must be greater than zero." }]
  }
}
```

Validation and malformed JSON return `400`. Missing records return `404`. Duplicate values, linked-history restrictions, overpayments and serializable conflicts return `409`. Missing `DATABASE_URL` returns `503 DATABASE_NOT_CONFIGURED`. Unexpected server failures return a generic `500 INTERNAL_SERVER_ERROR` without database credentials or stack details.

## Validation and financial behavior

- IDs and `Idempotency-Key` values must be UUIDs.
- Amount inputs are decimal strings, positive, and limited to two fractional digits. The database stores `DECIMAL(14,2)`; calculated totals beyond that range return `422 AMOUNT_OUT_OF_RANGE`.
- GST rates are decimal strings from 0 through 100 with at most two fractional digits.
- Tax amount is rounded half-up to cents. The client must not send a total or tax amount for the server to trust.
- No request can create a transaction with the wrong combination of type and parent reference. PostgreSQL also enforces the same relationship combinations and foreign keys.

## Dashboard

All dashboard endpoints return the standard `{ "data": ... }` envelope. They accept an optional `range` query parameter with `all_time`, `this_month` or `this_year`; omitted `range` defaults to `all_time`. Calendar boundaries use UTC and include the start date while excluding the first instant of the next month or year. Invalid values return `400 VALIDATION_ERROR`.

### `GET /dashboard/summary`

Response data:

```json
{
  "range": "all_time",
  "totalExpenses": "118.00",
  "totalPurchases": "1000.00",
  "totalAmountPaid": "318.00",
  "totalOutstandingPayments": "760.00",
  "expenseCount": 1,
  "purchaseCount": 1,
  "purchasePaymentCount": 1
}
```

- `totalExpenses` sums `Expense.totalAmount` for expenses whose `expenseDate` is in range.
- `totalPurchases` sums purchase invoice totals for purchases whose `purchaseDate` is in range.
- `totalAmountPaid` is the filtered canonical expense total plus actual `PURCHASE_PAYMENT` transactions whose `transactionDate` is in range. `EXPENSE` mirror transactions and `INCOME` are excluded.
- `totalOutstandingPayments` sums the current outstanding balance of purchases whose `purchaseDate` is in range. It is a current balance, not a historical balance at the end of the selected period.

### `GET /dashboard/expense-breakdown`

Response data contains `range`, `totalAmount`, `expenseCount` and `categories`, an array of `{ category, amount, count }`. The eight assignment categories are returned even when their values are zero. Any legacy category in the database is included as an additional row so the total still reconciles.

### `GET /dashboard/payment-mode-breakdown`

Response data contains `range`, `totalAmount`, `expenseCount`, `cashTotal`, `onlineTotal`, `otherTotal`, `modes` and `comparison`. `modes` reports Cash, UPI, Bank transfer and Card separately. `comparison` groups Cash, Online / non-cash (UPI, Bank transfer and Card), and Other (Cheque and Other modes). Each entry includes an amount and record count.

### `GET /dashboard/purchase-gst-breakdown`

Response data contains `range` and `gst`, `nonGst` and `total` objects. Each object includes `count` and `invoiceValue`, summed from canonical Purchase records.

All monetary values are calculated with PostgreSQL numeric aggregates and Prisma Decimal, and are serialized as two-decimal strings. Empty ranges return `0.00` values, zero counts and labelled zero-value breakdown rows.
