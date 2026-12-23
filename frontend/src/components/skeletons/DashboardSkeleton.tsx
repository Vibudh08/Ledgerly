import { SkeletonBlock } from './SkeletonBlock'

const summaryWidths = ['w-28', 'w-32', 'w-36', 'w-28']

export function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="space-y-6" role="status">
      <section aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryWidths.map((width, index) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30" key={index}>
            <SkeletonBlock className="size-10 rounded-xl" />
            <SkeletonBlock className="mt-5 h-3 w-24" />
            <SkeletonBlock className={`mt-2 h-8 ${width}`} />
            <SkeletonBlock className="mt-3 h-2.5 w-36" />
          </article>
        ))}
      </section>

      <section aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
          <SkeletonBlock className="h-4 w-52" />
          <SkeletonBlock className="mt-2 h-3 w-64" />
          <div className="mt-5 grid min-h-64 grid-cols-2 items-center gap-4">
            <div className="mx-auto size-40 animate-pulse rounded-full border-[16px] border-slate-200 bg-white sm:size-48" />
            <div className="space-y-3">{[0, 1, 2, 3, 4].map((item) => <SkeletonBlock className="h-3 w-full" key={item} />)}</div>
          </div>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
          <SkeletonBlock className="h-4 w-44" />
          <SkeletonBlock className="mt-2 h-3 w-64" />
          <div className="mt-7 flex h-56 items-end justify-around border-b border-slate-100 px-4">
            <SkeletonBlock className="h-24 w-12 rounded-t-xl" />
            <SkeletonBlock className="h-40 w-12 rounded-t-xl" />
            <SkeletonBlock className="h-32 w-12 rounded-t-xl" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((item) => <SkeletonBlock className="h-8 w-full" key={item} />)}</div>
        </article>
      </section>

      <section aria-hidden="true" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-6">
        <SkeletonBlock className="h-4 w-48" />
        <SkeletonBlock className="mt-2 h-3 w-56" />
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <div className="rounded-xl border border-slate-100 p-4" key={item}><SkeletonBlock className="h-3 w-28" /><SkeletonBlock className="mt-3 h-7 w-36" /><SkeletonBlock className="mt-2 h-3 w-20" /></div>)}
        </div>
      </section>
    </div>
  )
}
