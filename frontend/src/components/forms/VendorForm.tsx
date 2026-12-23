import { useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'
import { vendorFormSchema } from '../../validators/forms'
import type { Vendor, VendorWrite } from '../../types/resources'
import { getApiErrorMessage } from '../../services/errorMessage'
import { Button } from '../ui/Button'
import { SelectField, TextAreaField, TextField } from '../ui/FormControls'

interface VendorFormProps {
  initial?: Vendor | null
  onCancel: () => void
  onSave: (value: VendorWrite) => Promise<void>
}

const registrationOptions = [
  { value: 'REGISTERED', label: 'Registered' },
  { value: 'UNREGISTERED', label: 'Unregistered' },
  { value: 'COMPOSITION', label: 'Composition' },
  { value: 'UNKNOWN', label: 'Unknown' },
]

export function VendorForm({ initial, onCancel, onSave }: VendorFormProps) {
  const [values, setValues] = useState({
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    gstin: initial?.gstin ?? '',
    registrationStatus: initial?.registrationStatus ?? 'UNKNOWN',
    address: initial?.address ?? '',
    email: initial?.email ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const update = (field: keyof typeof values, value: string) => setValues((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    const result = vendorFormSchema.safeParse(values)
    if (!result.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of result.error.issues) nextErrors[String(issue.path[0] ?? 'form')] ??= issue.message
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setIsSaving(true)
    try {
      await onSave({
        name: result.data.name,
        phone: result.data.phone,
        gstin: result.data.gstin || null,
        registrationStatus: result.data.registrationStatus,
        address: result.data.address,
        email: result.data.email || null,
      })
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'The vendor could not be saved.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
      {submitError && <div aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800">{submitError}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField autoComplete="organization" error={errors.name} id="vendor-name" label="Vendor name" maxLength={160} onChange={(event) => update('name', event.target.value)} placeholder="Enter business name" required value={values.name} />
        <TextField autoComplete="tel" error={errors.phone} id="vendor-phone" label="Contact number" maxLength={30} onChange={(event) => update('phone', event.target.value)} placeholder="+91 98…" required value={values.phone} />
        <TextField autoCapitalize="characters" error={errors.gstin} id="vendor-gstin" label="GSTIN" maxLength={15} onChange={(event) => update('gstin', event.target.value.toUpperCase())} placeholder="Optional" value={values.gstin} />
        <SelectField error={errors.registrationStatus} id="vendor-status" label="Registration status" onChange={(event) => update('registrationStatus', event.target.value)} options={registrationOptions} required value={values.registrationStatus} />
        <TextField autoComplete="email" error={errors.email} id="vendor-email" label="Email" onChange={(event) => update('email', event.target.value)} placeholder="Optional" type="email" value={values.email} />
      </div>
      <TextAreaField autoComplete="street-address" error={errors.address} id="vendor-address" label="Address" maxLength={2_000} onChange={(event) => update('address', event.target.value)} placeholder="Enter vendor address" required rows={3} value={values.address} />
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} type="button" variant="secondary">Cancel</Button>
        <Button busy={isSaving} icon={<Save size={16} />} type="submit">{initial ? 'Save changes' : 'Add vendor'}</Button>
      </div>
    </form>
  )
}
