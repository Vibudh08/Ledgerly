import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'

interface DeleteConfirmationProps {
  title: string
  description: string
  consequence?: string
  busy: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteConfirmation({ title, description, consequence, busy, error, onCancel, onConfirm }: DeleteConfirmationProps) {
  return (
    <Modal description="This action cannot be undone." onClose={onCancel} title={title}>
      <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle aria-hidden="true" className="mt-0.5 shrink-0 text-amber-700" size={19} />
        <div>
          <p className="text-sm font-semibold text-amber-950">{description}</p>
          {consequence && <p className="mt-1 text-xs leading-5 text-amber-800">{consequence}</p>}
        </div>
      </div>
      {error && <p aria-live="polite" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button onClick={onCancel} variant="secondary">Cancel</Button>
        <Button busy={busy} onClick={onConfirm} variant="danger">Delete record</Button>
      </div>
    </Modal>
  )
}
