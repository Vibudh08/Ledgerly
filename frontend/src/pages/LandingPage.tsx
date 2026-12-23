import { ArrowRight, Boxes, Database, Layers3, ShieldCheck } from 'lucide-react'
import { HealthIndicator } from '../components/HealthIndicator'

const foundations = [
  {
    icon: Layers3,
    title: 'Typed application layers',
    description: 'React and Express are configured with strict TypeScript boundaries.',
  },
  {
    icon: Database,
    title: 'PostgreSQL data model',
    description: 'The initial vendor, expense, purchase and transaction schema is in place.',
  },
  {
    icon: ShieldCheck,
    title: 'Validated configuration',
    description: 'Server environment settings are checked with Zod at startup.',
  },
]

export function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-white px-7 py-10 shadow-sm shadow-slate-200/50 sm:px-12 sm:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 size-96 rounded-full bg-indigo-50 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            <Boxes aria-hidden="true" size={14} />
            A clear foundation for business spending
          </div>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.12]">
            Keep every purchase and expense in view.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            Ledgerly is the starting point for a dependable expense and purchase management system. The application foundation is ready for the next phase.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700" href="#foundation">
              Explore the foundation <ArrowRight aria-hidden="true" size={16} />
            </a>
            <span className="text-sm text-slate-500">No business records have been added.</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="service-status-heading" className="mt-7 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm shadow-slate-200/40 sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Service status</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900" id="service-status-heading">Application connection</h2>
          </div>
          <HealthIndicator />
        </div>
      </section>

      <section className="mt-12" id="foundation">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">What is ready</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">The project foundation</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {foundations.map(({ icon: Icon, title, description }) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30" key={title}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-indigo-700">
                <Icon aria-hidden="true" size={19} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
