"use client";

import Link from "next/link";
import {
  AlertCircle,
  BellOff,
  CalendarClock,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  REMINDER_STATUS_FILTERS,
  formatReminderCountdown,
  formatReminderDateTime,
  getStatusBadgeMeta,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

function ReminderListSkeleton() {
  return (
    <div className="divide-y divide-border/70" aria-busy="true" aria-label="Memuat daftar pengingat">
      {[0, 1, 2].map((i) => (
        <div key={i} className="p-3.5 sm:p-4 space-y-2.5 animate-pulse">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-12 rounded bg-surface-2" />
              <div className="h-4 w-16 rounded bg-surface-2" />
            </div>
            <div className="h-6 w-14 rounded bg-surface-2" />
          </div>
          <div className="h-4 w-2/3 rounded bg-surface-2" />
          <div className="h-3.5 w-1/2 rounded bg-surface-2" />
        </div>
      ))}
    </div>
  );
}

/**
 * Daftar pengingat terjadwal beserta filter status dan aksi hapus (MJ-132).
 */
export default function ReminderListCard({
  reminders,
  statusFilter,
  onChangeStatusFilter,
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
  return (
    <section className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden">
      {/* Header + Filter Status */}
      <div className="border-b border-border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-text font-heading">
              Daftar Pengingat
            </h2>
            {!isLoading && !fetchError && (
              <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-text-2 tabular-nums">
                {reminders.length}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading || isRefreshing}
            title="Muat ulang daftar pengingat"
            aria-label="Muat ulang daftar pengingat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-2 hover:text-text hover:bg-surface-2-hover transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw
              size={13}
              className={cn((isLoading || isRefreshing) && "animate-spin")}
            />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Filter status pengingat"
          className="flex flex-wrap gap-1.5"
        >
          {REMINDER_STATUS_FILTERS.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeStatusFilter(tab.value)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-surface-2 text-text-2 hover:text-text hover:bg-surface-2-hover"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {actionError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}
      </div>

      {/* Konten Daftar */}
      {isLoading ? (
        <ReminderListSkeleton />
      ) : fetchError ? (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
            <AlertCircle size={18} />
          </div>
          <p className="text-xs sm:text-sm font-medium text-text-2 max-w-md">
            {fetchError}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="gap-1.5 text-xs"
          >
            <RotateCcw size={13} />
            <span>Coba Lagi</span>
          </Button>
        </div>
      ) : reminders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 px-4 py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-2 text-text-3">
            <BellOff size={18} strokeWidth={1.7} />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-text-2">
            {statusFilter === "pending"
              ? "Belum ada pengingat yang menunggu"
              : "Belum ada pengingat pada filter ini"}
          </p>
          <p className="text-[11px] sm:text-xs text-text-3 max-w-sm">
            Tambahkan pengingat di formulir samping agar jadwal tontonan atau
            bacaanmu tercatat rapi.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/70">
          {reminders.map((item) => {
            const statusMeta = getStatusBadgeMeta(item.status);
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            const detailHref = `/detail/?type=${encodeURIComponent(item.mediaType)}&id=${encodeURIComponent(item.malId)}`;

            return (
              <article
                key={item.id}
                className="p-3.5 sm:p-4 transition-colors hover:bg-surface-2/35 space-y-2"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-text-2">
                        {item.mediaType}
                      </span>
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-[10px] font-bold",
                          statusMeta.className
                        )}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <Link
                      href={detailHref}
                      className="group inline-flex items-center gap-1 text-sm sm:text-base font-bold text-text hover:text-primary-text transition-colors"
                    >
                      <span className="break-words">{item.title}</span>
                      <ExternalLink
                        size={12}
                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-text-3"
                      />
                    </Link>
                  </div>

                  {/* Aksi Hapus dengan Konfirmasi Inline */}
                  <div className="shrink-0">
                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-0.5">
                        <span className="text-[10px] sm:text-[11px] font-medium text-text-2 px-0.5">
                          Hapus?
                        </span>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => onConfirmDelete(item.id)}
                          className="inline-flex items-center gap-1 rounded bg-destructive px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                        >
                          {isDeleting && (
                            <Loader2 size={10} className="animate-spin" />
                          )}
                          <span>Ya</span>
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={onCancelDelete}
                          className="rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-text-2 hover:text-text hover:bg-surface transition-colors cursor-pointer disabled:opacity-50"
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
                        className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-text-3 hover:border-border hover:bg-surface-2 hover:text-destructive transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span className="hidden sm:inline">Hapus</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Info Jadwal & Countdown */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-text-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-text">
                    <CalendarClock size={13} className="text-primary-text dark:text-primary shrink-0" />
                    <span>{formatReminderDateTime(item.remindAt)}</span>
                  </span>
                  <span className="text-text-3">
                    {formatReminderCountdown(item.remindAt, item.status, nowMs)}
                  </span>
                </div>

                {item.message && (
                  <p className="rounded-lg border border-border/70 bg-bg/70 px-2.5 py-1.5 text-xs text-text-2 whitespace-pre-wrap break-words">
                    {item.message}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
