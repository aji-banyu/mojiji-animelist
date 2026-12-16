export default function ReminderLoading() {
  return (
    <div
      className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 py-6 sm:px-6 sm:py-9 lg:px-8 pb-24 md:pb-20 animate-pulse"
      aria-busy="true"
      aria-label="Memuat halaman pengingat jadwal"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
          <div className="space-y-2">
            <div className="h-3.5 w-32 rounded bg-surface-2" />
            <div className="h-8 w-52 rounded-lg bg-surface-2" />
            <div className="h-4 w-80 max-w-full rounded bg-surface-2" />
          </div>
          <div className="h-9 w-36 rounded-full bg-surface-2" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-24 rounded-2xl border border-border bg-surface" />
          <div className="lg:col-span-5 h-24 rounded-2xl border border-border bg-surface" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-[420px] rounded-2xl border border-border bg-surface" />
          <div className="lg:col-span-7 h-[420px] rounded-2xl border border-border bg-surface" />
        </div>
      </div>
    </div>
  );
}
