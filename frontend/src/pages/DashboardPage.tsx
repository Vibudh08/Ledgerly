import { useEffect, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowDownLeft, CircleDollarSign, PackageCheck, ReceiptText } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ErrorState } from '../components/ui/States'
import { DashboardSkeleton } from '../components/skeletons/DashboardSkeleton'
import { PageHeader } from '../components/ui/PageHeader'
import { dashboardService } from '../services/dashboardService'
import { subscribeToDashboardDataChanges } from '../services/dashboardRefresh'
import { getApiErrorMessage } from '../services/errorMessage'
import type {
  DashboardExpenseBreakdown,
  DashboardPaymentModeBreakdown,
  DashboardPurchaseGstBreakdown,
  DashboardRange,
  DashboardSummary,
} from '../services/dashboardSchemas'
import { classNames } from '../utils/classNames'
import { formatCurrency } from '../utils/money'

const chartColors = ['#4f46e5', '#0891b2', '#16a34a', '#d97706', '#db2777', '#7c3aed', '#0f766e', '#ea580c', '#64748b']
const rangeLabels: Record<DashboardRange, string> = {
  all_time: 'All time',
  this_month: 'This month',
  this_year: 'This year',
}

type DashboardData = {
  summary: DashboardSummary
  expenses: DashboardExpenseBreakdown
  paymentModes: DashboardPaymentModeBreakdown
  purchases: DashboardPurchaseGstBreakdown
}

export function DashboardPage() {
  const [range, setRange] = useState<DashboardRange>('all_time')
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => subscribeToDashboardDataChanges(() => setRetry((value) => value + 1)), [])

  useEffect(() => {
    let isCurrent = true
    setIsLoading(true)
    setError(null)

    Promise.all([
      dashboardService.summary(range),
      dashboardService.expenseBreakdown(range),
      dashboardService.paymentModeBreakdown(range),
      dashboardService.purchaseGstBreakdown(range),
    ])
      .then(([summary, expenses, paymentModes, purchases]) => {
        if (isCurrent) setData({ summary, expenses, paymentModes, purchases })
      })
      .catch((cause: unknown) => {
        if (isCurrent) setError(getApiErrorMessage(cause, 'Dashboard data could not be loaded.'))
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => { isCurrent = false }
  }, [range, retry])

  return (
    <>
      <PageHeader
        action={<RangeFilter value={range} onChange={setRange} />}
        description="A live view of expenses paid, purchases recorded and supplier balances still due."
        eyebrow="Workspace overview"
        title="Dashboard"
      />

      {isLoading ? <DashboardSkeleton label={`Loading ${rangeLabels[range].toLowerCase()} dashboard data`} /> : error ? (
        <ErrorState message={error} onRetry={() => setRetry((value) => value + 1)} />
      ) : data ? <DashboardPanels data={data} /> : null}
    </>
  )
}

function RangeFilter({ value, onChange }: { value: DashboardRange; onChange: (range: DashboardRange) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
      Period
      <select
        aria-label="Dashboard period"
        className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm outline-none focus-visible:ring-4 focus-visible:ring-indigo-100"
        onChange={(event) => onChange(event.target.value as DashboardRange)}
        value={value}
      >
        <option value="all_time">All time</option>
        <option value="this_month">This month</option>
        <option value="this_year">This year</option>
      </select>
    </label>
  )
}

function DashboardPanels({ data }: { data: DashboardData }) {
  const { summary, expenses, paymentModes, purchases } = data
  const cards = [
    { label: 'Total expenses', amount: summary.totalExpenses, detail: `${summary.expenseCount} recorded expenses`, icon: ArrowDownLeft, tone: 'rose' },
    { label: 'Total purchases', amount: summary.totalPurchases, detail: `${summary.purchaseCount} recorded invoices`, icon: PackageCheck, tone: 'indigo' },
    { label: 'Total amount paid', amount: summary.totalAmountPaid, detail: 'Expenses plus purchase payments', icon: CircleDollarSign, tone: 'emerald' },
    { label: 'Outstanding payments', amount: summary.totalOutstandingPayments, detail: 'Current balance on selected purchases', icon: ReceiptText, tone: 'amber' },
  ] as const

  return (
    <>
      <section aria-label="Financial summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, amount, detail, icon: Icon, tone }) => <SummaryCard key={label} amount={amount} detail={detail} icon={Icon} label={label} tone={tone} />)}
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-2">
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
          <PanelHeading title="Expense breakdown by category" description="Canonical expense records, grouped by category." />
          {Number(expenses.totalAmount) > 0 ? <ExpenseCategoryChart breakdown={expenses} /> : <ChartEmpty message="No expense records in this period." />}
        </article>
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
          <PanelHeading title="Cash vs online expenses" description="UPI, bank transfers and card payments are grouped as online / non-cash." />
          {Number(paymentModes.totalAmount) > 0 ? <PaymentModeChart breakdown={paymentModes} /> : <ChartEmpty message="No expense payments in this period." />}
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
            {paymentModes.modes.map((mode) => <ModeTotal amount={mode.amount} key={mode.mode} label={mode.label} />)}
          </div>
          {Number(paymentModes.otherTotal) > 0 && <p className="mt-2 text-xs text-slate-500">Other and cheque modes: {formatCurrency(paymentModes.otherTotal)}</p>}
        </article>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
        <PanelHeading title="GST vs non-GST purchases" description="Invoice values are grouped by the purchase tax mode." />
        {purchases.total.count === 0 ? <ChartEmpty message="No purchase invoices in this period." compact /> : (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <PurchaseTaxCard label="GST purchases" count={purchases.gst.count} amount={purchases.gst.invoiceValue} tone="indigo" />
            <PurchaseTaxCard label="Non-GST purchases" count={purchases.nonGst.count} amount={purchases.nonGst.invoiceValue} tone="slate" />
            <PurchaseTaxCard label="All purchases" count={purchases.total.count} amount={purchases.total.invoiceValue} tone="emerald" />
          </div>
        )}
      </section>
    </>
  )
}

function SummaryCard({ label, amount, detail, icon: Icon, tone }: {
  label: string
  amount: string
  detail: string
  icon: LucideIcon
  tone: 'rose' | 'indigo' | 'emerald' | 'amber'
}) {
  const iconTone = {
    rose: 'bg-rose-50 text-rose-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
  }[tone]

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30">
      <div className={classNames('flex size-10 items-center justify-center rounded-xl', iconTone)}><Icon aria-hidden="true" size={19} /></div>
      <p className="mt-5 text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{formatCurrency(amount)}</p>
      <p className="mt-2 text-[11px] text-slate-400">{detail}</p>
    </article>
  )
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return <div><h2 className="text-sm font-bold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p></div>
}

