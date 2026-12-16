"use client";

import { useMemo } from "react";

const STATUS_BUCKETS = [
  { key: "plan", label: "Plan", dotClass: "bg-status-plan" },
  { key: "watching", label: "Watching (Anime)", dotClass: "bg-status-active" },
  { key: "reading", label: "Reading (Manga)", dotClass: "bg-accent" },
  { key: "on_hold", label: "On Hold", dotClass: "bg-status-hold" },
  { key: "dropped", label: "Dropped", dotClass: "bg-status-drop" },
  { key: "completed", label: "Completed", dotClass: "bg-status-done" },
];

function resolveBucketKey(item) {
  const s = String(item?.status || "").toLowerCase();
  const mediaType = String(
    item?.media_type || item?.mediaType || "anime"
  ).toLowerCase();

  if (["plan", "plan_to_watch", "plan_to_read", "planned"].includes(s)) {
    return "plan";
  }
  if (s === "watching" || s === "reading") {
    return mediaType === "manga" ? "reading" : "watching";
  }
  if (s === "on_hold" || s === "paused") return "on_hold";
  if (s === "dropped") return "dropped";
  if (s === "completed" || s === "finished") return "completed";
  return "plan";
}

/**
 * RecentActivity - Ringkasan 6 kategori Koleksi Status pengguna dari data Tracker backend.
 */
export default function RecentActivity({ trackerItems = [], isLoading = false }) {
  const { total, rows } = useMemo(() => {
    const counts = {
      plan: 0,
      watching: 0,
      reading: 0,
      on_hold: 0,
      dropped: 0,
      completed: 0,
    };

    for (const item of trackerItems) {
      const bucket = resolveBucketKey(item);
      counts[bucket] += 1;
    }

    return {
      total: trackerItems.length,
      rows: STATUS_BUCKETS.map((bucket) => ({
        ...bucket,
        count: counts[bucket.key],
      })),
    };
  }, [trackerItems]);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text tracking-tight">
          Koleksi Status
        </h3>
        {!isLoading && total > 0 && (
          <span className="text-[11px] font-semibold text-text-2 tabular-nums">
            {total.toLocaleString("id-ID")} total
          </span>
        )}
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 space-y-2.5 animate-pulse"
        >
          <span className="sr-only">Memuat ringkasan status koleksi...</span>
          <div className="h-2 w-full rounded-full bg-surface-2" />
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="flex items-center justify-between gap-3">
              <div className="h-3 w-28 rounded bg-surface-2" />
              <div className="h-3 w-6 rounded bg-surface-2" />
            </div>
          ))}
        </div>
      ) : total === 0 ? (
        <p className="mt-2.5 text-xs text-text-2 leading-relaxed">
          Belum ada koleksi di Tracker. Tambahkan judul dari halaman Jelajah untuk melihat sebaran status.
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {/* Bar Distribusi Status Nyata */}
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-surface-2 flex gap-px"
            aria-hidden="true"
          >
            {rows
              .filter((r) => r.count > 0)
              .map((row) => (
                <div
                  key={row.key}
                  className={`h-full transition-all duration-300 ${row.dotClass}`}
                  style={{ width: `${(row.count / total) * 100}%` }}
                />
              ))}
          </div>

          <div className="space-y-1.5">
            {rows.map((row) => {
              const hasItems = row.count > 0;
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 py-0.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${row.dotClass}`}
                      aria-hidden="true"
                    />
                    <span
                      className={
                        hasItems
                          ? "font-semibold text-text truncate"
                          : "font-medium text-text-3 truncate"
                      }
                    >
                      {row.label}
                    </span>
                  </div>

                  <span
                    className={
                      hasItems
                        ? "shrink-0 font-bold text-text tabular-nums"
                        : "shrink-0 font-semibold text-text-3 tabular-nums"
                    }
                  >
                    {row.count.toLocaleString("id-ID")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
