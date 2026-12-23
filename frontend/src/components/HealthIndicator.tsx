import { useHealth } from '../hooks/useHealth'

export function HealthIndicator() {
  const { data, error, isLoading } = useHealth()

  if (isLoading) {
    return <StatusPill className="bg-slate-100 text-slate-600" label="Checking API…" />
  }

  if (error || !data) {
    return <StatusPill className="bg-amber-50 text-amber-800" label="API not responding" />
  }

  return <StatusPill className="bg-emerald-50 text-emerald-800" label="API online" />
}

interface StatusPillProps {
  className: string
  label: string
}

function StatusPill({ className, label }: StatusPillProps) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium ${className}`}>
      <span aria-hidden="true" className="size-2 rounded-full bg-current" />
      {label}
    </span>
  )
}
