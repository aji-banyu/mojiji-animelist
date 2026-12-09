"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpDown, Trash2 } from "lucide-react";
import ProfilePagination from "@/components/profile/ProfilePagination";
import {
  getTrackerStatusDotClass,
  resolveTrackerTimestamp,
} from "@/lib/trackerHelper";
import useProfileStore from "@/store/profileStore";

const ITEMS_PER_PAGE = 10;

/**
 * ProfileHistory — Linimasa pembaruan koleksi Tracker pengguna:
 * - Teks jumlah tampil di kiri atas
 * - Toggle Terbaru/Terlama dalam 1 tombol + Hapus Riwayat di pojok kanan atas
 * - Entri riwayat hanya tampilan teks (tanpa klik ke detail & tanpa hapus satuan)
 * - Keterangan status memakai istilah seragam (Plan to Watch/Read, Watching/Reading, On-Hold, Dropped, Completed)
 */
function getHistoryStatusText(item) {
  const status = String(item?.status || "").toLowerCase();
  const isManga =
    String(item?.media_type || item?.mediaType || "anime").toLowerCase() ===
    "manga";
  const progress = Math.max(0, Number(item?.progress) || 0);

  if (status === "watching" || status === "reading") {
    return isManga ? `Reading Ch ${progress}` : `Watching Ep ${progress}`;
  }
  if (status === "completed" || status === "finished") {
    return "Completed";
  }
  if (["plan", "plan_to_watch", "plan_to_read", "planned"].includes(status)) {
    return isManga ? "Plan to Read" : "Plan to Watch";
  }
  if (status === "on_hold" || status === "paused") {
    return "On-Hold";
  }
  if (status === "dropped") {
    return "Dropped";
  }
  return item?.status || "Updated";
}

