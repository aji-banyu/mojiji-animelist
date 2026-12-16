"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Film } from "lucide-react";
import ProfilePagination from "@/components/profile/ProfilePagination";
import {
  calculateProgressPercent,
  resolveTrackerTimestamp,
  resolveTrackerTotal,
} from "@/lib/trackerHelper";

const MAX_ACTIVE_ITEMS = 4;

/**
 * RecentStatus - Daftar anime/manga yang sedang aktif ditonton atau dibaca
 * (maks 4 per halaman) dengan tautan langsung ke halaman detail.
 */
export default function RecentStatus({ trackerItems = [], isLoading = false }) {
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
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text tracking-tight">
          Sedang Ditonton &amp; Dibaca
        </h3>
        {!isLoading && totalActive > 0 && (
          <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary-text tabular-nums">
            {totalActive.toLocaleString("id-ID")} aktif
          </span>
        )}
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-3.5 space-y-3 animate-pulse"
        >
          <span className="sr-only">Memuat daftar tontonan dan bacaan aktif...</span>
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="h-14 w-10 shrink-0 rounded-md bg-surface-2" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded bg-surface-2" />
                <div className="h-2.5 w-1/3 rounded bg-surface-2" />
                <div className="h-1.5 w-full rounded-full bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      ) : totalActive === 0 ? (
        <div className="mt-3 flex flex-col items-start gap-2.5">
          <p className="text-xs text-text-2 leading-relaxed">
            Belum ada judul yang sedang aktif. Tandai anime atau manga sebagai sedang ditonton atau dibaca di Tracker.
          </p>
          <Link
            href="/explore/"
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center rounded-lg border border-primary/25 bg-primary-soft px-3.5 py-2 text-xs font-semibold text-primary-text hover:bg-primary hover:text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <div className="mt-3.5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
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
              const detailHref = malId
                ? `/detail/?type=${mediaType}&id=${malId}`
                : "/tracker/";

              return (
                <Link
                  key={item.id ?? `${mediaType}-${malId}`}
                  href={detailHref}
                  className="group flex items-center gap-3 rounded-lg p-1.5 -mx-1.5 transition-colors hover:bg-surface-2/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  <div className="shrink-0 w-10 h-14 rounded-md overflow-hidden border border-border/60 bg-surface-2">
                    {posterUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={posterUrl}
                        alt={item.title || "Poster"}
                        width={40}
                        height={56}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <MediaIcon size={16} className="text-text-3" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      title={item.title}
                      className="truncate text-xs sm:text-[13px] font-semibold text-text group-hover:text-primary-text transition-colors leading-snug"
                    >
                      {item.title || "Judul"}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-text-2 tabular-nums">
                      <span className="truncate">
                        <span
                          className={
                            isAnime
                              ? "font-semibold text-primary-text"
                              : "font-semibold text-[#9e4312] dark:text-media-manga"
                          }
                        >
                          {isAnime ? "Anime" : "Manga"}
                        </span>{" "}
                        · {unit} {progress} / {totalLabel}
                      </span>
                      <span className="shrink-0 font-semibold text-text">
                        {percent}%
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isAnime ? "bg-media-anime" : "bg-media-manga"
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}

            {Array.from({ length: emptySlotCount }).map((_, idx) => (
              <div
                key={`spacer-${idx}`}
                className="h-[68px] select-none pointer-events-none"
                aria-hidden="true"
              />
            ))}
          </div>

          <ProfilePagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            showWhenSinglePage={false}
            ariaLabel="Navigasi halaman sedang ditonton dan dibaca"
            className="pt-2 border-t border-border/60"
          />
        </div>
      )}
    </div>
  );
}
