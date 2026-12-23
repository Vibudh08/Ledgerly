import { useMemo, useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import type { Purchase, PurchaseWrite, Vendor } from '../../types/resources'
import { estimateTax, formatCurrency, getTodayDate } from '../../utils/money'
import { getApiErrorMessage } from '../../services/errorMessage'
import { purchaseFormSchema } from '../../validators/forms'
import { Button } from '../ui/Button'
import { CheckField, SelectField, TextAreaField, TextField } from '../ui/FormControls'

interface PurchaseFormProps {
  initial?: Purchase | null
  vendors: Vendor[]
  onCancel: () => void
  onSave: (value: PurchaseWrite) => Promise<void>
}

export function PurchaseForm({ initial, vendors, onCancel, onSave }: PurchaseFormProps) {
  const [values, setValues] = useState({
    purchaseDate: initial?.purchaseDate ?? getTodayDate(),
    vendorId: initial?.vendorId ?? '',
    invoiceNumber: initial?.invoiceNumber ?? '',
    category: initial?.category ?? '',
    taxableAmount: initial?.taxableAmount ?? '',
    gstApplicable: initial?.gstApplicable ?? false,
    gstRate: initial?.gstRate ?? '0',
    notes: initial?.notes ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const estimate = useMemo(() => estimateTax(values.taxableAmount, values.gstApplicable, values.gstRate), [values.taxableAmount, values.gstApplicable, values.gstRate])
  const update = (field: keyof typeof values, value: string | boolean) => setValues((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    const result = purchaseFormSchema.safeParse(values)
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
      await onSave({ ...input, notes: input.notes || null })
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'The purchase could not be saved.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
      {submitError && <div aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField error={errors.purchaseDate} id="purchase-date" label="Purchase date" onChange={(event) => update('purchaseDate', event.target.value)} required type="date" value={values.purchaseDate} />
        <SelectField error={errors.vendorId} id="purchase-vendor" label="Vendor" onChange={(event) => update('vendorId', event.target.value)} options={vendors.map((vendor) => ({ value: vendor.id, label: vendor.name }))} placeholder="Select a vendor" required value={values.vendorId} />
        <TextField error={errors.invoiceNumber} id="purchase-invoice-number" label="Invoice number" maxLength={100} onChange={(event) => update('invoiceNumber', event.target.value)} placeholder="Vendor invoice number" required value={values.invoiceNumber} />
        <TextField error={errors.category} id="purchase-category" label="Category" maxLength={80} onChange={(event) => update('category', event.target.value)} placeholder="Office supplies" required value={values.category} />
      </div>
      <TextField error={errors.taxableAmount} id="purchase-taxable-amount" inputMode="decimal" label="Taxable amount" onChange={(event) => update('taxableAmount', event.target.value)} placeholder="0.00" required value={values.taxableAmount} />
      <CheckField checked={values.gstApplicable} description="GST amount and invoice total below are estimates; the backend calculates the saved values." id="purchase-gst" label="GST is applicable" onChange={(event) => setValues((current) => ({ ...current, gstApplicable: event.target.checked, gstRate: event.target.checked ? current.gstRate : '0' }))} />
      {values.gstApplicable && <TextField error={errors.gstRate} id="purchase-gst-rate" inputMode="decimal" label="GST rate (%)" onChange={(event) => update('gstRate', event.target.value)} placeholder="18" required value={values.gstRate} />}
      <div className="grid gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:grid-cols-3">
        <EstimateItem label="Taxable amount" value={formatCurrency(values.taxableAmount)} />
        <EstimateItem label="GST estimate" value={formatCurrency(estimate.gstAmount)} />
        <EstimateItem label="Invoice total estimate" value={formatCurrency(estimate.totalAmount)} strong />
      </div>
      <TextAreaField error={errors.notes} id="purchase-notes" label="Notes" maxLength={2_000} onChange={(event) => update('notes', event.target.value)} placeholder="Optional purchase notes" rows={2} value={values.notes} />
      <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600">Payment amount and payment status are calculated from purchase-payment transactions. Add or remove payments in the Transactions page.</p>
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} type="button" variant="secondary">Cancel</Button>
        <Button busy={isSaving} icon={<Save size={16} />} type="submit">{initial ? 'Save changes' : 'Add purchase'}</Button>
      </div>
    </form>
  )
}

function EstimateItem({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <div><p className="text-[10px] font-bold uppercase tracking-[0.11em] text-slate-500">{label}</p><p className={`mt-1.5 text-sm ${strong ? 'font-bold text-indigo-950' : 'font-semibold text-slate-700'}`}>{value}</p></div>
}
