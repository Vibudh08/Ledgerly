import type { ReactNode } from 'react'

export function DetailList({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div className="min-w-0 border-b border-slate-100 pb-3" key={item.label}>
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{item.label}</dt>
          <dd className="mt-1.5 break-words text-sm font-medium text-slate-800">{item.value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
