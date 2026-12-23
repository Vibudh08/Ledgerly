import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { DashboardSkeleton } from './components/skeletons/DashboardSkeleton'
import { ExpensesPage } from './pages/ExpensesPage'
import { PurchasesPage } from './pages/PurchasesPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { VendorsPage } from './pages/VendorsPage'

const DashboardPage = lazy(async () => ({ default: (await import('./pages/DashboardPage')).DashboardPage }))

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />} path="/">
        <Route element={<Navigate replace to="/dashboard" />} index />
        <Route element={<Suspense fallback={<DashboardSkeleton label="Loading dashboard" />}><DashboardPage /></Suspense>} path="dashboard" />
        <Route element={<ExpensesPage />} path="expenses" />
        <Route element={<PurchasesPage />} path="purchases" />
        <Route element={<VendorsPage />} path="vendors" />
        <Route element={<TransactionsPage />} path="transactions" />
        <Route element={<Navigate replace to="/dashboard" />} path="*" />
      </Route>
    </Routes>
  )
}
