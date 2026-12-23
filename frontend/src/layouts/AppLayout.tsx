import { NavLink, Outlet } from 'react-router-dom'
import { ReceiptText } from 'lucide-react'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200/80 bg-white/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <NavLink aria-label="Ledgerly home" className="flex items-center gap-3" to="/">
            <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
              <ReceiptText aria-hidden="true" size={19} strokeWidth={2.2} />
            </span>
            <span className="text-sm font-semibold tracking-tight">ledgerly</span>
          </NavLink>
          <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-500">
            Phase 1 foundation
          </span>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
