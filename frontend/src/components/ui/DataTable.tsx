import { useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { EmptyState, ErrorState } from './States'

export interface DataColumn<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

interface DataTableProps<T> {
  rows: T[]
  columns: DataColumn<T>[]
  rowKey: (row: T) => string
  searchText: (row: T) => string
  isLoading: boolean
  loadingContent: ReactNode
  error: string | null
  onRetry: () => void
  emptyTitle: string
  emptyDescription: string
  searchPlaceholder?: string
}

export function DataTable<T>({ rows, columns, rowKey, searchText, isLoading, loadingContent, error, onRetry, emptyTitle, emptyDescription, searchPlaceholder = 'Search records' }: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const filteredRows = rows.filter((row) => searchText(row).toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/30">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">All records</h2>
          {!isLoading && !error && <p className="mt-0.5 text-xs text-slate-500">{filteredRows.length} {filteredRows.length === 1 ? 'record' : 'records'}{query ? ' found' : ''}</p>}
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input aria-label={searchPlaceholder} className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100" onChange={(event) => setQuery(event.target.value)} placeholder={searchPlaceholder} value={query} />
        </label>
      </div>
      {isLoading ? loadingContent : error ? <div className="p-4"><ErrorState message={error} onRetry={onRetry} /></div> : filteredRows.length === 0 ? (
        query ? <EmptyState description="Try a different search term." title="No matching records" /> : <EmptyState description={emptyDescription} title={emptyTitle} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="bg-slate-50/80">
              <tr>{columns.map((column) => <th className={`px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:px-5 ${column.className ?? ''}`} key={column.key} scope="col">{column.header}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr className="transition hover:bg-slate-50/70" key={rowKey(row)}>
                  {columns.map((column) => <td className={`px-4 py-3.5 align-middle text-sm text-slate-700 sm:px-5 ${column.className ?? ''}`} key={column.key}>{column.cell(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
