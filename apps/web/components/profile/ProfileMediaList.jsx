"use client";

import { useMemo, useState } from "react";
import { Film, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import ProfilePagination from "@/components/profile/ProfilePagination";
import SegmentedSwitch from "@/components/ui/SegmentedSwitch";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import {
  getTrackerStatusDotClass,
  resolveTrackerTotal,
} from "@/lib/trackerHelper";

const ITEMS_PER_PAGE = 10;

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "plan", label: "Plan to Watch" },
  { value: "watching", label: "Watching" },
  { value: "on_hold", label: "On-Hold" },
  { value: "dropped", label: "Dropped" },
  { value: "completed", label: "Completed" },
];

const MANGA_STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "plan", label: "Plan to Read" },
  { value: "reading", label: "Reading" },
  { value: "on_hold", label: "On-Hold" },
  { value: "dropped", label: "Dropped" },
  { value: "completed", label: "Completed" },
];

const STATUS_SORT_ORDER = {
  plan: 0,
  watching: 1,
  reading: 1,
  on_hold: 2,
  dropped: 3,
  completed: 4,
};

function normalizeMediaStatus(rawStatus, mediaType) {
  const s = String(rawStatus || "plan").toLowerCase();
  if (["plan", "plan_to_watch", "plan_to_read", "planned"].includes(s)) {
    return "plan";
  }
  if (s === "paused" || s === "on_hold") return "on_hold";
  if (s === "finished" || s === "completed") return "completed";
  if (s === "watching" || s === "reading") {
    return mediaType === "manga" ? "reading" : "watching";
  }
  return s;
}

/**
 * ProfileMediaList — Tabel daftar koleksi anime/manga pengguna pada tab Koleksi
 * dengan switcher Anime / Manga dan filter status.
 */
