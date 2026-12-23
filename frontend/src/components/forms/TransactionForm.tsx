import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import type { Expense, Purchase, Transaction, TransactionType, TransactionWrite } from '../../types/resources'
import { transactionCreateFormSchema, transactionPaymentModes, transactionUpdateFormSchema } from '../../validators/forms'
import { formatCurrency, getTodayDate, toUtcTimestamp } from '../../utils/money'
import { getApiErrorMessage } from '../../services/errorMessage'
import { Button } from '../ui/Button'
import { SelectField, TextAreaField, TextField } from '../ui/FormControls'

export type TransactionDraft = TransactionWrite & { transactionDate: string }

interface TransactionFormProps {
  initial?: Transaction | null
  expenses: Expense[]
  purchases: Purchase[]
  transactions: Transaction[]
  onCancel: () => void
  onSave: (value: TransactionDraft, idempotencyKey?: string) => Promise<void>
}

const typeOptions = [
  { value: 'INCOME', label: 'Income' },
  { value: 'EXPENSE', label: 'Expense' },
  { value: 'PURCHASE_PAYMENT', label: 'Purchase payment' },
]
const paymentOptions = transactionPaymentModes.map((value) => ({ value, label: paymentLabel(value) }))

function paymentLabel(value: string) {
  return value === 'BANK_TRANSFER' ? 'Bank transfer' : value === 'CASH' ? 'Cash' : value === 'CARD' ? 'Card' : value === 'OTHER' ? 'Other' : value
}

function compareMoney(left: string, right: string): number {
  const cents = (value: string) => {
    const [whole, fraction = ''] = value.split('.')
    if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  }
  const a = cents(left)
  const b = cents(right)
  if (a === null || b === null) return 0
  return a < b ? -1 : a > b ? 1 : 0
}

