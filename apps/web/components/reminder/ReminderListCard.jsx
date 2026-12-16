"use client";

import Link from "next/link";
import {
  AlertCircle,
  BellOff,
  BookOpen,
  CalendarClock,
  ExternalLink,
  Film,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  REMINDER_STATUS_FILTERS,
  formatReminderCountdown,
  formatReminderDateTime,
  getStatusBadgeMeta,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

function getStatusDotColor(status) {
  switch (status) {
    case "sent":
      return "bg-emerald-500";
    case "failed":
      return "bg-destructive";
    case "cancelled":
      return "bg-text-3";
    case "pending":
    default:
      return "bg-primary";
  }
}

function getEmptyStateCopy(statusFilter, hasSearch) {
  if (hasSearch) {
    return {
      title: "Tidak ada jadwal yang cocok",
      body: "Coba ubah kata kunci pencarian atau hapus filter untuk melihat seluruh pengingat.",
    };
  }

  switch (statusFilter) {
    case "sent":
      return {
        title: "Belum ada pengingat terkirim",
        body: "Jadwal yang sudah diproses dan dikirim ke peramban akan tercatat di tab ini.",
      };
    case "failed":
      return {
        title: "Tidak ada pengiriman yang gagal",
        body: "Semua jadwal berjalan lancar. Pengingat hanya masuk ke sini jika perangkat belum terdaftar saat jatuh tempo.",
      };
    case "all":
      return {
        title: "Belum ada pengingat terjadwal",
        body: "Gunakan formulir di samping untuk membuat jadwal tontonan atau bacaan pertamamu.",
      };
    case "pending":
    default:
      return {
        title: "Antrean pengingat sedang kosong",
        body: "Jadwalkan anime atau manga dari koleksi tracker di formulir samping agar notifikasi dikirim tepat waktu.",
      };
  }
}

function ReminderListSkeleton() {
  return (
    <div
      className="divide-y divide-border/70"
      aria-busy="true"
      aria-label="Memuat antrean pengingat"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-start gap-3.5 p-4 sm:px-6 sm:py-4 animate-pulse">
          <div className="h-[60px] w-11 shrink-0 rounded-md bg-surface-2" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="h-4 w-12 rounded bg-surface-2" />
              <div className="h-4 w-16 rounded bg-surface-2" />
            </div>
            <div className="h-4 w-2/3 rounded bg-surface-2" />
            <div className="h-3.5 w-1/2 rounded bg-surface-2" />
          </div>
          <div className="h-8 w-16 shrink-0 rounded-md bg-surface-2" />
        </div>
      ))}
    </div>
  );
}

/**
 * Antrean & riwayat pengingat dengan filter status, pencarian judul real-time,
 * thumbnail koleksi tracker, dan konfirmasi hapus inline (MJ-132).
 */
