import { useState } from 'react'
import { Plus } from 'lucide-react'
import { ExpenseForm } from '../components/forms/ExpenseForm'
import { useNotify } from '../components/ui/NotificationProvider'
import { RecordDetailSkeleton } from '../components/skeletons/SkeletonBlock'
import { ExpenseTableSkeleton } from '../components/skeletons/ExpenseTableSkeleton'
import { Button } from '../components/ui/Button'
import { DataTable, type DataColumn } from '../components/ui/DataTable'
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation'
import { DetailList } from '../components/ui/DetailList'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { RowActions } from '../components/ui/RowActions'
import { useCollection } from '../hooks/useCollection'
import { getApiErrorMessage } from '../services/errorMessage'
import { expenseService } from '../services/expenseService'
import type { Expense, ExpenseWrite } from '../types/resources'
import { formatCurrency } from '../utils/money'

export function ExpensesPage() {
  const { items: expenses, isLoading, error, reload } = useCollection(expenseService.list)
  const notify = useNotify()
  const [active, setActive] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selected, setSelected] = useState<Expense | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Expense | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  function create() { setSelected(null); setActive('create') }
  function edit(expense: Expense) { setSelected(expense); setActive('edit') }
  async function view(expense: Expense) {
    setSelected(null); setDetailError(null); setDetailLoading(true); setActive('view')
    try { setSelected(await expenseService.get(expense.id)) }
    catch (cause) { setDetailError(getApiErrorMessage(cause, 'Expense details could not be loaded.')) }
    finally { setDetailLoading(false) }
  }

  async function save(input: ExpenseWrite) {
    if (active === 'edit' && selected) {
      await expenseService.update(selected.id, input)
      notify.success('Expense updated.')
    } else {
      await expenseService.create(input)
      notify.success('Expense added.')
    }
    setActive(null)
    await reload()
  }

  async function confirmDelete() {
    if (!deleting) return
    setIsDeleting(true); setDeleteError(null)
    try {
      await expenseService.remove(deleting.id)
      notify.success('Expense deleted.')
      setDeleting(null)
      await reload()
    } catch (cause) {
      const message = getApiErrorMessage(cause, 'The expense could not be deleted.')
      setDeleteError(message); notify.error(message)
    } finally { setIsDeleting(false) }
  }

  const columns: DataColumn<Expense>[] = [
    { key: 'expense', header: 'Expense', cell: (expense) => <div><p className="font-bold text-slate-900">{expense.description}</p><p className="mt-0.5 text-xs text-slate-500">{expense.expenseDate}</p></div> },
    { key: 'category', header: 'Category', cell: (expense) => <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{expense.category}</span> },
    { key: 'amount', header: 'Base amount', cell: (expense) => <span className="font-medium tabular-nums">{formatCurrency(expense.amount)}</span> },
    { key: 'tax', header: 'GST', cell: (expense) => expense.gstApplicable ? <span className="text-xs font-medium text-slate-700">{formatCurrency(expense.gstAmount)} <span className="text-slate-400">({expense.gstRate}%)</span></span> : <span className="text-xs text-slate-400">Non-GST</span> },
    { key: 'total', header: 'Total', cell: (expense) => <span className="font-bold tabular-nums text-slate-900">{formatCurrency(expense.totalAmount)}</span> },
    { key: 'payment', header: 'Payment', cell: (expense) => <span className="text-xs font-semibold text-slate-600">{expense.paymentMode === 'BANK_TRANSFER' ? 'Bank transfer' : expense.paymentMode}</span> },
    { key: 'actions', header: 'Actions', className: 'text-right', cell: (expense) => <RowActions onDelete={() => { setDeleteError(null); setDeleting(expense) }} onEdit={() => edit(expense)} onView={() => void view(expense)} /> },
  ]

  return (
    <>
      <PageHeader action={<Button icon={<Plus size={16} />} onClick={create}>Add expense</Button>} description="Record operating costs and keep the GST estimate and payment method visible." eyebrow="Outgoings" title="Expenses" />
      <DataTable columns={columns} emptyDescription="Expenses saved through the API will appear here. Add one to begin tracking business spending." emptyTitle="No expenses yet" error={error} isLoading={isLoading} loadingContent={<ExpenseTableSkeleton />} onRetry={() => void reload()} rowKey={(expense) => expense.id} rows={expenses} searchPlaceholder="Search expenses" searchText={(expense) => `${expense.description} ${expense.category} ${expense.expenseDate} ${expense.paymentMode} ${expense.billReference ?? ''}`} />
      {(active === 'create' || active === 'edit') && <Modal description="GST and total values shown in the form are estimates. The API calculates saved values." onClose={() => setActive(null)} title={active === 'edit' ? 'Edit expense' : 'Add an expense'} width="wide"><ExpenseForm initial={active === 'edit' ? selected : null} onCancel={() => setActive(null)} onSave={save} /></Modal>}
      {active === 'view' && <Modal description="Expense amounts and payment details." onClose={() => setActive(null)} title="Expense details">
        {detailLoading ? <RecordDetailSkeleton label="expense" rows={[{ label: 'Date', labelWidth: 'w-12', valueWidth: 'w-24' }, { label: 'Description', labelWidth: 'w-20', valueWidth: 'w-44' }, { label: 'Category', labelWidth: 'w-16', valueWidth: 'w-28' }, { label: 'Payment mode', labelWidth: 'w-24', valueWidth: 'w-24' }, { label: 'Base amount', labelWidth: 'w-20', valueWidth: 'w-24' }, { label: 'GST applicable', labelWidth: 'w-24', valueWidth: 'w-20' }, { label: 'GST amount', labelWidth: 'w-20', valueWidth: 'w-24' }, { label: 'Total amount', labelWidth: 'w-20', valueWidth: 'w-28' }, { label: 'Bill reference', labelWidth: 'w-24', valueWidth: 'w-32' }, { label: 'Notes', labelWidth: 'w-12', valueWidth: 'w-40' }]} /> : detailError ? <p aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{detailError}</p> : selected ? <DetailList items={[{ label: 'Date', value: selected.expenseDate }, { label: 'Description', value: selected.description }, { label: 'Category', value: selected.category }, { label: 'Payment mode', value: selected.paymentMode }, { label: 'Base amount', value: formatCurrency(selected.amount) }, { label: 'GST applicable', value: selected.gstApplicable ? `Yes · ${selected.gstRate}%` : 'No' }, { label: 'GST amount', value: formatCurrency(selected.gstAmount) }, { label: 'Total amount', value: formatCurrency(selected.totalAmount) }, { label: 'Bill reference', value: selected.billReference }, { label: 'Notes', value: selected.notes }]} /> : null}
      </Modal>}
      {deleting && <DeleteConfirmation busy={isDeleting} description={`Delete “${deleting.description}”?`} error={deleteError} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} title="Delete expense" consequence="The linked expense transaction mirror will be removed in the same operation." />}
    </>
  )
}
