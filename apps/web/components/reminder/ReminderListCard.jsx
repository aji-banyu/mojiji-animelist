"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  ChevronDown,
  Loader2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import useDismissibleLayer from "@/hooks/useDismissibleLayer";
import {
  REMINDER_MEDIA_FILTERS,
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
        <div key={i} className="px-5 py-4 sm:px-6 sm:py-[18px] space-y-2.5 animate-pulse">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-12 rounded-sm bg-surface-2" />
              <div className="h-4 w-16 rounded-sm bg-surface-2" />
            </div>
            <div className="h-6 w-14 rounded-sm bg-surface-2" />
          </div>
          <div className="h-4 w-2/3 rounded-sm bg-surface-2" />
          <div className="h-3.5 w-1/2 rounded-sm bg-surface-2" />
        </div>
      ))}
    </div>
  );
}

/**
 * Dropdown filter tipe media (Semua/Anime/Manga) pada daftar pengingat yang selalu membuka ke bawah.
 */
function MediaFilterDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const closeDropdown = useCallback(() => setIsOpen(false), []);

  useDismissibleLayer(dropdownRef, isOpen, closeDropdown);

  const activeOption =
    REMINDER_MEDIA_FILTERS.find((opt) => opt.value === value) ||
    REMINDER_MEDIA_FILTERS[0];

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Filter tipe media daftar pengingat"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-md border bg-surface-2 px-2.5 text-[11px] sm:text-xs font-semibold text-text-2 hover:border-accent hover:text-text hover:bg-surface-2-hover transition-colors cursor-pointer",
          isOpen ? "border-accent text-text" : "border-border"
        )}
      >
        <span>{activeOption.label}</span>
        <ChevronDown
          size={13}
          className={cn(
            "shrink-0 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Pilih tipe media"
          className="absolute right-0 top-full mt-1 z-30 min-w-[120px] rounded-md border border-border bg-surface py-1 shadow-lg"
        >
          {REMINDER_MEDIA_FILTERS.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "bg-accent/15 text-accent-text dark:text-accent font-semibold"
                    : "text-text hover:bg-surface-2"
                )}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={12} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Daftar pengingat terjadwal beserta filter status, tipe media, dan aksi hapus (MJ-132).
 */
export default function ReminderListCard({
  reminders,
  statusFilter,
  onChangeStatusFilter,
  mediaFilter,
  onChangeMediaFilter,
  isLoading,
  fetchError,
  actionError,
  confirmDeleteId,
  deletingId,
  nowMs,
  onRetry,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  return (
    <section className="h-full flex flex-col rounded-[4px] border border-border bg-surface shadow-sm">
      {/* Header + Filter Status */}
      <div className="border-b border-border p-5 sm:p-6 space-y-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-text font-heading">
              Daftar Pengingat
            </h2>
            {!isLoading && !fetchError && (
              <span className="rounded-[4px] border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-text-2 tabular-nums">
                {reminders.length}
              </span>
            )}
          </div>

          <MediaFilterDropdown
            value={mediaFilter}
            onChange={onChangeMediaFilter}
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter status pengingat"
          className="flex flex-wrap items-center gap-2.5 sm:gap-3"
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
                  "rounded-md border px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-surface-2 text-text-2 hover:border-primary/70 hover:text-text hover:bg-surface-2-hover"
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
            className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}
      </div>

      {/* Konten Daftar */}
      {isLoading ? (
        <div className="flex-1">
          <ReminderListSkeleton />
        </div>
      ) : fetchError ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-5 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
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
            className="gap-1.5 rounded-md text-xs"
          >
            <RotateCcw size={13} />
            <span>Coba Lagi</span>
          </Button>
        </div>
      ) : reminders.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 px-5 py-12 text-center">
          <p className="text-xs sm:text-sm font-semibold text-text-2">
            {mediaFilter !== "all"
              ? `Belum ada pengingat ${mediaFilter === "manga" ? "manga" : "anime"} pada filter ini`
              : statusFilter === "pending"
                ? "Belum ada pengingat yang menunggu"
                : "Belum ada pengingat pada filter ini"}
          </p>
          <p className="text-[11px] sm:text-xs text-text-3 max-w-sm">
            Tambahkan pengingat di formulir samping agar jadwal tontonan atau
            bacaanmu tercatat rapi.
          </p>
        </div>
      ) : (
        <div className="flex-1 divide-y divide-border/70 lg:max-h-[480px] lg:overflow-y-auto">
          {reminders.map((item) => {
            const statusMeta = getStatusBadgeMeta(item.status);
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;

            return (
              <article
                key={item.id}
                className="px-5 py-4 sm:px-6 sm:py-[18px] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-sm border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-text-2">
                        {item.mediaType}
                      </span>
                      <span
                        className={cn(
                          "rounded-sm border px-1.5 py-0.5 text-[10px] font-bold",
                          statusMeta.className
                        )}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <p className="text-sm sm:text-base font-bold text-text break-words">
                      {item.title}
                    </p>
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
                          className="inline-flex items-center gap-1 rounded-sm bg-destructive px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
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
                          className="rounded-sm px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-text-2 hover:text-text hover:bg-surface transition-colors cursor-pointer disabled:opacity-50"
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
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-transparent text-text-3 hover:border-border hover:bg-surface-2 hover:text-destructive transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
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
                  <p className="rounded-md border border-border/70 bg-bg/70 px-2.5 py-1.5 text-xs text-text-2 whitespace-pre-wrap break-words">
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
