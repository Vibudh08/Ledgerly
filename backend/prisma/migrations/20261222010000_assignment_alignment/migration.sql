DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM "Vendor"
        WHERE "phone" IS NULL OR BTRIM("phone") = ''
           OR "address" IS NULL OR BTRIM("address") = ''
    ) THEN
        RAISE EXCEPTION 'A vendor is missing a phone number or address. Fill the existing fields without deleting vendor records, then retry this migration.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM "Purchase"
        WHERE "invoiceNumber" IS NOT NULL
        GROUP BY "vendorId", "invoiceNumber"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate vendor invoice numbers exist. Resolve them without deleting purchase records, then retry this migration.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM "Transaction"
        WHERE "purchaseId" IS NOT NULL AND "reference" IS NOT NULL
        GROUP BY "purchaseId", "reference"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate payment references exist for a purchase. Resolve them without deleting transaction records, then retry this migration.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM "Transaction"
        WHERE "expenseId" IS NOT NULL
        GROUP BY "expenseId"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Multiple transactions reference the same expense. Reconcile these records without deleting them, then retry this migration.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "Transaction" AS transaction_record
        JOIN "Expense" AS expense_record ON expense_record."id" = transaction_record."expenseId"
        WHERE transaction_record."amount" <> expense_record."totalAmount"
    ) THEN
        RAISE EXCEPTION 'An expense transaction amount differs from its expense total. Reconcile the values without deleting either record, then retry this migration.';
    END IF;

    IF EXISTS (
        SELECT purchase_record."id"
        FROM "Purchase" AS purchase_record
        JOIN "Transaction" AS transaction_record ON transaction_record."purchaseId" = purchase_record."id"
        GROUP BY purchase_record."id", purchase_record."totalAmount"
        HAVING SUM(transaction_record."amount") > purchase_record."totalAmount"
    ) THEN
        RAISE EXCEPTION 'Existing purchase payments exceed at least one invoice total. Reconcile these records without deleting them, then retry this migration.';
    END IF;
END $$;

CREATE TYPE "VendorRegistrationStatus" AS ENUM ('REGISTERED', 'UNREGISTERED', 'COMPOSITION', 'UNKNOWN');
CREATE TYPE "TransactionType" AS ENUM ('INCOME', 'EXPENSE', 'PURCHASE_PAYMENT');

ALTER TABLE "Vendor"
    ADD COLUMN "registrationStatus" "VendorRegistrationStatus" NOT NULL DEFAULT 'UNKNOWN',
    ALTER COLUMN "phone" SET NOT NULL,
    ALTER COLUMN "address" SET NOT NULL;

ALTER TABLE "Expense"
    ADD COLUMN "paymentMode" "TransactionMethod" NOT NULL DEFAULT 'OTHER',
    ADD COLUMN "billReference" VARCHAR(120);

ALTER TABLE "Purchase"
    ADD COLUMN "category" VARCHAR(80) NOT NULL DEFAULT 'general';

ALTER TABLE "Transaction" RENAME COLUMN "method" TO "paymentMode";
ALTER TABLE "Transaction" RENAME COLUMN "notes" TO "remarks";

ALTER TABLE "Transaction"
    ADD COLUMN "type" "TransactionType" NOT NULL DEFAULT 'EXPENSE',
    ADD COLUMN "description" VARCHAR(200) NOT NULL DEFAULT 'Legacy transaction',
    ADD COLUMN "idempotencyKey" UUID;

UPDATE "Transaction"
SET
    "type" = CASE
        WHEN "purchaseId" IS NOT NULL THEN 'PURCHASE_PAYMENT'::"TransactionType"
        WHEN "expenseId" IS NOT NULL THEN 'EXPENSE'::"TransactionType"
        ELSE 'INCOME'::"TransactionType"
    END,
    "description" = CASE
        WHEN "purchaseId" IS NOT NULL THEN 'Legacy purchase payment'
        WHEN "expenseId" IS NOT NULL THEN 'Legacy expense payment'
        ELSE 'Legacy income'
    END,
    "idempotencyKey" = gen_random_uuid();

