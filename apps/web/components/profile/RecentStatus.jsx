"use client";

import { useMemo, useState } from "react";
import { BookOpen, Film } from "lucide-react";
import ProfilePagination from "@/components/profile/ProfilePagination";
import {
  calculateProgressPercent,
  resolveTrackerTimestamp,
  resolveTrackerTotal,
} from "@/lib/trackerHelper";

const MAX_ACTIVE_ITEMS = 4;

/**
 * RecentStatus — Menampilkan daftar anime/manga yang sedang aktif ditonton atau dibaca
 * (maks 4 per halaman) dengan pagination < dan > tanpa klik detail item.
 */
export default function RecentStatus({ trackerItems = [] }) {
  const [currentPage, setCurrentPage] = useState(1);

  const activeItems = useMemo(() => {
    return trackerItems
      .filter((it) => {
        const s = String(it.status || "").toLowerCase();
        return s === "watching" || s === "reading";
      })
      .sort((a, b) => {
        const aMs = new Date(resolveTrackerTimestamp(a) || 0).getTime();
        const bMs = new Date(resolveTrackerTimestamp(b) || 0).getTime();
        return bMs - aMs;
      });
  }, [trackerItems]);

  const totalActive = activeItems.length;
  const totalPages = Math.max(1, Math.ceil(totalActive / MAX_ACTIVE_ITEMS));
  const safePage = Math.min(currentPage, totalPages);

  const visibleItems = useMemo(() => {
    const start = (safePage - 1) * MAX_ACTIVE_ITEMS;
    return activeItems.slice(start, start + MAX_ACTIVE_ITEMS);
  }, [activeItems, safePage]);

  const emptySlotCount =
    totalPages > 1 ? Math.max(0, MAX_ACTIVE_ITEMS - visibleItems.length) : 0;

  return (
    <div className="rounded-none border border-border bg-surface p-4 sm:p-5 shadow-xs flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text tracking-tight">
          Sedang Ditonton &amp; Dibaca
        </h3>
        {totalActive > 0 && (
          <span className="text-[11px] font-semibold text-text-2 tabular-nums">
            {totalActive.toLocaleString("id-ID")} aktif
          </span>
        )}
      </div>

      {totalActive === 0 ? (
        <p className="mt-3 text-xs text-text-3">
          Belum ada anime atau manga yang sedang ditonton atau dibaca.
        </p>
      ) : (
        <div className="mt-3.5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {visibleItems.map((item) => {
              const mediaType = (
                item.media_type ||
                item.mediaType ||
                "anime"
              ).toLowerCase();
              const isAnime = mediaType === "anime";
              const MediaIcon = isAnime ? Film : BookOpen;
              const unit = isAnime ? "Ep" : "Ch";
              const malId = item.mal_id || item.malId;
              const posterUrl = item.image_url || item.imageUrl;
              const progress = Math.max(0, Number(item.progress) || 0);
              const resolvedTotal = resolveTrackerTotal(item);
              const total =
                resolvedTotal > 0 ? resolvedTotal : Number(item.total) || 0;
              const totalLabel = total > 0 ? total : "TBA";
              const percent = calculateProgressPercent(
                progress,
                total,
                item.status
              );

              return (
                <div
                  key={item.id ?? `${mediaType}-${malId}`}
                  className="flex items-center gap-3 select-none"
                >
                  <div className="shrink-0 w-10 h-14 rounded-md overflow-hidden border border-border/60 bg-surface-2">
                    {posterUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={posterUrl}
                        alt={item.title || "Poster"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <MediaIcon size={16} className="text-text-3" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      title={item.title}
                      className="truncate text-xs sm:text-[13px] font-semibold text-text leading-snug"
                    >
                      {item.title || "Judul"}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-text-2 tabular-nums">
                      <span className="truncate">
                        {isAnime ? "Anime" : "Manga"} • {unit} {progress} /{" "}
                        {totalLabel}
                      </span>
                      <span className="shrink-0 font-semibold text-text">
                        {percent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full bg-status-active transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            {Array.from({ length: emptySlotCount }).map((_, idx) => (
              <div
                key={`spacer-${idx}`}
                className="h-14 select-none pointer-events-none"
                aria-hidden="true"
              />
            ))}
          </div>

          {/* Kontrol Pagination < dan > beserta keterangan halaman di bawahnya */}
          <ProfilePagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            showWhenSinglePage={true}
            ariaLabel="Navigasi halaman sedang ditonton dan dibaca"
            className="pt-2 border-t border-border/60"
          />
        </div>
      )}
    </div>
  );
}
