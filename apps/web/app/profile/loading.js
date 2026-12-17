export default function ProfileLoading() {
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-bg pb-24 md:pb-20 animate-pulse">
      {/* Banner full-width skeleton */}
      <div className="h-64 sm:h-72 md:h-80 w-full bg-surface-2" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Avatar + identity side-by-side skeleton */}
        <div className="flex items-start gap-3.5 sm:gap-6 -mt-[82px] sm:-mt-[118px] md:-mt-[138px]">
          <div className="h-28 w-28 sm:h-40 sm:w-40 md:h-48 md:w-48 rounded-full bg-surface-2 border-4 border-bg shrink-0" />
          <div className="min-w-0 flex-1 pt-[88px] sm:pt-[124px] md:pt-[144px] flex flex-col md:flex-row md:items-start md:justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="h-6 w-40 rounded-lg bg-surface-2" />
              <div className="h-4 w-56 rounded-md bg-surface-2/60" />
            </div>
            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              <div className="h-10 w-28 rounded-lg bg-surface-2" />
              <div className="h-10 w-28 rounded-lg bg-surface-2" />
            </div>
          </div>
        </div>

        {/* 3 Tabs skeleton */}
        <div className="grid grid-cols-3 sm:flex gap-4 border-b border-border pb-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-4 w-16 rounded bg-surface-2" />
          ))}
        </div>

        {/* 3 Domain stats cards skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">
          <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-border bg-surface p-5 h-32" />
          <div className="lg:col-span-4 rounded-xl border border-border bg-surface p-5 h-32" />
          <div className="lg:col-span-4 rounded-xl border border-border bg-surface p-5 h-32" />
        </div>

        {/* Content grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px] gap-5">
          <div className="rounded-lg border border-border bg-surface p-5 h-56" />
          <div className="rounded-lg border border-border bg-surface p-4 h-48" />
        </div>
      </div>
    </div>
  );
}
