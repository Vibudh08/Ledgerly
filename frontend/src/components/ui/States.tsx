import { AlertCircle, Inbox, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'

export function LoadingState({ label = 'Loading records' }: { label?: string }) {
  return (
    <div aria-live="polite" className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
      <LoaderCircle aria-hidden="true" className="animate-spin text-indigo-500" size={24} />
      <span>{label}…</span>
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Inbox aria-hidden="true" size={22} /></span>
      <h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-white text-rose-600"><AlertCircle aria-hidden="true" size={21} /></span>
      <h3 className="mt-3 text-sm font-bold text-rose-950">Couldn’t load this data</h3>
      <p className="mt-1 max-w-xl text-sm leading-6 text-rose-800">{message}</p>
      {onRetry && <Button className="mt-4" icon={<RefreshCw size={15} />} onClick={onRetry} variant="secondary">Try again</Button>}
    </div>
  )
}
