import type { ReactNode } from 'react'

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-lg bg-slate-200/80 ${className}`} />
}

export function SkeletonTableFrame({ label, headers, children }: { label: string; headers: string[]; children: ReactNode }) {
  return (
    <div aria-busy="true" aria-label={label} className="overflow-x-auto" role="status">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="bg-slate-50/80">
          <tr>{headers.map((header) => <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:px-5" key={header}>{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  )
}

export interface DetailSkeletonRow {
  label: string
  labelWidth: string
  valueWidth: string
}

export function RecordDetailSkeleton({ label, rows }: { label: string; rows: DetailSkeletonRow[] }) {
  return (
    <div aria-busy="true" aria-label={`Loading ${label} details`} className="space-y-4 py-2" role="status">
      {rows.map((row) => (
        <div className="grid grid-cols-[minmax(7rem,0.8fr)_minmax(0,1.2fr)] items-center gap-4 border-b border-slate-100 pb-3" key={row.label}>
          <SkeletonBlock className={`h-3 ${row.labelWidth}`} />
          <SkeletonBlock className={`h-4 ${row.valueWidth}`} />
        </div>
      ))}
    </div>
  )
}