ALTER TABLE "Transaction"
    ALTER COLUMN "type" DROP DEFAULT,
    ALTER COLUMN "description" DROP DEFAULT,
    ALTER COLUMN "idempotencyKey" SET NOT NULL,
    DROP CONSTRAINT "Transaction_exactly_one_parent";

UPDATE "Expense" AS expense_record
SET
    "paymentMode" = transaction_record."paymentMode",
    "billReference" = transaction_record."reference"
FROM "Transaction" AS transaction_record
WHERE transaction_record."expenseId" = expense_record."id";

UPDATE "Transaction" AS transaction_record
SET "description" = expense_record."description"
FROM "Expense" AS expense_record
WHERE transaction_record."expenseId" = expense_record."id";

INSERT INTO "Transaction" (
    "id", "type", "transactionDate", "description", "amount", "paymentMode",
    "reference", "idempotencyKey", "purchaseId", "expenseId", "remarks",
    "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid(), 'EXPENSE'::"TransactionType", expense_record."expenseDate"::TIMESTAMP AT TIME ZONE 'UTC',
    expense_record."description", expense_record."totalAmount", expense_record."paymentMode",
    expense_record."billReference", gen_random_uuid(), NULL, expense_record."id",
    expense_record."notes", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Expense" AS expense_record
WHERE NOT EXISTS (
    SELECT 1
    FROM "Transaction" AS transaction_record
    WHERE transaction_record."expenseId" = expense_record."id"
);

UPDATE "Purchase" AS purchase_record
SET "paymentStatus" = CASE
    WHEN COALESCE(payment_totals."amountPaid", 0) = 0 THEN 'UNPAID'::"PurchasePaymentStatus"
    WHEN COALESCE(payment_totals."amountPaid", 0) >= purchase_record."totalAmount" THEN 'PAID'::"PurchasePaymentStatus"
    ELSE 'PARTIAL'::"PurchasePaymentStatus"
END
FROM (
    SELECT "purchaseId", SUM("amount") AS "amountPaid"
    FROM "Transaction"
    WHERE "type" = 'PURCHASE_PAYMENT'
    GROUP BY "purchaseId"
) AS payment_totals
WHERE payment_totals."purchaseId" = purchase_record."id";

UPDATE "Purchase"
SET "paymentStatus" = 'UNPAID'
WHERE NOT EXISTS (
    SELECT 1
    FROM "Transaction" AS transaction_record
    WHERE transaction_record."purchaseId" = "Purchase"."id"
      AND transaction_record."type" = 'PURCHASE_PAYMENT'
);

CREATE UNIQUE INDEX "Purchase_vendorId_invoiceNumber_key"
    ON "Purchase"("vendorId", "invoiceNumber");
CREATE UNIQUE INDEX "Transaction_idempotencyKey_key"
    ON "Transaction"("idempotencyKey");
CREATE UNIQUE INDEX "Transaction_expenseId_key"
    ON "Transaction"("expenseId");
CREATE UNIQUE INDEX "Transaction_purchaseId_reference_key"
    ON "Transaction"("purchaseId", "reference");
CREATE INDEX "Transaction_type_transactionDate_idx"
    ON "Transaction"("type", "transactionDate");

ALTER TABLE "Transaction"
    ADD CONSTRAINT "Transaction_reference_matches_type" CHECK (
        ("type" = 'INCOME' AND "purchaseId" IS NULL AND "expenseId" IS NULL)
        OR ("type" = 'EXPENSE' AND "purchaseId" IS NULL AND "expenseId" IS NOT NULL)
        OR ("type" = 'PURCHASE_PAYMENT' AND "purchaseId" IS NOT NULL AND "expenseId" IS NULL)
    );