export function TransactionForm({ initial, expenses, purchases, transactions, onCancel, onSave }: TransactionFormProps) {
  const pendingCreateKey = useRef<string | null>(null)
  const [values, setValues] = useState({
    type: initial?.type ?? 'INCOME',
    transactionDate: initial?.transactionDate.slice(0, 10) ?? getTodayDate(),
    description: initial?.description ?? '',
    amount: initial?.amount ?? '',
    paymentMode: initial?.paymentMode ?? 'CASH',
    reference: initial?.reference ?? '',
    remarks: initial?.remarks ?? '',
    expenseId: initial?.expenseId ?? '',
    purchaseId: initial?.purchaseId ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const isEditing = Boolean(initial)
  const selectedPurchase = purchases.find((purchase) => purchase.id === values.purchaseId)
  const currentPayment = initial?.type === 'PURCHASE_PAYMENT' ? initial.amount : '0.00'
  const paymentLimit = selectedPurchase ? (BigInt(selectedPurchase.balanceDue.split('.')[0] ?? '0') * 100n + BigInt((selectedPurchase.balanceDue.split('.')[1] ?? '').padEnd(2, '0')) + BigInt(currentPayment.split('.')[0] ?? '0') * 100n + BigInt((currentPayment.split('.')[1] ?? '').padEnd(2, '0'))) : 0n
  const availableExpenses = useMemo(() => {
    const linkedIds = new Set(transactions.filter((transaction) => transaction.type === 'EXPENSE' && transaction.expenseId).map((transaction) => transaction.expenseId))
    return expenses.filter((expense) => !linkedIds.has(expense.id) || expense.id === initial?.expenseId)
  }, [expenses, initial?.expenseId, transactions])
  const isNewExpenseMirror = !isEditing && values.type === 'EXPENSE'
  const availableTypePaymentModes = initial?.type === 'EXPENSE' || values.type === 'EXPENSE'
    ? paymentOptions.filter((option) => ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD'].includes(option.value))
    : paymentOptions

  const update = (field: keyof typeof values, value: string) => {
    pendingCreateKey.current = null
    setValues((current) => ({ ...current, [field]: value }))
  }

  function selectType(nextType: string) {
    pendingCreateKey.current = null
    setValues((current) => ({
      ...current,
      type: nextType as TransactionType,
      description: '',
      amount: '',
      paymentMode: 'CASH',
      reference: '',
      remarks: '',
      expenseId: '',
      purchaseId: '',
    }))
    setErrors({})
  }

  function selectExpense(id: string) {
    pendingCreateKey.current = null
    const expense = expenses.find((item) => item.id === id)
    if (!expense) {
      setValues((current) => ({ ...current, expenseId: id }))
      return
    }
    setValues((current) => ({
      ...current,
      expenseId: id,
      transactionDate: expense.expenseDate,
      description: expense.description,
      amount: expense.totalAmount,
      paymentMode: expense.paymentMode,
      reference: expense.billReference ?? '',
      remarks: expense.notes ?? '',
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    const common = {
      transactionDate: values.transactionDate,
      description: values.description,
      amount: values.amount,
      paymentMode: values.paymentMode,
      reference: values.reference,
      remarks: values.remarks,
    }

    if (isEditing && initial) {
      const result = transactionUpdateFormSchema.safeParse(common)
      if (!result.success) {
        setErrors(Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0] ?? 'form'), issue.message])))
        return
      }
      setErrors({})
      setIsSaving(true)
      try {
        const shared = { ...result.data, transactionDate: toUtcTimestamp(result.data.transactionDate), reference: result.data.reference || null, remarks: result.data.remarks || null }
        if (initial.type === 'EXPENSE' && initial.expenseId) await onSave({ ...shared, type: 'EXPENSE', expenseId: initial.expenseId })
        else if (initial.type === 'PURCHASE_PAYMENT' && initial.purchaseId) await onSave({ ...shared, type: 'PURCHASE_PAYMENT', purchaseId: initial.purchaseId })
        else await onSave({ ...shared, type: 'INCOME' })
      } catch (cause) {
        setSubmitError(getApiErrorMessage(cause, 'The transaction could not be saved.'))
      } finally {
        setIsSaving(false)
      }
      return
    }

    const draft = values.type === 'INCOME'
      ? { ...common, type: 'INCOME' as const }
      : values.type === 'EXPENSE'
        ? { ...common, type: 'EXPENSE' as const, expenseId: values.expenseId }
        : { ...common, type: 'PURCHASE_PAYMENT' as const, purchaseId: values.purchaseId }
    const result = transactionCreateFormSchema.safeParse(draft)
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0] ?? 'form'), issue.message])))
      return
    }

    if (result.data.type === 'PURCHASE_PAYMENT' && selectedPurchase && compareMoney(result.data.amount, formatCents(paymentLimit)) > 0) {
      setErrors({ amount: `Payment cannot exceed the available balance of ${formatCurrency(formatCents(paymentLimit))}.` })
      return
    }
    setErrors({})
    const idempotencyKey = pendingCreateKey.current ?? crypto.randomUUID()
    pendingCreateKey.current = idempotencyKey
    setIsSaving(true)
    try {
      await onSave({ ...result.data, transactionDate: toUtcTimestamp(result.data.transactionDate), reference: result.data.reference || null, remarks: result.data.remarks || null }, idempotencyKey)
      pendingCreateKey.current = null
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'The transaction could not be saved.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
      {submitError && <div aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</div>}
      {!isEditing && <SelectField error={errors.type} id="transaction-type" label="Transaction type" onChange={(event) => selectType(event.target.value)} options={typeOptions} required value={values.type} />}
      {values.type === 'EXPENSE' && (
        <SelectField disabled={isEditing} error={errors.expenseId} id="transaction-expense" label="Linked expense" onChange={(event) => selectExpense(event.target.value)} options={availableExpenses.map((expense) => ({ value: expense.id, label: `${expense.description} · ${formatCurrency(expense.totalAmount)}` }))} placeholder="Select an expense" required value={values.expenseId} />
      )}
      {values.type === 'EXPENSE' && !isEditing && availableExpenses.length === 0 && <p className="-mt-3 text-xs leading-5 text-slate-500">Expenses created in this system already have a linked mirror transaction. There are no unlinked expense records available to attach.</p>}
      {values.type === 'PURCHASE_PAYMENT' && (
        <SelectField disabled={isEditing} error={errors.purchaseId} id="transaction-purchase" label="Linked purchase" onChange={(event) => update('purchaseId', event.target.value)} options={purchases.map((purchase) => ({ value: purchase.id, label: `${purchase.invoiceNumber ?? 'No invoice'} · due ${formatCurrency(purchase.balanceDue)}` }))} placeholder="Select a purchase" required value={values.purchaseId} />
      )}
      {isNewExpenseMirror && values.expenseId && <p className="rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-3 text-xs leading-5 text-indigo-800">Expense transactions mirror the selected expense, so its date, description, amount and payment details are filled in and locked.</p>}
      {values.type === 'PURCHASE_PAYMENT' && selectedPurchase && <p className="rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900">Available to pay: <strong>{formatCurrency(formatCents(paymentLimit))}</strong>. The backend will enforce the remaining balance.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField disabled={isNewExpenseMirror} error={errors.transactionDate} id="transaction-date" label="Date" onChange={(event) => update('transactionDate', event.target.value)} required type="date" value={values.transactionDate} />
        <TextField disabled={isNewExpenseMirror} error={errors.amount} hint={initial?.type === 'EXPENSE' ? 'To change an expense total, edit the expense so GST can be recalculated.' : undefined} id="transaction-amount" inputMode="decimal" label="Amount" onChange={(event) => update('amount', event.target.value)} placeholder="0.00" required value={values.amount} />
      </div>
      <TextField disabled={isNewExpenseMirror} error={errors.description} id="transaction-description" label="Description" maxLength={200} onChange={(event) => update('description', event.target.value)} required value={values.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField disabled={isNewExpenseMirror} error={errors.paymentMode} id="transaction-payment-mode" label="Payment mode" onChange={(event) => update('paymentMode', event.target.value)} options={availableTypePaymentModes} required value={values.paymentMode} />
        <TextField disabled={isNewExpenseMirror} error={errors.reference} id="transaction-reference" label="Reference" maxLength={120} onChange={(event) => update('reference', event.target.value)} placeholder="Optional" value={values.reference} />
      </div>
      <TextAreaField disabled={isNewExpenseMirror} error={errors.remarks} id="transaction-remarks" label="Remarks" maxLength={2_000} onChange={(event) => update('remarks', event.target.value)} placeholder="Optional notes" rows={2} value={values.remarks} />
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} type="button" variant="secondary">Cancel</Button>
        <Button busy={isSaving} icon={<Save size={16} />} type="submit">{initial ? 'Save changes' : 'Add transaction'}</Button>
      </div>
    </form>
  )
}

function formatCents(cents: bigint): string {
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`
}
