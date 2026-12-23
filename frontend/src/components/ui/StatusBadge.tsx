import type { PurchasePaymentStatus, RegistrationStatus, TransactionType } from '../../types/resources'

const statusStyles: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  PARTIAL: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  UNPAID: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  REGISTERED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  UNREGISTERED: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  COMPOSITION: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  UNKNOWN: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  INCOME: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  EXPENSE: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  PURCHASE_PAYMENT: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
}

const statusLabels: Record<string, string> = {
  PAID: 'Paid', PARTIAL: 'Partial', UNPAID: 'Unpaid',
  REGISTERED: 'Registered', UNREGISTERED: 'Unregistered', COMPOSITION: 'Composition', UNKNOWN: 'Unknown',
  INCOME: 'Income', EXPENSE: 'Expense', PURCHASE_PAYMENT: 'Purchase payment',
}

export function StatusBadge({ status }: { status: PurchasePaymentStatus | RegistrationStatus | TransactionType }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${statusStyles[status]}`}>{statusLabels[status]}</span>
}