export default function ProfileHistory({ trackerItems = [] }) {
  const historyClearedAt = useProfileStore((s) => s.historyClearedAt);
  const clearAllHistory = useProfileStore((s) => s.clearAllHistory);

  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Tutup dialog konfirmasi hapus dengan Escape
  useEffect(() => {
    if (!confirmClearOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setConfirmClearOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmClearOpen]);

  const historyItems = useMemo(() => {
    const visible = trackerItems
      .map((it) => {
        const ts = resolveTrackerTimestamp(it);
        if (!ts) return null;
        const tsMs = new Date(ts).getTime();
        if (!Number.isFinite(tsMs) || tsMs <= 0) return null;
        if (historyClearedAt > 0 && tsMs <= historyClearedAt) return null;
        return { item: it, ts, tsMs, entryKey: `${it.id}:${tsMs}` };
      })
      .filter(Boolean);

    visible.sort((a, b) =>
      sortOrder === "oldest" ? a.tsMs - b.tsMs : b.tsMs - a.tsMs
    );

    return visible;
  }, [trackerItems, historyClearedAt, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(historyItems.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return historyItems.slice(start, start + ITEMS_PER_PAGE);
  }, [historyItems, safePage]);

  const latestTsMs = useMemo(() => {
    return historyItems.reduce((max, entry) => Math.max(max, entry.tsMs), 0);
  }, [historyItems]);

  if (historyItems.length === 0) {
    return (
      <div className="rounded-none border border-border bg-surface p-6 sm:p-8 text-center shadow-xs">
        <p className="text-xs sm:text-sm text-text-2">Belum ada riwayat aktivitas.</p>
      </div>
    );
  }

  const startItem = (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(safePage * ITEMS_PER_PAGE, historyItems.length);
  const displaySummary =
    totalPages > 1
      ? `Menampilkan ${startItem}–${endItem} dari ${historyItems.length} riwayat`
      : `Menampilkan ${historyItems.length} riwayat`;

  const confirmModal =
    confirmClearOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-history-dialog-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
          >
            <div className="w-full max-w-[330px] sm:max-w-sm rounded-lg border border-border bg-surface p-4 sm:p-6 shadow-xl space-y-3.5 sm:space-y-4">
              <div className="space-y-1.5">
                <h3
                  id="clear-history-dialog-title"
                  className="text-base sm:text-lg font-bold text-text tracking-tight font-heading"
                >
                  Hapus Semua Riwayat?
                </h3>
                <p className="text-xs sm:text-[13px] text-text-2 leading-relaxed">
                  Seluruh riwayat aktivitas saat ini akan dibersihkan dari halaman profil tanpa menghapus koleksi di tracker Anda.
                </p>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearAllHistory(latestTsMs);
                    setCurrentPage(1);
                    setConfirmClearOpen(false);
                  }}
                  className="flex-1 h-9 sm:h-10 inline-flex items-center justify-center rounded-md bg-destructive hover:bg-destructive-hover px-3.5 sm:px-4 text-xs sm:text-[13px] font-bold text-primary-foreground shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="flex-1 h-9 sm:h-10 inline-flex items-center justify-center rounded-md border border-border bg-surface-2 hover:bg-surface-2-hover hover:border-border-hover px-3.5 sm:px-4 text-xs sm:text-[13px] font-semibold text-text-2 hover:text-text transition-all active:scale-95 cursor-pointer"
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
      {/* Bar Kontrol: di mobile tombol Terbaru/Hapus Riwayat di pojok kanan (teks Menampilkan disembunyikan); di sm+ Menampilkan kiri & tombol kanan */}
      <div className="flex items-center justify-end sm:justify-between gap-2">
        <p className="hidden sm:block text-xs font-medium text-text-2 tabular-nums">
          {displaySummary}
        </p>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"));
              setCurrentPage(1);
            }}
            aria-label={`Urutkan riwayat: ${
              sortOrder === "newest" ? "Terbaru" : "Terlama"
            } (klik untuk ganti)`}
            title="Klik untuk berganti antara Terbaru dan Terlama"
            className="inline-flex h-7 sm:h-auto items-center gap-1.5 rounded-md border border-border bg-surface hover:bg-surface-2 hover:text-text px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-text-2 transition-colors cursor-pointer select-none active:scale-95"
          >
            <ArrowUpDown size={12} className="sm:h-[13px] sm:w-[13px] shrink-0" aria-hidden="true" />
            <span>{sortOrder === "newest" ? "Terbaru" : "Terlama"}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex h-7 sm:h-auto items-center gap-1.5 rounded-md border border-border bg-surface hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-text-2 transition-colors cursor-pointer select-none active:scale-95"
          >
            <Trash2 size={12} className="sm:h-[13px] sm:w-[13px] shrink-0" aria-hidden="true" />
            <span>Hapus Riwayat</span>
          </button>
        </div>
      </div>

      {/* Daftar Riwayat & Pagination (tinggi stabil di desktop sm+) */}
      <div
        className={
          totalPages > 1
            ? "flex flex-col justify-between gap-3 sm:gap-4 sm:min-h-[680px]"
            : "space-y-3 sm:space-y-4"
        }
      >
        <div className="rounded-none border border-border bg-surface overflow-hidden shadow-xs">
          <div className="divide-y divide-border">
            {paginatedItems.map(({ item, ts, entryKey }) => {
              const statusText = getHistoryStatusText(item);
              const statusDotClass = getTrackerStatusDotClass(
                item?.status,
                item?.media_type || item?.mediaType
              );

              const dateStr = new Date(ts).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              const timeStr = new Date(ts).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div key={entryKey} className="px-3 py-2.5 sm:px-4 sm:py-3 space-y-1 select-none">
                  <p
                    title={item.title || "Judul"}
                    className="text-xs sm:text-sm font-bold text-text leading-snug line-clamp-1"
                  >
                    {item.title || "Judul"}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] sm:text-xs font-semibold text-text-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-[2px] ${statusDotClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{statusText}</span>
                    </span>
                    <span className="shrink-0 text-[10px] sm:text-xs font-medium text-text-3 tabular-nums">
                      {dateStr} · {timeStr}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pagination (< dan >) saat lebih dari 10 entri */}
        <ProfilePagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          ariaLabel="Navigasi halaman aktivitas"
          className="pt-2"
        />
      </div>

      {confirmModal}
    </div>
  );
}
