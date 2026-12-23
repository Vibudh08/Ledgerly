import { useState } from 'react'
import { Plus } from 'lucide-react'
import { TransactionForm, type TransactionDraft } from '../components/forms/TransactionForm'
import { useNotify } from '../components/ui/NotificationProvider'
import { RecordDetailSkeleton } from '../components/skeletons/SkeletonBlock'
import { TransactionTableSkeleton } from '../components/skeletons/TransactionTableSkeleton'
import { Button } from '../components/ui/Button'
import { DataTable, type DataColumn } from '../components/ui/DataTable'
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation'
import { DetailList } from '../components/ui/DetailList'
import { ErrorState } from '../components/ui/States'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { RowActions } from '../components/ui/RowActions'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useCollection } from '../hooks/useCollection'
import { getApiErrorMessage } from '../services/errorMessage'
import { expenseService } from '../services/expenseService'
import { purchaseService } from '../services/purchaseService'
import { transactionService } from '../services/transactionService'
import type { Transaction, TransactionUpdate, TransactionWrite } from '../types/resources'
import { formatCurrency } from '../utils/money'

export function TransactionsPage() {
  const { items: transactions, isLoading, error, reload } = useCollection(transactionService.list)
  const { items: expenses, isLoading: expensesLoading, error: expensesError, reload: reloadExpenses } = useCollection(expenseService.list)
  const { items: purchases, isLoading: purchasesLoading, error: purchasesError, reload: reloadPurchases } = useCollection(purchaseService.list)
  const notify = useNotify()
  const [active, setActive] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const expenseNames = new Map(expenses.map((expense) => [expense.id, expense.description]))
  const purchaseNames = new Map(purchases.map((purchase) => [purchase.id, purchase.invoiceNumber ?? 'Purchase without invoice']))

  function create() { setSelected(null); setActive('create') }
  function edit(transaction: Transaction) { setSelected(transaction); setActive('edit') }
  async function view(transaction: Transaction) {
    setSelected(null); setDetailError(null); setDetailLoading(true); setActive('view')
    try { setSelected(await transactionService.get(transaction.id)) }
    catch (cause) { setDetailError(getApiErrorMessage(cause, 'Transaction details could not be loaded.')) }
    finally { setDetailLoading(false) }
  }

  async function save(draft: TransactionDraft, idempotencyKey?: string) {
    if (active === 'edit' && selected) {
      const update: TransactionUpdate = {
        transactionDate: draft.transactionDate,
        description: draft.description,
        amount: draft.amount,
        paymentMode: draft.paymentMode,
        reference: draft.reference,
        remarks: draft.remarks,
      }
      await transactionService.update(selected.id, update)
      notify.success('Transaction updated.')
    } else {
      const input: TransactionWrite = draft.type === 'EXPENSE'
        ? { ...draft, type: 'EXPENSE', expenseId: draft.expenseId }
        : draft.type === 'PURCHASE_PAYMENT'
          ? { ...draft, type: 'PURCHASE_PAYMENT', purchaseId: draft.purchaseId }
          : { ...draft, type: 'INCOME' }
      await transactionService.create(input, idempotencyKey)
      notify.success('Transaction added.')
    }
    setActive(null)
    await Promise.all([reload(), reloadPurchases()])
  }

  async function confirmDelete() {
    if (!deleting) return
    setIsDeleting(true); setDeleteError(null)
    try {
      await transactionService.remove(deleting.id)
      notify.success(deleting.type === 'EXPENSE' ? 'Expense and linked transaction deleted.' : 'Transaction deleted.')
      setDeleting(null)
      await Promise.all([reload(), reloadExpenses(), reloadPurchases()])
    } catch (cause) {
      const message = getApiErrorMessage(cause, 'The transaction could not be deleted.')
      setDeleteError(message); notify.error(message)
    } finally { setIsDeleting(false) }
  }

  const columns: DataColumn<Transaction>[] = [
    { key: 'transaction', header: 'Transaction', cell: (transaction) => <div><p className="font-bold text-slate-900">{transaction.description}</p><p className="mt-0.5 text-xs text-slate-500">{new Date(transaction.transactionDate).toLocaleDateString()}</p></div> },
    { key: 'type', header: 'Type', cell: (transaction) => <StatusBadge status={transaction.type} /> },
    { key: 'reference', header: 'Linked record', cell: (transaction) => <span className="text-xs font-medium text-slate-600">{transaction.expenseId ? expenseNames.get(transaction.expenseId) ?? 'Expense' : transaction.purchaseId ? purchaseNames.get(transaction.purchaseId) ?? 'Purchase' : 'No parent'}</span> },
    { key: 'method', header: 'Payment mode', cell: (transaction) => <span className="text-xs font-semibold text-slate-600">{transaction.paymentMode === 'BANK_TRANSFER' ? 'Bank transfer' : transaction.paymentMode}</span> },
    { key: 'amount', header: 'Amount', cell: (transaction) => <span className="font-bold tabular-nums text-slate-900">{formatCurrency(transaction.amount)}</span> },
    { key: 'actions', header: 'Actions', className: 'text-right', cell: (transaction) => <RowActions onDelete={() => { setDeleteError(null); setDeleting(transaction) }} onEdit={() => edit(transaction)} onView={() => void view(transaction)} /> },
  ]

  return (
    <>
      <PageHeader action={<Button disabled={expensesLoading || purchasesLoading || Boolean(expensesError) || Boolean(purchasesError)} icon={<Plus size={16} />} onClick={create}>Add transaction</Button>} description="Review income, expense mirrors and payments linked to purchase invoices." eyebrow="Money movement" title="Transactions" />
      {(expensesError || purchasesError) && <div className="mb-5 grid gap-3 md:grid-cols-2">{expensesError && <ErrorState message={`Expenses could not be loaded for reference selection: ${expensesError}`} onRetry={() => void reloadExpenses()} />}{purchasesError && <ErrorState message={`Purchases could not be loaded for reference selection: ${purchasesError}`} onRetry={() => void reloadPurchases()} />}</div>}
      <DataTable columns={columns} emptyDescription="Transactions saved through the API will appear here. Purchase payments update their invoice balance and status." emptyTitle="No transactions yet" error={error} isLoading={isLoading} loadingContent={<TransactionTableSkeleton />} onRetry={() => void reload()} rowKey={(transaction) => transaction.id} rows={transactions} searchPlaceholder="Search transactions" searchText={(transaction) => `${transaction.description} ${transaction.type} ${transaction.paymentMode} ${transaction.reference ?? ''} ${transaction.expenseId ? expenseNames.get(transaction.expenseId) ?? '' : ''} ${transaction.purchaseId ? purchaseNames.get(transaction.purchaseId) ?? '' : ''}`} />
      {(active === 'create' || active === 'edit') && <Modal description="Purchase payments require a purchase reference. Income has no linked parent." onClose={() => setActive(null)} title={active === 'edit' ? 'Edit transaction' : 'Add a transaction'} width="wide"><TransactionForm expenses={expenses} initial={active === 'edit' ? selected : null} onCancel={() => setActive(null)} onSave={save} purchases={purchases} transactions={transactions} /></Modal>}
      {active === 'view' && <Modal description="Transaction amount, type and reference." onClose={() => setActive(null)} title="Transaction details">
        {detailLoading ? <RecordDetailSkeleton label="transaction" rows={[{ label: 'Type', labelWidth: 'w-12', valueWidth: 'w-24' }, { label: 'Date', labelWidth: 'w-12', valueWidth: 'w-28' }, { label: 'Description', labelWidth: 'w-20', valueWidth: 'w-40' }, { label: 'Amount', labelWidth: 'w-16', valueWidth: 'w-24' }, { label: 'Payment mode', labelWidth: 'w-24', valueWidth: 'w-24' }, { label: 'Reference', labelWidth: 'w-16', valueWidth: 'w-32' }, { label: 'Linked expense', labelWidth: 'w-24', valueWidth: 'w-36' }, { label: 'Linked purchase', labelWidth: 'w-28', valueWidth: 'w-36' }, { label: 'Remarks', labelWidth: 'w-16', valueWidth: 'w-40' }]} /> : detailError ? <p aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{detailError}</p> : selected ? <DetailList items={[{ label: 'Type', value: <StatusBadge status={selected.type} /> }, { label: 'Date', value: new Date(selected.transactionDate).toLocaleString() }, { label: 'Description', value: selected.description }, { label: 'Amount', value: formatCurrency(selected.amount) }, { label: 'Payment mode', value: selected.paymentMode }, { label: 'Reference', value: selected.reference }, { label: 'Linked expense', value: selected.expenseId ? expenseNames.get(selected.expenseId) ?? selected.expenseId : null }, { label: 'Linked purchase', value: selected.purchaseId ? purchaseNames.get(selected.purchaseId) ?? selected.purchaseId : null }, { label: 'Remarks', value: selected.remarks }]} /> : null}
      </Modal>}
      {deleting && <DeleteConfirmation busy={isDeleting} description={`Delete transaction “${deleting.description}”?`} error={deleteError} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} title="Delete transaction" consequence={deletionConsequence(deleting)} />}
    </>
  )
}

function deletionConsequence(transaction: Transaction): string {
  if (transaction.type === 'EXPENSE') return 'This expense transaction is a mirror. Deleting it also deletes the linked expense.'
  if (transaction.type === 'PURCHASE_PAYMENT') return 'This payment will be removed and the purchase balance and status will be recalculated.'
  return 'This income transaction will be permanently removed.'
}
