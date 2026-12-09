export default function ReminderLoading() {
  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-3 py-6 sm:py-10 sm:px-6 lg:px-8 pb-24 md:pb-20 animate-pulse">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-2 border-b border-border/70 pb-4">
          <div className="h-3.5 w-32 rounded bg-surface-2" />
          <div className="h-8 w-52 rounded-lg bg-surface-2" />
          <div className="h-4 w-80 max-w-full rounded bg-surface-2" />
        </div>

        <div className="h-11 w-full rounded-xl border border-border bg-surface" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          <div className="lg:col-span-5 h-96 rounded-xl border border-border bg-surface" />
          <div className="lg:col-span-7 h-96 rounded-xl border border-border bg-surface" />
        </div>
      </div>
    </div>
  );
}
