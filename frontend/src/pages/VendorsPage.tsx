import { useState } from 'react'
import { Plus } from 'lucide-react'
import { VendorForm } from '../components/forms/VendorForm'
import { Button } from '../components/ui/Button'
import { DataTable, type DataColumn } from '../components/ui/DataTable'
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation'
import { DetailList } from '../components/ui/DetailList'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { RowActions } from '../components/ui/RowActions'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useCollection } from '../hooks/useCollection'
import { getApiErrorMessage } from '../services/errorMessage'
import { vendorService } from '../services/vendorService'
import type { Vendor, VendorWrite } from '../types/resources'
import { useNotify } from '../components/ui/NotificationProvider'
import { RecordDetailSkeleton } from '../components/skeletons/SkeletonBlock'
import { VendorTableSkeleton } from '../components/skeletons/VendorTableSkeleton'

export function VendorsPage() {
  const { items: vendors, isLoading, error, reload } = useCollection(vendorService.list)
  const notify = useNotify()
  const [active, setActive] = useState<'create' | 'edit' | 'view' | null>(null)
  const [selected, setSelected] = useState<Vendor | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Vendor | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  function startCreate() {
    setSelected(null)
    setActive('create')
  }

  function startEdit(vendor: Vendor) {
    setSelected(vendor)
    setActive('edit')
  }

  async function startView(vendor: Vendor) {
    setSelected(null)
    setDetailError(null)
    setDetailLoading(true)
    setActive('view')
    try {
      setSelected(await vendorService.get(vendor.id))
    } catch (cause) {
      setDetailError(getApiErrorMessage(cause, 'Vendor details could not be loaded.'))
    } finally {
      setDetailLoading(false)
    }
  }

  async function saveVendor(input: VendorWrite) {
    if (active === 'edit' && selected) {
      await vendorService.update(selected.id, input)
      notify.success('Vendor details updated.')
    } else {
      await vendorService.create(input)
      notify.success('Vendor added.')
    }
    setActive(null)
    await reload()
  }

  async function confirmDelete() {
    if (!deleting) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await vendorService.remove(deleting.id)
      notify.success('Vendor deleted.')
      setDeleting(null)
      await reload()
    } catch (cause) {
      const message = getApiErrorMessage(cause, 'The vendor could not be deleted.')
      setDeleteError(message)
      notify.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const columns: DataColumn<Vendor>[] = [
    { key: 'vendor', header: 'Vendor', cell: (vendor) => <div><p className="font-bold text-slate-900">{vendor.name}</p><p className="mt-0.5 text-xs text-slate-500">{vendor.email || 'Email not provided'}</p></div> },
    { key: 'contact', header: 'Contact', cell: (vendor) => <span className="font-medium text-slate-700">{vendor.phone}</span> },
    { key: 'gstin', header: 'GSTIN', cell: (vendor) => <span className="font-mono text-xs text-slate-600">{vendor.gstin || '—'}</span> },
    { key: 'registration', header: 'Registration', cell: (vendor) => <StatusBadge status={vendor.registrationStatus} /> },
    { key: 'address', header: 'Address', cell: (vendor) => <span className="block max-w-[16rem] truncate text-xs text-slate-500">{vendor.address}</span> },
    { key: 'actions', header: 'Actions', className: 'text-right', cell: (vendor) => <RowActions onDelete={() => { setDeleteError(null); setDeleting(vendor) }} onEdit={() => startEdit(vendor)} onView={() => void startView(vendor)} /> },
  ]

  return (
    <>
      <PageHeader action={<Button icon={<Plus size={16} />} onClick={startCreate}>Add vendor</Button>} description="Keep supplier contact and registration details in one place." eyebrow="Directory" title="Vendors" />
      <DataTable columns={columns} emptyDescription="Add a vendor before recording purchases. Vendor details will appear here after the API saves them." emptyTitle="No vendors yet" error={error} isLoading={isLoading} loadingContent={<VendorTableSkeleton />} onRetry={() => void reload()} rowKey={(vendor) => vendor.id} rows={vendors} searchPlaceholder="Search vendors" searchText={(vendor) => `${vendor.name} ${vendor.phone} ${vendor.gstin ?? ''} ${vendor.address} ${vendor.email ?? ''}`} />

      {(active === 'create' || active === 'edit') && <Modal description="Required fields are marked with an asterisk." onClose={() => setActive(null)} title={active === 'edit' ? 'Edit vendor' : 'Add a vendor'}><VendorForm initial={active === 'edit' ? selected : null} onCancel={() => setActive(null)} onSave={saveVendor} /></Modal>}
      {active === 'view' && <Modal description="Vendor contact and registration details." onClose={() => setActive(null)} title="Vendor details">
        {detailLoading ? <RecordDetailSkeleton label="vendor" rows={[{ label: 'Vendor name', labelWidth: 'w-24', valueWidth: 'w-40' }, { label: 'Contact number', labelWidth: 'w-28', valueWidth: 'w-28' }, { label: 'GSTIN', labelWidth: 'w-12', valueWidth: 'w-32' }, { label: 'Registration status', labelWidth: 'w-32', valueWidth: 'w-20' }, { label: 'Email', labelWidth: 'w-12', valueWidth: 'w-36' }, { label: 'Address', labelWidth: 'w-16', valueWidth: 'w-48' }, { label: 'Created', labelWidth: 'w-16', valueWidth: 'w-36' }]} /> : detailError ? <p aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{detailError}</p> : selected ? <DetailList items={[{ label: 'Vendor name', value: selected.name }, { label: 'Contact number', value: selected.phone }, { label: 'GSTIN', value: selected.gstin }, { label: 'Registration status', value: <StatusBadge status={selected.registrationStatus} /> }, { label: 'Email', value: selected.email }, { label: 'Address', value: selected.address }, { label: 'Created', value: new Date(selected.createdAt).toLocaleString() }]} /> : null}
      </Modal>}
      {deleting && <DeleteConfirmation busy={isDeleting} description={`Delete “${deleting.name}”?`} error={deleteError} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} title="Delete vendor" consequence="The API will block this action if the vendor has purchases." />}
    </>
  )
}
