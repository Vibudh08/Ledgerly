import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { Button } from './Button'

type NoticeKind = 'success' | 'error'
interface Notice {
  id: number
  kind: NoticeKind
  message: string
}
type Notify = (kind: NoticeKind, message: string) => void

const NotificationContext = createContext<Notify | null>(null)
let nextNoticeId = 1

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const notify = useCallback<Notify>((kind, message) => {
    const id = nextNoticeId++
    setNotices((current) => [...current, { id, kind, message }])
    window.setTimeout(() => setNotices((current) => current.filter((notice) => notice.id !== id)), 4_800)
  }, [])

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      <div aria-atomic="false" aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:top-6">
        {notices.map((notice) => {
          const Icon = notice.kind === 'success' ? CheckCircle2 : CircleAlert
          return (
            <div className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-lg shadow-slate-900/10 ${notice.kind === 'success' ? 'border-emerald-200' : 'border-rose-200'}`} key={notice.id}>
              <Icon aria-hidden="true" className={notice.kind === 'success' ? 'mt-0.5 shrink-0 text-emerald-600' : 'mt-0.5 shrink-0 text-rose-600'} size={18} />
              <p className="flex-1 text-sm font-medium leading-5 text-slate-800">{notice.message}</p>
              <Button aria-label="Dismiss notification" className="-mr-2 -mt-2 size-8 min-h-8 p-0" onClick={() => setNotices((current) => current.filter((item) => item.id !== notice.id))} variant="ghost"><X size={15} /></Button>
            </div>
          )
        })}
      </div>
    </NotificationContext.Provider>
  )
}

export function useNotify() {
  const notify = useContext(NotificationContext)
  if (!notify) throw new Error('useNotify must be used inside NotificationProvider.')
  return {
    success: (message: string) => notify('success', message),
    error: (message: string) => notify('error', message),
  }
}