function ExpenseCategoryChart({ breakdown }: { breakdown: DashboardExpenseBreakdown }) {
  const chartData = breakdown.categories.filter((item) => Number(item.amount) > 0).map((item) => ({ ...item, value: Number(item.amount) }))

  return (
    <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(10rem,0.9fr)] md:items-center">
      <div className="h-64 min-w-0 sm:h-72">
        <ResponsiveContainer height="100%" width="100%">
          <PieChart>
            <Pie data={chartData} dataKey="value" innerRadius="54%" nameKey="category" outerRadius="78%" paddingAngle={2} stroke="none">
              {chartData.map((item, index) => <Cell fill={chartColors[index % chartColors.length]} key={item.category} />)}
            </Pie>
            <Tooltip formatter={(value) => formatChartCurrency(value)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul aria-label="Expense category values" className="space-y-2">
        {chartData.map((item, index) => (
          <li className="flex items-start justify-between gap-3 text-xs" key={item.category}>
            <span className="flex min-w-0 items-start gap-2 text-slate-600"><span aria-hidden="true" className="mt-1 size-2 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} /><span className="truncate">{item.category}<span className="text-slate-400"> · {item.count}</span></span></span>
            <span className="shrink-0 font-semibold text-slate-900">{formatCurrency(item.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PaymentModeChart({ breakdown }: { breakdown: DashboardPaymentModeBreakdown }) {
  const chartData = breakdown.comparison.map((item) => ({ ...item, value: Number(item.amount) }))

  return (
    <div className="mt-5 h-56 min-w-0 sm:h-64">
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={chartData} margin={{ top: 6, right: 8, left: 2, bottom: 0 }}>
          <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" vertical={false} />
          <XAxis axisLine={false} dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} />
          <YAxis axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(value: number) => compactCurrency(value)} tickLine={false} width={66} />
          <Tooltip formatter={(value) => formatChartCurrency(value)} />
          <Bar dataKey="value" fill="#4f46e5" name="Expense total" radius={[8, 8, 0, 0]}>
            {chartData.map((item) => <Cell fill={item.key === 'cash' ? '#0891b2' : item.key === 'online' ? '#4f46e5' : '#94a3b8'} key={item.key} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function ModeTotal({ label, amount }: { label: string; amount: string }) {
  return <div className="min-w-0"><p className="truncate text-[11px] text-slate-500">{label}</p><p className="mt-0.5 truncate text-xs font-bold text-slate-800">{formatCurrency(amount)}</p></div>
}

function PurchaseTaxCard({ label, count, amount, tone }: { label: string; count: number; amount: string; tone: 'indigo' | 'slate' | 'emerald' }) {
  const border = { indigo: 'border-indigo-100 bg-indigo-50/50', slate: 'border-slate-200 bg-slate-50', emerald: 'border-emerald-100 bg-emerald-50/50' }[tone]
  return (
    <article className={classNames('rounded-xl border p-4', border)}>
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{formatCurrency(amount)}</p>
      <p className="mt-1 text-xs text-slate-500">{count} {count === 1 ? 'purchase' : 'purchases'}</p>
    </article>
  )
}

function ChartEmpty({ message, compact = false }: { message: string; compact?: boolean }) {
  return <div className={classNames('flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 text-center text-sm text-slate-500', compact ? 'mt-4 min-h-20' : 'mt-4 min-h-56')}>{message}</div>
}

function formatChartCurrency(value: number | string | readonly (number | string)[] | undefined) {
  const numeric = Array.isArray(value) ? Number(value[0]) : Number(value)
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number.isFinite(numeric) ? numeric : 0)
}

function compactCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}
