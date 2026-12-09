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
 * RecentActivity — Menampilkan ringkasan total 6 kategori Koleksi Status
 * (Plan, Watching (Anime), Reading (Manga), On Hold, Dropped, Completed).
 */
export default function RecentActivity({ trackerItems = [] }) {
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
    <div className="rounded-none border border-border bg-surface p-4 shadow-xs">
      <h3 className="text-sm font-bold text-text tracking-tight">
        Koleksi Status
      </h3>

      {total === 0 ? (
        <p className="mt-2.5 text-xs text-text-3">
          Belum ada koleksi di tracker.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-3 py-0.5 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`h-2 w-2 shrink-0 rounded-[2px] ${row.dotClass}`}
                  aria-hidden="true"
                />
                <span className="font-medium text-text truncate">
                  {row.label}
                </span>
              </div>

              <span className="shrink-0 font-bold text-text tabular-nums">
                {row.count.toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
