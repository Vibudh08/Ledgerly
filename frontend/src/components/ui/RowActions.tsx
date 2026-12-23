import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'

interface RowActionsProps {
  onView: () => void
  onEdit: () => void
  onDelete: () => void
}

export function RowActions({ onView, onEdit, onDelete }: RowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <ActionButton label="View details" onClick={onView}><Eye size={15} /></ActionButton>
      <ActionButton label="Edit record" onClick={onEdit}><Pencil size={14} /></ActionButton>
      <ActionButton label="Delete record" onClick={onDelete} danger><Trash2 size={14} /></ActionButton>
    </div>
  )
}

function ActionButton({ label, onClick, children, danger = false }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return <button aria-label={label} className={`flex size-8 items-center justify-center rounded-lg transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100 ${danger ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600' : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-700'}`} onClick={onClick} type="button">{children}</button>
}
