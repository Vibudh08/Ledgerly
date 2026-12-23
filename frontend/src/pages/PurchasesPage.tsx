import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { PurchaseForm } from '../components/forms/PurchaseForm'
import { useNotify } from '../components/ui/NotificationProvider'
import { RecordDetailSkeleton } from '../components/skeletons/SkeletonBlock'
import { PurchaseTableSkeleton } from '../components/skeletons/PurchaseTableSkeleton'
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
import { purchaseService } from '../services/purchaseService'
import { vendorService } from '../services/vendorService'
import type { Purchase, PurchaseWrite } from '../types/resources'
import { formatCurrency } from '../utils/money'

export function PurchasesPage() {
  const { items: purchases, isLoading, error, reload } = useCollection(purchaseService.list)
  const { items: vendors, isLoading: vendorsLoading, error: vendorsError, reload: reloadVendors } = useCollection(vendorService.list)
  const notify = useNotify()
  const [active, setActive] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selected, setSelected] = useState<Purchase | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Purchase | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const vendorNames = new Map(vendors.map((vendor) => [vendor.id, vendor.name]))

  function create() { setSelected(null); setActive('create') }
  function edit(purchase: Purchase) { setSelected(purchase); setActive('edit') }
  async function view(purchase: Purchase) {
    setSelected(null); setDetailError(null); setDetailLoading(true); setActive('view')
    try { setSelected(await purchaseService.get(purchase.id)) }
    catch (cause) { setDetailError(getApiErrorMessage(cause, 'Purchase details could not be loaded.')) }
    finally { setDetailLoading(false) }
  }

  async function save(input: PurchaseWrite) {
    if (active === 'edit' && selected) {
      await purchaseService.update(selected.id, input)
      notify.success('Purchase updated.')
    } else {
      await purchaseService.create(input)
      notify.success('Purchase added.')
    }
    setActive(null)
    await reload()
  }

  async function confirmDelete() {
    if (!deleting) return
    setIsDeleting(true); setDeleteError(null)
    try {
      await purchaseService.remove(deleting.id)
      notify.success('Purchase deleted.')
      setDeleting(null)
      await reload()
    } catch (cause) {
      const message = getApiErrorMessage(cause, 'The purchase could not be deleted.')
      setDeleteError(message); notify.error(message)
    } finally { setIsDeleting(false) }
  }

  const columns: DataColumn<Purchase>[] = [
    { key: 'invoice', header: 'Purchase', cell: (purchase) => <div><p className="font-bold text-slate-900">{purchase.invoiceNumber || 'No invoice number'}</p><p className="mt-0.5 text-xs text-slate-500">{vendorNames.get(purchase.vendorId) ?? 'Vendor unavailable'} · {purchase.purchaseDate}</p></div> },
    { key: 'category', header: 'Category', cell: (purchase) => <span className="text-xs font-semibold text-slate-700">{purchase.category}</span> },
    { key: 'invoice-total', header: 'Invoice total', cell: (purchase) => <span className="font-bold tabular-nums text-slate-900">{formatCurrency(purchase.invoiceTotal)}</span> },
    { key: 'paid', header: 'Paid', cell: (purchase) => <span className="font-medium tabular-nums">{formatCurrency(purchase.amountPaid)}</span> },
    { key: 'balance', header: 'Balance due', cell: (purchase) => <span className="font-semibold tabular-nums text-slate-800">{formatCurrency(purchase.balanceDue)}</span> },
    { key: 'status', header: 'Status', cell: (purchase) => <StatusBadge status={purchase.paymentStatus} /> },
    { key: 'actions', header: 'Actions', className: 'text-right', cell: (purchase) => <RowActions onDelete={() => { setDeleteError(null); setDeleting(purchase) }} onEdit={() => edit(purchase)} onView={() => void view(purchase)} /> },
  ]

  return (
    <>
      <PageHeader action={<Button disabled={vendorsLoading || Boolean(vendorsError) || vendors.length === 0} icon={<Plus size={16} />} onClick={create}>Add purchase</Button>} description="Track vendor invoices, GST and the balance still due." eyebrow="Procurement" title="Purchases" />
      {vendorsError && <div className="mb-5"><ErrorState message={`Vendor choices could not be loaded: ${vendorsError}`} onRetry={() => void reloadVendors()} /></div>}
      {!vendorsLoading && !vendorsError && vendors.length === 0 && <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Add a vendor before creating a purchase. <Link className="font-bold underline decoration-amber-400 underline-offset-2" to="/vendors">Open Vendors</Link></div>}
      <DataTable columns={columns} emptyDescription="Purchases saved through the API will appear here. Add a vendor first, then record its invoice." emptyTitle="No purchases yet" error={error} isLoading={isLoading} loadingContent={<PurchaseTableSkeleton />} onRetry={() => void reload()} rowKey={(purchase) => purchase.id} rows={purchases} searchPlaceholder="Search purchases" searchText={(purchase) => `${purchase.invoiceNumber ?? ''} ${purchase.category} ${purchase.purchaseDate} ${vendorNames.get(purchase.vendorId) ?? ''} ${purchase.paymentStatus}`} />
      {(active === 'create' || active === 'edit') && <Modal description="Invoice totals are estimated here; payment amounts are managed through Transactions." onClose={() => setActive(null)} title={active === 'edit' ? 'Edit purchase' : 'Add a purchase'} width="wide"><PurchaseForm initial={active === 'edit' ? selected : null} onCancel={() => setActive(null)} onSave={save} vendors={vendors} /></Modal>}
      {active === 'view' && <Modal description="Invoice, GST and payment summary." onClose={() => setActive(null)} title="Purchase details">
        {detailLoading ? <RecordDetailSkeleton label="purchase" rows={[{ label: 'Vendor', labelWidth: 'w-12', valueWidth: 'w-36' }, { label: 'Invoice number', labelWidth: 'w-28', valueWidth: 'w-32' }, { label: 'Purchase date', labelWidth: 'w-24', valueWidth: 'w-24' }, { label: 'Category', labelWidth: 'w-16', valueWidth: 'w-28' }, { label: 'Taxable amount', labelWidth: 'w-24', valueWidth: 'w-24' }, { label: 'GST applicable', labelWidth: 'w-24', valueWidth: 'w-20' }, { label: 'GST amount', labelWidth: 'w-20', valueWidth: 'w-24' }, { label: 'Invoice total', labelWidth: 'w-20', valueWidth: 'w-28' }, { label: 'Amount paid', labelWidth: 'w-20', valueWidth: 'w-24' }, { label: 'Balance due', labelWidth: 'w-20', valueWidth: 'w-24' }, { label: 'Payment status', labelWidth: 'w-24', valueWidth: 'w-20' }, { label: 'Notes', labelWidth: 'w-12', valueWidth: 'w-40' }]} /> : detailError ? <p aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{detailError}</p> : selected ? <DetailList items={[{ label: 'Vendor', value: vendorNames.get(selected.vendorId) ?? selected.vendorId }, { label: 'Invoice number', value: selected.invoiceNumber }, { label: 'Purchase date', value: selected.purchaseDate }, { label: 'Category', value: selected.category }, { label: 'Taxable amount', value: formatCurrency(selected.taxableAmount) }, { label: 'GST applicable', value: selected.gstApplicable ? `Yes · ${selected.gstRate}%` : 'No' }, { label: 'GST amount', value: formatCurrency(selected.gstAmount) }, { label: 'Invoice total', value: formatCurrency(selected.invoiceTotal) }, { label: 'Amount paid', value: formatCurrency(selected.amountPaid) }, { label: 'Balance due', value: formatCurrency(selected.balanceDue) }, { label: 'Payment status', value: <StatusBadge status={selected.paymentStatus} /> }, { label: 'Notes', value: selected.notes }]} /> : null}
      </Modal>}
      {deleting && <DeleteConfirmation busy={isDeleting} description={`Delete purchase “${deleting.invoiceNumber ?? 'No invoice number'}”?`} error={deleteError} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} title="Delete purchase" consequence="The API will block deletion while payment history exists." />}
    </>
  )
}
