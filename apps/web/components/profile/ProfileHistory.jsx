"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpDown,
  History,
  Loader2,
  MessageSquare,
  RefreshCw,
  Trash2,
} from "lucide-react";
import ProfilePagination from "@/components/profile/ProfilePagination";
import SegmentedSwitch from "@/components/ui/SegmentedSwitch";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import {
  getTrackerStatusDotClass,
  resolveTrackerTimestamp,
} from "@/lib/trackerHelper";
import { decodeCommentEntities } from "@/lib/profilePresets";

const ITEMS_PER_PAGE = 10;

const ACTIVITY_TYPE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "tracking", label: "Tracking" },
  { id: "comment", label: "Komentar" },
];

function formatTrackingActionText(entry) {
  const mediaType = String(entry.mediaType || "anime").toLowerCase();
  const unit = mediaType === "manga" ? "Chapter" : "Episode";
  const statusLabel = getStatusLabel(entry.status, mediaType);
  const prevStatusLabel = entry.previousStatus
    ? getStatusLabel(entry.previousStatus, mediaType)
    : null;
  const progress = Math.max(0, Number(entry.progress) || 0);
  const prevProgress =
    entry.previousProgress !== null && entry.previousProgress !== undefined
      ? Number(entry.previousProgress)
      : null;

  switch (entry.actionType) {
    case "added":
      return progress > 0
        ? `Ditambahkan ke Tracker (${statusLabel}, ${unit} ${progress})`
        : `Ditambahkan ke Tracker (${statusLabel})`;
    case "progress_incremented":
      return prevProgress !== null
        ? `Progres +1: ${unit} ${prevProgress} ke ${progress} (${statusLabel})`
        : `Progres +1 ke ${unit} ${progress} (${statusLabel})`;
    case "progress_updated":
      return prevProgress !== null && prevProgress !== progress
        ? `Progres diperbarui: ${unit} ${prevProgress} ke ${progress} (${statusLabel})`
        : `Progres diperbarui ke ${unit} ${progress} (${statusLabel})`;
    case "status_changed":
      return prevStatusLabel && prevStatusLabel !== statusLabel
        ? `Status diubah dari ${prevStatusLabel} ke ${statusLabel} (${unit} ${progress})`
        : `Status diubah ke ${statusLabel} (${unit} ${progress})`;
    case "completed":
      return entry.total > 0
        ? `Menyelesaikan seluruh ${unit.toLowerCase()} (${progress}/${entry.total})`
        : `${mediaType === "manga" ? "Selesai dibaca" : "Selesai ditonton"} (${unit} ${progress})`;
    case "deleted":
      return `Dihapus dari daftar Tracker (terakhir ${statusLabel}, ${unit} ${progress})`;
    default:
      return `${statusLabel} (${unit} ${progress})`;
  }
}

/**
 * ProfileHistory - Linimasa aktivitas terpadu milik pengguna yang menggabungkan:
 * 1. Log aktivitas tracking lengkap dari GET /api/tracker/activities (tambah, +1, ubah status, selesai, hapus)
 * 2. Aktivitas komentar dari GET /api/comments/me
 * Pembersihan log tracking terhubung langsung ke DELETE /api/tracker/activities di backend.
 */