export default function ReminderListCard({
  reminders,
  totalCount = 0,
  statusCounts = { pending: 0, sent: 0, failed: 0, all: 0 },
  mediaImageMap,
  statusFilter,
  onChangeStatusFilter,
  searchQuery = "",
  onSearchChange,
  isLoading,
  isRefreshing,
  fetchError,
  actionError,
  confirmDeleteId,
  deletingId,
  nowMs,
  onRetry,
  onRefresh,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const hasSearch = Boolean(searchQuery.trim());
  const emptyCopy = getEmptyStateCopy(statusFilter, hasSearch);

  return (
    <section className="rounded-2xl border border-border bg-surface overflow-hidden">
      {/* Header Antrean + Pencarian + Refresh */}
      <div className="border-b border-border p-4 sm:px-6 sm:pt-5 sm:pb-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base sm:text-lg font-bold text-text font-heading tracking-tight">
              Antrean Pengingat
            </h2>
            <p className="text-xs text-text-2">
              Pantau jadwal yang menunggu, riwayat terkirim, atau hapus jadwal lama.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {totalCount > 0 && typeof onSearchChange === "function" && (
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari judul atau catatan..."
                  aria-label="Cari pengingat berdasarkan judul atau catatan"
                  className="h-10 sm:h-9 w-44 sm:w-52 rounded-lg border border-border bg-bg pl-8 pr-7 text-xs text-text placeholder:text-text-3 outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary"
                />
                {hasSearch && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    aria-label="Hapus kata kunci pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-text-3 hover:text-text cursor-pointer"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading || isRefreshing}
              title="Muat ulang daftar pengingat"
              aria-label="Muat ulang daftar pengingat"
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-text-2 hover:text-text hover:bg-surface-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              <RefreshCw
                size={14}
                className={cn((isLoading || isRefreshing) && "animate-spin")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Tab Status Terintegrasi dengan Garis Bawah Aktif */}
        <div
          role="tablist"
          aria-label="Filter status pengingat"
          className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {REMINDER_STATUS_FILTERS.map((tab) => {
            const isActive = statusFilter === tab.value;
            const count = statusCounts[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeStatusFilter(tab.value)}
                className={cn(
                  "relative inline-flex min-h-[44px] sm:min-h-[40px] shrink-0 items-center gap-2 px-3 pb-2.5 pt-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring",
                  isActive
                    ? "text-primary-text"
                    : "text-text-2 hover:text-text"
                )}
              >
                <span>{tab.label}</span>
                {!isLoading && !fetchError && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none",
                      isActive
                        ? "bg-primary-soft text-primary-text"
                        : "bg-surface-2 text-text-3"
                    )}
                  >
                    {count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1.5 bottom-0 h-0.5 rounded-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        {actionError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-st-drop-soft px-3 py-2.5 text-xs font-medium text-st-drop-soft-text"
          >
            <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        )}
      </div>

      {/* Konten Daftar */}
      {isLoading ? (
        <ReminderListSkeleton />
      ) : fetchError ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-st-drop-soft text-st-drop-soft-text">
            <AlertCircle size={19} aria-hidden="true" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-text-2 max-w-md leading-relaxed">
            {fetchError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="none"
            onClick={onRetry}
            className="min-h-[44px] sm:min-h-[38px] rounded-lg px-4 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Coba Lagi</span>
          </Button>
        </div>
      ) : reminders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-text-3">
            <BellOff size={18} strokeWidth={1.7} aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-text">
            {emptyCopy.title}
          </p>
          <p className="text-xs text-text-2 max-w-sm leading-relaxed">
            {emptyCopy.body}
          </p>
          {hasSearch && typeof onSearchChange === "function" && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="mt-1 inline-flex min-h-[40px] items-center rounded-lg border border-border bg-bg px-3.5 text-xs font-semibold text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              Reset Pencarian
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-border/70">
          {reminders.map((item) => {
            const statusMeta = getStatusBadgeMeta(item.status);
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            const detailHref = `/detail/?type=${encodeURIComponent(item.mediaType)}&id=${encodeURIComponent(item.malId)}`;
            const mediaKey = `${item.mediaType}:${item.malId}`;
            const posterUrl = mediaImageMap?.get(mediaKey) || null;
            const countdownText = formatReminderCountdown(
              item.remindAt,
              item.status,
              nowMs
            );

            return (
              <article
                key={item.id}
                className="flex items-start gap-3.5 p-4 sm:px-6 sm:py-4.5 transition-colors hover:bg-surface-2/35"
              >
                {/* Thumbnail Poster (dari koleksi Tracker jika tersedia) */}
                <Link
                  href={detailHref}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="shrink-0 overflow-hidden rounded-md bg-surface-2"
                >
                  {posterUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={posterUrl}
                      alt=""
                      width={44}
                      height={62}
                      loading="lazy"
                      className="h-[62px] w-11 object-cover"
                    />
                  ) : (
                    <span className="flex h-[62px] w-11 items-center justify-center text-text-3">
                      {item.mediaType === "manga" ? (
                        <BookOpen size={16} />
                      ) : (
                        <Film size={16} />
                      )}
                    </span>
                  )}
                </Link>

                {/* Detail Utama Jadwal */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-text-3">
                      {item.mediaType}
                    </span>
                    <span aria-hidden="true" className="text-text-3">
                      ·
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        statusMeta.className
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotColor(item.status)
                        )}
                      />
                      <span>{statusMeta.label}</span>
                    </span>
                    {item.status === "pending" && countdownText && (
                      <span className="text-[11px] font-semibold text-primary-text tabular-nums">
                        {countdownText}
                      </span>
                    )}
                  </div>

                  <div>
                    <Link
                      href={detailHref}
                      className="group inline-flex items-center gap-1.5 text-sm sm:text-[15px] font-bold text-text hover:text-primary-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded-xs"
                    >
                      <span className="break-words leading-snug">{item.title}</span>
                      <ExternalLink
                        size={12}
                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-text-3"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-2 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-medium text-text-2">
                      <CalendarClock
                        size={13}
                        className="shrink-0 text-text-3"
                        aria-hidden="true"
                      />
                      <span>{formatReminderDateTime(item.remindAt)}</span>
                    </span>
                    {item.status !== "pending" && countdownText && (
                      <span className="text-[11px] text-text-3">
                        {countdownText}
                      </span>
                    )}
                  </div>

                  {item.message && (
                    <p className="mt-1 border-l-2 border-border pl-2.5 text-xs text-text-2 whitespace-pre-wrap break-words leading-relaxed">
                      {item.message}
                    </p>
                  )}
                </div>

                {/* Aksi Hapus dengan Konfirmasi Inline */}
                <div className="shrink-0 self-start">
                  {isConfirming ? (
                    <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg p-1">
                      <span className="px-1.5 text-[11px] font-medium text-text-2">
                        Hapus?
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => onConfirmDelete(item.id)}
                        className="inline-flex min-h-[36px] sm:min-h-[30px] items-center gap-1 rounded-md bg-destructive px-2.5 text-[11px] font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                      >
                        {isDeleting && (
                          <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                        )}
                        <span>Ya</span>
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onCancelDelete}
                        className="min-h-[36px] sm:min-h-[30px] rounded-md px-2 text-[11px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestDelete(item.id)}
                      aria-label={`Hapus pengingat ${item.title}`}
                      title="Hapus pengingat"
                      className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-text-3 hover:border-border hover:bg-surface-2 hover:text-st-drop-soft-text transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span className="hidden sm:inline">Hapus</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
