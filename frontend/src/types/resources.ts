export type RegistrationStatus = 'REGISTERED' | 'UNREGISTERED' | 'COMPOSITION' | 'UNKNOWN'
export type ExpenseCategory = 'Rent' | 'Electricity' | 'Internet' | 'Travel' | 'Stationery' | 'Maintenance' | 'Employee Expenses' | 'Miscellaneous'
export type ExpensePaymentMode = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CARD'
export type PaymentMode = ExpensePaymentMode | 'CHEQUE' | 'OTHER'
export type TransactionType = 'INCOME' | 'EXPENSE' | 'PURCHASE_PAYMENT'
export type PurchasePaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID'

export interface Vendor {
  id: string
  name: string
  phone: string
  gstin: string | null
  registrationStatus: RegistrationStatus
  address: string
  email: string | null
  createdAt: string
  updatedAt: string
}

export interface Expense {
  id: string
  expenseDate: string
  description: string
  category: ExpenseCategory
  amount: string
  gstApplicable: boolean
  gstRate: string
  gstAmount: string
  totalAmount: string
  paymentMode: ExpensePaymentMode
  billReference: string | null
  notes: string | null
  gstin: string | null
  createdAt: string
  updatedAt: string
}

export interface Purchase {
  id: string
  vendorId: string
  invoiceNumber: string | null
  category: string
  purchaseDate: string
  taxableAmount: string
  gstApplicable: boolean
  gstRate: string
  gstAmount: string
  invoiceTotal: string
  amountPaid: string
  balanceDue: string
  paymentStatus: PurchasePaymentStatus
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface Transaction {
  id: string
  type: TransactionType
  transactionDate: string
  description: string
  amount: string
  paymentMode: PaymentMode
  reference: string | null
  idempotencyKey: string
  purchaseId: string | null
  expenseId: string | null
  remarks: string | null
  createdAt: string
  updatedAt: string
}

export interface VendorWrite {
  name: string
  phone: string
  gstin: string | null
  registrationStatus: RegistrationStatus
  address: string
  email: string | null
}

export interface ExpenseWrite {
  expenseDate: string
  description: string
  category: ExpenseCategory
  amount: string
  paymentMode: ExpensePaymentMode
  gstApplicable: boolean
  gstRate: string
  billReference: string | null
  notes: string | null
}

export interface PurchaseWrite {
  purchaseDate: string
  vendorId: string
  invoiceNumber: string
  category: string
  taxableAmount: string
  gstApplicable: boolean
  gstRate: string
  notes: string | null
}

export interface TransactionFields {
  transactionDate: string
  description: string
  amount: string
  paymentMode: PaymentMode
  reference: string | null
  remarks: string | null
}

export type TransactionWrite =
  | (TransactionFields & { type: 'INCOME' })
  | (TransactionFields & { type: 'EXPENSE'; expenseId: string })
  | (TransactionFields & { type: 'PURCHASE_PAYMENT'; purchaseId: string })

export type TransactionUpdate = TransactionFields