export default function ProfileHistory({
  trackerItems = [],
  trackerActivities = [],
  comments = [],
  isLoading = false,
  error = null,
  onRetry,
  onClearTrackingActivities,
}) {
  const [activityFilter, setActivityFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (!confirmClearOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isClearing) setConfirmClearOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmClearOpen, isClearing]);

  // Peta judul dari tracker untuk memperkaya tampilan komentar
  const titleMap = useMemo(() => {
    const map = new Map();
    for (const item of trackerItems) {
      const mType = String(item.media_type || item.mediaType || "anime").toLowerCase();
      const malId = Number(item.mal_id || item.malId);
      if (malId > 0 && item.title) {
        map.set(`${mType}:${malId}`, item.title);
      }
    }
    return map;
  }, [trackerItems]);

  // Gabungkan aktivitas tracking (dari activity_log backend, atau fallback snapshot tracker jika log lama kosong) + komentar
  const unifiedActivities = useMemo(() => {
    const entries = [];

    const trackingSource =
      trackerActivities.length > 0
        ? trackerActivities
        : trackerItems
            .map((it) => {
              const ts = resolveTrackerTimestamp(it);
              if (!ts) return null;
              const mediaType = String(
                it.media_type || it.mediaType || "anime"
              ).toLowerCase();
              const status = String(it.status || "plan").toLowerCase();
              const progress = Number(it.progress) || 0;
              return {
                id: `snapshot_${it.id}`,
                mediaType,
                malId: Number(it.mal_id || it.malId),
                title: it.title || "Judul",
                actionType:
                  status === "completed"
                    ? "completed"
                    : progress > 0
                      ? "progress_updated"
                      : "added",
                status,
                previousStatus: null,
                progress,
                previousProgress: null,
                total: Number(it.total) || 0,
                createdAt: ts,
              };
            })
            .filter(Boolean);

    for (const act of trackingSource) {
      const tsMs = new Date(act.createdAt || 0).getTime();
      if (!Number.isFinite(tsMs) || tsMs <= 0) continue;
      const mediaType = String(act.mediaType || "anime").toLowerCase();
      const malId = Number(act.malId);
      entries.push({
        kind: "tracking",
        entryKey: `trk:${act.id}:${tsMs}`,
        title: act.title || `${mediaType === "manga" ? "Manga" : "Anime"} #${malId}`,
        mediaType,
        malId,
        summary: formatTrackingActionText(act),
        detailText: null,
        dotClass:
          act.actionType === "deleted"
            ? "bg-destructive"
            : getTrackerStatusDotClass(act.status, mediaType),
        ts: act.createdAt,
        tsMs,
      });
    }

    for (const comment of comments) {
      const ts = comment.createdAt || comment.created_at;
      const tsMs = new Date(ts || 0).getTime();
      if (!Number.isFinite(tsMs) || tsMs <= 0) continue;
      const mediaType = String(
        comment.mediaType || comment.media_type || "anime"
      ).toLowerCase();
      const malId = Number(comment.malId || comment.mal_id);
      const resolvedTitle =
        titleMap.get(`${mediaType}:${malId}`) ||
        `${mediaType === "manga" ? "Manga" : "Anime"} #${malId}`;
      const decoded = decodeCommentEntities(comment.content || "");
      const isReply = Boolean(comment.parentId || comment.parent_id);
      entries.push({
        kind: "comment",
        entryKey: `cmt:${comment.id}:${tsMs}`,
        title: resolvedTitle,
        mediaType,
        malId,
        summary: isReply ? "Membalas komentar" : "Menulis komentar",
        detailText: decoded,
        dotClass: "bg-primary",
        ts,
        tsMs,
      });
    }

    const filtered =
      activityFilter === "all"
        ? entries
        : entries.filter((entry) => entry.kind === activityFilter);

    filtered.sort((a, b) =>
      sortOrder === "oldest" ? a.tsMs - b.tsMs : b.tsMs - a.tsMs
    );

    return filtered;
  }, [trackerActivities, trackerItems, comments, titleMap, activityFilter, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(unifiedActivities.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return unifiedActivities.slice(start, start + ITEMS_PER_PAGE);
  }, [unifiedActivities, safePage]);

  const handleConfirmClear = async () => {
    if (!onClearTrackingActivities) return;
    setIsClearing(true);
    try {
      await onClearTrackingActivities();
      setCurrentPage(1);
      setConfirmClearOpen(false);
    } finally {
      setIsClearing(false);
    }
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-border bg-surface divide-y divide-border animate-pulse"
      >
        <span className="sr-only">Memuat riwayat aktivitas...</span>
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="px-4 py-3.5 space-y-2">
            <div className="h-3.5 w-2/5 rounded bg-surface-2" />
            <div className="flex items-center justify-between gap-3">
              <div className="h-3 w-1/2 rounded bg-surface-2" />
              <div className="h-3 w-24 rounded bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-destructive/35 bg-surface p-4 sm:p-5 text-xs sm:text-sm text-text"
      >
        <div className="flex items-center gap-3">
          <AlertCircle
            size={18}
            className="text-destructive dark:text-st-drop-muted shrink-0"
            aria-hidden="true"
          />
          <span className="font-medium leading-relaxed">{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive-hover px-4 py-2 text-xs font-bold text-primary-foreground transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        )}
      </div>
    );
  }

  const startItem = (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(safePage * ITEMS_PER_PAGE, unifiedActivities.length);
  const displaySummary =
    unifiedActivities.length === 0
      ? "0 aktivitas"
      : totalPages > 1
        ? `Menampilkan ${startItem}-${endItem} dari ${unifiedActivities.length} aktivitas`
        : `Menampilkan ${unifiedActivities.length} aktivitas`;

  const confirmModal =
    confirmClearOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-history-dialog-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isClearing) {
                setConfirmClearOpen(false);
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-xl space-y-4">
              <div className="space-y-1.5">
                <h3
                  id="clear-history-dialog-title"
                  className="text-base font-bold text-text tracking-tight font-heading"
                >
                  Hapus Log Aktivitas Tracking?
                </h3>
                <p className="text-xs sm:text-sm text-text-2 leading-relaxed">
                  Riwayat perubahan tracking akan dikosongkan. Daftar koleksi Tracker dan komentar Anda tetap tersimpan.
                </p>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isClearing}
                  onClick={handleConfirmClear}
                  className="flex-1 min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive-hover px-4 text-xs sm:text-sm font-bold text-primary-foreground transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  {isClearing && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                  <span>{isClearing ? "Menghapus..." : "Ya, Hapus"}</span>
                </button>
                <button
                  type="button"
                  disabled={isClearing}
                  onClick={() => setConfirmClearOpen(false)}
                  className="flex-1 min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center rounded-lg border border-border bg-surface-2 hover:bg-surface-2-hover px-4 text-xs sm:text-sm font-semibold text-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Bar Filter & Kontrol Urutan */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <SegmentedSwitch
            options={ACTIVITY_TYPE_FILTERS}
            value={activityFilter}
            onChange={(nextFilter) => {
              setActivityFilter(nextFilter);
              setCurrentPage(1);
            }}
            variant="primary"
            size="xxs"
            rounded="md"
            className="w-full sm:w-64"
            ariaLabel="Filter jenis aktivitas"
          />
          <p className="hidden md:block text-xs font-medium text-text-2 tabular-nums whitespace-nowrap">
            {displaySummary}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <p className="md:hidden text-[11px] font-medium text-text-2 tabular-nums">
            {displaySummary}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"));
                setCurrentPage(1);
              }}
              aria-label={`Urutkan aktivitas: ${
                sortOrder === "newest" ? "Terbaru" : "Terlama"
              } (klik untuk ganti)`}
              title="Ganti urutan waktu aktivitas"
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-surface hover:border-primary/40 hover:bg-primary-soft hover:text-primary-text px-3.5 py-2 text-xs font-semibold text-text-2 transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              <ArrowUpDown size={13} className="shrink-0" aria-hidden="true" />
              <span>{sortOrder === "newest" ? "Terbaru" : "Terlama"}</span>
            </button>

            {onClearTrackingActivities && trackerActivities.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-destructive/30 bg-surface hover:bg-st-drop-soft px-3.5 py-2 text-xs font-semibold text-destructive dark:text-st-drop-muted transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                <Trash2 size={13} className="shrink-0" aria-hidden="true" />
                <span>Hapus Log</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {unifiedActivities.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface px-6 py-10 text-center">
          <History size={22} className="text-primary-text" aria-hidden="true" />
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-bold text-text">
              {activityFilter === "comment"
                ? "Belum ada aktivitas komentar"
                : activityFilter === "tracking"
                  ? "Belum ada aktivitas tracking"
                  : "Belum ada aktivitas tercatat"}
            </h3>
            <p className="text-xs sm:text-sm text-text-2 leading-relaxed">
              {activityFilter === "comment"
                ? "Komentar dan balasan yang Anda kirim di halaman detail akan tampil di sini."
                : activityFilter === "tracking"
                  ? "Tambahkan judul atau perbarui progres episode dan chapter di Tracker untuk mulai mencatat riwayat."
                  : "Aktivitas perubahan progres Tracker dan komentar Anda akan terkumpul di linimasa ini."}
            </p>
          </div>
          <Link
            href={activityFilter === "tracking" ? "/tracker/" : "/explore/"}
            className="mt-1 inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center rounded-lg border border-primary/25 bg-primary-soft px-4 py-2 text-xs font-semibold text-primary-text hover:bg-primary hover:text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            {activityFilter === "tracking" ? "Buka Tracker" : "Jelajahi Katalog"}
          </Link>
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          <div className="rounded-xl border border-border bg-surface overflow-hidden divide-y divide-border">
            {paginatedItems.map((entry) => {
              const dateStr = new Date(entry.ts).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });
              const timeStr = new Date(entry.ts).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              });
              const detailHref =
                entry.malId > 0
                  ? `/detail/?type=${entry.mediaType}&id=${entry.malId}`
                  : "/tracker/";
              const isAnime = entry.mediaType === "anime";

              return (
                <Link
                  key={entry.entryKey}
                  href={detailHref}
                  className="group block px-4 py-3.5 sm:px-5 sm:py-4 space-y-2 transition-colors hover:bg-surface-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ring"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={
                          isAnime
                            ? "inline-flex shrink-0 items-center rounded-md border border-primary/25 bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-text"
                            : "inline-flex shrink-0 items-center rounded-md border border-st-hold-badge/40 bg-st-hold-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-st-hold-soft-text"
                        }
                      >
                        {entry.mediaType}
                      </span>
                      <p
                        title={entry.title}
                        className="text-xs sm:text-sm font-bold text-text group-hover:text-primary-text transition-colors leading-snug line-clamp-1"
                      >
                        {entry.title}
                      </p>
                    </div>

                    <span className="shrink-0 text-[11px] font-medium text-text-3 tabular-nums">
                      {dateStr} · {timeStr}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold text-text-2">
                    {entry.kind === "comment" ? (
                      <MessageSquare
                        size={13}
                        className="shrink-0 text-primary-text"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${entry.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{entry.summary}</span>
                  </div>

                  {entry.detailText && (
                    <p className="text-xs text-text leading-relaxed line-clamp-2 pl-3 py-1 border-l-2 border-primary/40 bg-primary-soft/30 rounded-r-md">
                      &ldquo;{entry.detailText}&rdquo;
                    </p>
                  )}
                </Link>
              );
            })}
          </div>

          <ProfilePagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            ariaLabel="Navigasi halaman aktivitas"
            className="pt-1"
          />
        </div>
      )}

      {confirmModal}
    </div>
  );
}