export default function ProfileMediaList({
  trackerItems = [],
  initialMediaType = "anime",
}) {
  const [mediaType, setMediaType] = useState(initialMediaType);
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const isAnime = mediaType === "anime";
  const filters = isAnime ? STATUS_FILTERS : MANGA_STATUS_FILTERS;

  const filteredItems = useMemo(() => {
    let items = trackerItems.filter((it) => {
      const type = (
        it.media_type ||
        it.mediaType ||
        "anime"
      ).toLowerCase();
      return type === mediaType;
    });

    if (statusFilter) {
      items = items.filter(
        (it) => normalizeMediaStatus(it.status, mediaType) === statusFilter
      );
    }

    items = [...items].sort((a, b) => {
      const aNorm = normalizeMediaStatus(a.status, mediaType);
      const bNorm = normalizeMediaStatus(b.status, mediaType);
      const aRank = STATUS_SORT_ORDER[aNorm] ?? 99;
      const bRank = STATUS_SORT_ORDER[bNorm] ?? 99;
      if (aRank !== bRank) return aRank - bRank;
      return (a.title || "").localeCompare(b.title || "", "id-ID");
    });

    return items;
  }, [trackerItems, mediaType, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, safePage]);

  const MediaIcon = isAnime ? Film : BookOpen;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Switch Tipe Koleksi (Anime | Manga) + Filter Status */}
      <div className="space-y-2 sm:space-y-3">
        <div className="flex items-center justify-between gap-3">
          <SegmentedSwitch
            options={[
              { id: "anime", label: "Anime" },
              { id: "manga", label: "Manga" },
            ]}
            value={mediaType}
            onChange={(nextType) => {
              setMediaType(nextType);
              setStatusFilter("");
              setCurrentPage(1);
            }}
            variant="primary"
            size="xxs"
            rounded="md"
            className="w-32 sm:w-36"
            ariaLabel="Filter Tipe Koleksi"
          />
          <span className="text-[11px] sm:text-xs font-medium text-text-2 tabular-nums">
            {filteredItems.length} judul
          </span>
        </div>

        {/* Bar Filter Status — ukuran tombol dirampingkan dan diselaraskan dengan switch */}
        <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2 sm:flex-wrap">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setStatusFilter(f.value);
                setCurrentPage(1);
              }}
              className={cn(
                "h-7 sm:h-auto w-full sm:w-auto inline-flex items-center justify-center rounded-md px-1.5 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs font-medium transition-colors cursor-pointer select-none border text-center whitespace-nowrap truncate",
                statusFilter === f.value
                  ? "bg-primary text-primary-foreground border-primary font-semibold"
                  : "bg-surface border-border text-text-2 hover:bg-surface-2 hover:text-text"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel & Pagination (tinggi stabil hanya di desktop sm+ agar mobile tidak menyisakan gap kosong) */}
      {filteredItems.length === 0 ? (
        <div className="rounded-none border border-border bg-surface p-6 sm:p-8 text-center shadow-xs">
          <p className="text-xs sm:text-sm text-text-2">
            {statusFilter
              ? `Belum ada ${isAnime ? "anime" : "manga"} dengan status ini.`
              : `Belum ada ${isAnime ? "anime" : "manga"} di daftar.`}
          </p>
        </div>
      ) : (
        <div
          className={
            totalPages > 1
              ? "flex flex-col justify-between gap-3 sm:gap-4 sm:min-h-[845px]"
              : "space-y-3 sm:space-y-4"
          }
        >
          <div className="rounded-none border border-border bg-surface overflow-hidden shadow-xs">
            {/* Header */}
            <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_160px_130px] gap-3 px-4 py-2.5 border-b border-border bg-surface-2/50 text-xs font-bold text-text uppercase tracking-wider">
              <span>Judul</span>
              <span className="text-center">Status</span>
              <span className="text-right">Progres</span>
            </div>

            {/* Baris Item */}
            <div className="divide-y divide-border">
              {paginatedItems.map((item) => {
                const type = (
                  item.media_type ||
                  item.mediaType ||
                  "anime"
                ).toLowerCase();
                const progress = Number(item.progress) || 0;
                const resolvedTotal = resolveTrackerTotal(item);
                const totalLabel = resolvedTotal > 0 ? resolvedTotal : "TBA";
                const unit = type === "manga" ? "Ch" : "Ep";
                const normalizedStatus = normalizeMediaStatus(item.status, type);
                const status = getStatusLabel(normalizedStatus, type);
                const statusDotClass = getTrackerStatusDotClass(normalizedStatus, type);

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px_130px] gap-0 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3 items-center select-none"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      {(item.image_url || item.imageUrl) ? (
                        <div className="shrink-0 w-9 h-12 rounded-sm sm:rounded-md overflow-hidden bg-surface-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image_url || item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="shrink-0 w-9 h-12 rounded-sm sm:rounded-md bg-surface-2 flex items-center justify-center">
                          <MediaIcon size={14} className="text-text-3" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 flex flex-col justify-center gap-1.5 sm:gap-0">
                        <p
                          title={item.title}
                          className="text-xs sm:text-sm font-bold sm:font-semibold text-text truncate leading-snug"
                        >
                          {item.title}
                        </p>
                        {/* Meta tampilan mobile: status di kiri & jumlah Ep/Ch di pojok kanan */}
                        <div className="flex items-center justify-between gap-2 text-[11px] sm:hidden leading-none">
                          <span className="inline-flex items-center gap-1.5 min-w-0 font-semibold text-text-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-[2px] ${statusDotClass}`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{status}</span>
                          </span>
                          <span className="shrink-0 font-semibold text-text tabular-nums">
                            {progress} / {totalLabel} {unit}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-text text-center hidden sm:block">
                      {status}
                    </span>
                    <span className="text-xs font-semibold text-text text-right hidden sm:block tabular-nums">
                      {progress} / {totalLabel} {unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <ProfilePagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            ariaLabel={`Navigasi halaman koleksi ${isAnime ? "anime" : "manga"}`}
            className="pt-2"
          />

          {totalPages <= 1 && (
            <p className="text-[11px] text-text-3 text-center">
              {filteredItems.length} {isAnime ? "anime" : "manga"} ditemukan
            </p>
          )}
        </div>
      )}
    </div>
  );
}
