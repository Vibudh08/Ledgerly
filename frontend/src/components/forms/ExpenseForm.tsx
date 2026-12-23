import { useMemo, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import type { Expense, ExpensePaymentMode, ExpenseWrite } from '../../types/resources'
import { estimateTax, formatCurrency, getTodayDate } from '../../utils/money'
import { expenseCategories, expenseFormSchema } from '../../validators/forms'
import { getApiErrorMessage } from '../../services/errorMessage'
import { Button } from '../ui/Button'
import { CheckField, SelectField, TextAreaField, TextField } from '../ui/FormControls'

interface ExpenseFormProps {
  initial?: Expense | null
  onCancel: () => void
  onSave: (value: ExpenseWrite) => Promise<void>
}

const paymentOptions = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CARD', label: 'Card' },
]

export function ExpenseForm({ initial, onCancel, onSave }: ExpenseFormProps) {
  const [values, setValues] = useState({
    expenseDate: initial?.expenseDate ?? getTodayDate(),
    description: initial?.description ?? '',
    category: initial?.category ?? expenseCategories[0],
    amount: initial?.amount ?? '',
    paymentMode: initial?.paymentMode ?? 'CASH',
    gstApplicable: initial?.gstApplicable ?? false,
    gstRate: initial?.gstRate ?? '0',
    billReference: initial?.billReference ?? '',
    notes: initial?.notes ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const estimate = useMemo(() => estimateTax(values.amount, values.gstApplicable, values.gstRate), [values.amount, values.gstApplicable, values.gstRate])
  const update = (field: keyof typeof values, value: string | boolean) => setValues((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    const result = expenseFormSchema.safeParse(values)
    if (!result.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of result.error.issues) nextErrors[String(issue.path[0] ?? 'form')] ??= issue.message
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setIsSaving(true)
    try {
      const input = result.data
      await onSave({
        ...input,
        paymentMode: input.paymentMode as ExpensePaymentMode,
        billReference: input.billReference || null,
        notes: input.notes || null,
      })
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'The expense could not be saved.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
      {submitError && <div aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField error={errors.expenseDate} id="expense-date" label="Date" onChange={(event) => update('expenseDate', event.target.value)} required type="date" value={values.expenseDate} />
        <SelectField error={errors.category} id="expense-category" label="Category" onChange={(event) => update('category', event.target.value)} options={expenseCategories.map((category) => ({ value: category, label: category }))} required value={values.category} />
      </div>
      <TextField error={errors.description} id="expense-description" label="Description" maxLength={200} onChange={(event) => update('description', event.target.value)} placeholder="What was this expense for?" required value={values.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField error={errors.amount} id="expense-amount" inputMode="decimal" label="Base amount" onChange={(event) => update('amount', event.target.value)} placeholder="0.00" required value={values.amount} />
        <SelectField error={errors.paymentMode} id="expense-payment-mode" label="Payment mode" onChange={(event) => update('paymentMode', event.target.value)} options={paymentOptions} required value={values.paymentMode} />
      </div>
      <CheckField checked={values.gstApplicable} description="GST amount and final total are estimated below. The backend calculates the saved values." id="expense-gst" label="GST is applicable" onChange={(event) => setValues((current) => ({ ...current, gstApplicable: event.target.checked, gstRate: event.target.checked ? current.gstRate : '0' }))} />
      {values.gstApplicable && <TextField error={errors.gstRate} id="expense-gst-rate" inputMode="decimal" label="GST rate (%)" onChange={(event) => update('gstRate', event.target.value)} placeholder="18" required value={values.gstRate} />}
      <div className="grid gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:grid-cols-3">
        <EstimateItem label="Base amount" value={formatCurrency(values.amount)} />
        <EstimateItem label="GST estimate" value={formatCurrency(estimate.gstAmount)} />
        <EstimateItem label="Estimated total" value={formatCurrency(estimate.totalAmount)} strong />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField error={errors.billReference} id="expense-bill-reference" label="Bill reference" maxLength={120} onChange={(event) => update('billReference', event.target.value)} placeholder="Optional" value={values.billReference} />
        <TextAreaField error={errors.notes} id="expense-notes" label="Notes" maxLength={2_000} onChange={(event) => update('notes', event.target.value)} placeholder="Optional notes" rows={2} value={values.notes} />
      </div>
      <FormActions isSaving={isSaving} onCancel={onCancel} saveLabel={initial ? 'Save changes' : 'Add expense'} />
    </form>
  )
}

function EstimateItem({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div><p className="text-[10px] font-bold uppercase tracking-[0.11em] text-slate-500">{label}</p><p className={`mt-1.5 text-sm ${strong ? 'font-bold text-indigo-950' : 'font-semibold text-slate-700'}`}>{value}</p></div>
}

function FormActions({ isSaving, onCancel, saveLabel }: { isSaving: boolean; onCancel: () => void; saveLabel: string }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
      <Button onClick={onCancel} type="button" variant="secondary">Cancel</Button>
      <Button busy={isSaving} icon={<Save size={16} />} type="submit">{saveLabel}</Button>
    </div>
  )
}
