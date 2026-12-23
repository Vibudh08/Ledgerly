import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { ArrowLeftRight, Building2, ChevronRight, LayoutDashboard, Menu, ReceiptText, ShoppingBag, X } from 'lucide-react'
import { NotificationProvider } from '../components/ui/NotificationProvider'
import { classNames } from '../utils/classNames'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
  { to: '/purchases', label: 'Purchases', icon: ShoppingBag },
  { to: '/vendors', label: 'Vendors', icon: Building2 },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
]

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
        {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)} type="button" />}
        <aside className={classNames('fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col bg-[#13172b] text-white shadow-xl shadow-slate-950/10 transition-transform duration-200 lg:translate-x-0', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
          <div className="flex h-[4.75rem] items-center justify-between border-b border-white/10 px-5">
            <NavLink aria-label="Ledgerly dashboard" className="flex items-center gap-3" onClick={() => setMobileOpen(false)} to="/dashboard">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 text-white shadow-lg shadow-indigo-950/50"><ReceiptText aria-hidden="true" size={19} strokeWidth={2.2} /></span>
              <span><span className="block text-sm font-bold tracking-tight">ledgerly</span><span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.19em] text-indigo-200/60">Finance workspace</span></span>
            </NavLink>
            <button aria-label="Close sidebar" className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMobileOpen(false)} type="button"><X size={18} /></button>
          </div>

          <div className="px-4 pt-7">
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
            <nav aria-label="Main navigation" className="mt-3 space-y-1">
              {navigation.map(({ to, label, icon: Icon }) => (
                <NavLink
                  className={({ isActive }) => classNames('group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition', isActive ? 'bg-white/10 text-white shadow-inner shadow-white/5' : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100')}
                  key={to}
                  onClick={() => setMobileOpen(false)}
                  to={to}
                >
                  {({ isActive }) => <><Icon aria-hidden="true" className={isActive ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'} size={18} /><span className="flex-1">{label}</span>{isActive && <ChevronRight aria-hidden="true" className="text-indigo-300/80" size={15} />}</>}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="mt-auto border-t border-white/10 p-4">
            <p className="px-1 text-[10px] text-slate-600">Ledgerly · Expense &amp; Purchase Management</p>
          </div>
        </aside>

        <div className="min-h-screen lg:pl-[17rem]">
          <header className="sticky top-0 z-30 flex h-[4.25rem] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
            <div className="flex items-center gap-3">
              <button aria-label="Open navigation" className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 lg:hidden" onClick={() => setMobileOpen(true)} type="button"><Menu size={19} /></button>
              <div className="hidden sm:block"><p className="text-xs font-semibold text-slate-400">Expense &amp; Purchase Management</p><p className="mt-0.5 text-xs font-semibold text-slate-700">Business workspace</p></div>
              <div className="sm:hidden"><p className="text-sm font-bold text-slate-900">ledgerly</p></div>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-400">Business workspace</span>
          </header>
          <main className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
            <Outlet />
          </main>
        </div>
      </div>
    </NotificationProvider>
  )
}
