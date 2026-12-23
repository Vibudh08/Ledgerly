CREATE TYPE "TaxMode" AS ENUM ('GST', 'NON_GST');
CREATE TYPE "PurchasePaymentStatus" AS ENUM ('PAID', 'PARTIAL', 'UNPAID');
CREATE TYPE "TransactionMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'CARD', 'UPI', 'CHEQUE', 'OTHER');

CREATE TABLE "Vendor" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(160) NOT NULL,
    "gstin" VARCHAR(15),
    "email" VARCHAR(254),
    "phone" VARCHAR(30),
    "address" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Expense" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "description" VARCHAR(200) NOT NULL,
    "category" VARCHAR(80) NOT NULL DEFAULT 'general',
    "expenseDate" DATE NOT NULL,
    "taxMode" "TaxMode" NOT NULL DEFAULT 'NON_GST',
    "gstin" VARCHAR(15),
    "baseAmount" DECIMAL(14,2) NOT NULL,
    "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "gstAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(14,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Expense_amounts_nonnegative" CHECK (
        "baseAmount" >= 0 AND "gstAmount" >= 0 AND "totalAmount" >= 0
    ),
    CONSTRAINT "Expense_gst_rate_range" CHECK ("gstRate" >= 0 AND "gstRate" <= 100),
    CONSTRAINT "Expense_total_matches_components" CHECK ("totalAmount" = "baseAmount" + "gstAmount"),
    CONSTRAINT "Expense_non_gst_without_tax" CHECK (
        "taxMode" = 'GST' OR ("gstRate" = 0 AND "gstAmount" = 0)
    )
);

CREATE TABLE "Purchase" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "vendorId" UUID NOT NULL,
    "invoiceNumber" VARCHAR(100),
    "purchaseDate" DATE NOT NULL,
    "taxMode" "TaxMode" NOT NULL DEFAULT 'NON_GST',
    "gstRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "baseAmount" DECIMAL(14,2) NOT NULL,
    "gstAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(14,2) NOT NULL,
    "paymentStatus" "PurchasePaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Purchase_amounts_nonnegative" CHECK (
        "baseAmount" >= 0 AND "gstAmount" >= 0 AND "totalAmount" >= 0
    ),
    CONSTRAINT "Purchase_gst_rate_range" CHECK ("gstRate" >= 0 AND "gstRate" <= 100),
    CONSTRAINT "Purchase_total_matches_components" CHECK ("totalAmount" = "baseAmount" + "gstAmount"),
    CONSTRAINT "Purchase_non_gst_without_tax" CHECK (
        "taxMode" = 'GST' OR ("gstRate" = 0 AND "gstAmount" = 0)
    )
);

CREATE TABLE "Transaction" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transactionDate" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" "TransactionMethod" NOT NULL,
    "reference" VARCHAR(120),
    "purchaseId" UUID,
    "expenseId" UUID,
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Transaction_amount_positive" CHECK ("amount" > 0),
    CONSTRAINT "Transaction_exactly_one_parent" CHECK (
        ("purchaseId" IS NULL) <> ("expenseId" IS NULL)
    )
);

CREATE UNIQUE INDEX "Vendor_gstin_key" ON "Vendor"("gstin");
CREATE INDEX "Expense_expenseDate_idx" ON "Expense"("expenseDate");
CREATE INDEX "Purchase_vendorId_purchaseDate_idx" ON "Purchase"("vendorId", "purchaseDate");
CREATE INDEX "Purchase_paymentStatus_idx" ON "Purchase"("paymentStatus");
CREATE INDEX "Transaction_purchaseId_transactionDate_idx" ON "Transaction"("purchaseId", "transactionDate");
CREATE INDEX "Transaction_expenseId_transactionDate_idx" ON "Transaction"("expenseId", "transactionDate");

ALTER TABLE "Purchase"
    ADD CONSTRAINT "Purchase_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Transaction"
    ADD CONSTRAINT "Transaction_purchaseId_fkey"
    FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "Transaction_expenseId_fkey"
    FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
