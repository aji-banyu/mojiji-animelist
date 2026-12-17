"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Compass,
  Plus,
} from "lucide-react";
import SegmentedSwitch from "@/components/ui/SegmentedSwitch";
import { Button } from "@/components/ui/button";
import {
  TrackerPosterImage,
  getStatusBadgeConfig,
  getStatusLabel,
} from "@/components/tracker/TrackerCards";
import useDismissibleLayer from "@/hooks/useDismissibleLayer";
import {
  MAX_REMINDER_MESSAGE_LENGTH,
  REMINDER_FORM_MEDIA_FILTERS,
  toLocalDateAndTimeInputs,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

const FIELD_LABEL_CLASS =
  "block text-sm sm:text-base font-bold text-text font-heading";

const PICKER_INPUT_CLASS =
  "h-10 w-full rounded-[4px] border border-border bg-bg px-3 text-xs sm:text-sm text-text outline-none transition-colors hover:border-primary focus:border-primary disabled:opacity-50 [color-scheme:light] dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-80 hover:[&::-webkit-calendar-picker-indicator]:opacity-100";

/**
 * Dropdown pemilih judul kustom yang selalu membuka ke bawah (top-full)
 * dengan outline hover/fokus biru primary dan sorot opsi terpilih biru primary.
 */
function TitleSelectDropdown({ options, selectedItem, selectedKey, disabled, onSelectKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const closeDropdown = useCallback(() => setIsOpen(false), []);

  useDismissibleLayer(dropdownRef, isOpen, closeDropdown);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        id="reminder-title-select"
        type="button"
        disabled={disabled || options.length === 0}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-[4px] border border-border bg-bg px-3 text-left text-xs sm:text-sm text-text outline-none transition-colors hover:border-primary focus:border-primary disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
      >
        {selectedItem ? (
          <span className="truncate font-medium">{selectedItem.title}</span>
        ) : (
          <span className="truncate text-text-3">Pilih judul dari koleksi...</span>
        )}
        <ChevronDown
          size={15}
          className={cn(
            "shrink-0 text-text-2 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && options.length > 0 && (
        <div
          role="listbox"
          aria-labelledby="reminder-title-select"
          className="absolute left-0 right-0 top-full mt-1 z-30 max-h-56 overflow-y-auto rounded-[4px] border border-border bg-surface py-1 shadow-lg"
        >
          {options.map((opt) => {
            const isSelected = opt.key === selectedKey;
            return (
              <button
                key={opt.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectKey(opt.key);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer",
                  isSelected
                    ? "bg-accent/15 text-accent-text dark:text-accent font-semibold"
                    : "text-text hover:bg-surface-2"
                )}
              >
                <span className="truncate">{opt.title}</span>
                {isSelected && <Check size={14} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Form kartu pembuatan pengingat jadwal tonton/baca (MJ-132).
 */
export default function ReminderFormCard({
  hasAnyTrackerItems,
  options,
  mediaFilter,
  onChangeMediaFilter,
  selectedKey,
  onSelectKey,
  selectedItem,
  selectedPendingCount = 0,
  isTrackerLoading,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  messageValue,
  onMessageChange,
  validationError,
  submitError,
  isSubmitting,
  canSubmit,
  isPermissionDenied = false,
  onSubmit,
}) {
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    setMinDate(toLocalDateAndTimeInputs(new Date()).date);
  }, []);

  const msgLen = messageValue.length;
  const isNearMsgLimit = msgLen >= 125 && msgLen < MAX_REMINDER_MESSAGE_LENGTH;
  const isAtMsgLimit = msgLen >= MAX_REMINDER_MESSAGE_LENGTH;

  const statusConfig = selectedItem?.status
    ? getStatusBadgeConfig(selectedItem.status)
    : null;
  const resolvedStatusLabel = selectedItem?.statusLabel
    ? selectedItem.statusLabel
    : selectedItem?.status
      ? getStatusLabel(selectedItem.status, selectedItem.mediaType)
      : "";

  return (
    <section className="h-full flex flex-col rounded-[4px] border border-border bg-surface p-5 sm:p-6 shadow-sm space-y-5">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[4px] border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive shrink-0"
        >
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {isTrackerLoading && !hasAnyTrackerItems ? (
        <div className="flex-1 space-y-4 animate-pulse py-2">
          <div className="h-4 w-24 rounded-[3px] bg-surface-2" />
          <div className="h-10 w-full rounded-[4px] bg-surface-2" />
          <div className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-4 sm:gap-5">
            <div className="mx-auto sm:mx-0 w-44 sm:w-full h-72 rounded-lg sm:rounded-xl bg-surface-2" />
            <div className="space-y-3.5">
              <div className="h-14 rounded-[4px] bg-surface-2" />
              <div className="h-14 rounded-[4px] bg-surface-2" />
              <div className="h-32 rounded-[4px] bg-surface-2" />
            </div>
          </div>
          <div className="h-10 w-full rounded-[4px] bg-surface-2" />
        </div>
      ) : !hasAnyTrackerItems ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-border bg-surface-2/50 p-6 text-center space-y-3">
          <p className="text-xs sm:text-sm font-medium text-text-2 leading-relaxed">
            Koleksi tracker Anda masih kosong. Tambahkan anime atau manga ke
            tracker terlebih dahulu untuk membuat pengingat.
          </p>
          <Link
            href="/explore/"
            className="inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-colors"
          >
            <Compass size={14} />
            <span>Jelajahi Katalog</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex-1 flex flex-col justify-between gap-5">
          {/* 1. Filter & Pilih Judul dari Tracker */}
          <div className="space-y-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <label htmlFor="reminder-title-select" className={FIELD_LABEL_CLASS}>
                Judul
              </label>

              <SegmentedSwitch
                options={REMINDER_FORM_MEDIA_FILTERS}
                value={mediaFilter}
                onChange={onChangeMediaFilter}
                variant="primary"
                size="xxs"
                rounded="md"
                disabled={isSubmitting}
                className="w-36 sm:w-40"
                ariaLabel="Filter tipe judul"
              />
            </div>

            {options.length === 0 ? (
              <div className="rounded-[4px] border border-dashed border-border bg-surface-2/50 px-3 py-2.5 text-xs text-text-2">
                Belum ada judul {mediaFilter === "manga" ? "manga" : "anime"} di
                koleksi tracker Anda.
              </div>
            ) : (
              <TitleSelectDropdown
                options={options}
                selectedItem={selectedItem}
                selectedKey={selectedKey}
                disabled={isSubmitting}
                onSelectKey={onSelectKey}
              />
            )}

            {/* Slot tinggi tetap agar pesan jumlah pengingat menunggu tidak menggeser/mengubah bentuk box */}
            <div className="min-h-[20px] flex items-center pt-0.5">
              {selectedItem && selectedPendingCount > 0 && (
                <p className="text-xs sm:text-sm font-medium text-accent-text dark:text-accent leading-5 truncate">
                  *Sudah ada {selectedPendingCount} pengingat menunggu untuk judul ini.
                </p>
              )}
            </div>
          </div>

          {/* 2. Poster Potret (Kiri) + Tanggal, Jam & Catatan Selaras (Kanan) */}
          <div className="flex-1 flex flex-col gap-2">
            <div
              className={cn(
                "flex-1 grid grid-cols-1 gap-4 sm:gap-5 items-stretch",
                selectedItem && "sm:grid-cols-[180px_minmax(0,1fr)]"
              )}
            >
              {selectedItem && (
                <div className="flex flex-col">
                  <div className="mx-auto sm:mx-0 w-44 sm:w-full sm:flex-1 overflow-hidden rounded-lg sm:rounded-xl border border-border bg-surface shadow-xs flex flex-col">
                    <div className="relative aspect-[3/4] sm:aspect-auto sm:flex-1 sm:min-h-[245px] w-full overflow-hidden bg-surface-2">
                      <div className="h-full w-full sm:absolute sm:inset-0">
                        <TrackerPosterImage
                          poster={selectedItem.imageUrl}
                          title={selectedItem.title}
                          mediaType={selectedItem.mediaType}
                          iconSize={24}
                        />
                      </div>

                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-background/45 via-background/15 to-transparent"
                      />

                      <div className="pointer-events-none absolute top-2 inset-x-2 z-10 flex items-center justify-between gap-1.5">
                        <span className="inline-flex h-[20px] sm:h-[22px] items-center rounded-[4px] border border-border/80 bg-surface/95 dark:bg-bg/95 px-1.5 sm:px-2 text-[9px] sm:text-[10px] leading-none font-bold uppercase tracking-wider text-text shadow-md backdrop-blur-sm shrink-0">
                          {selectedItem.mediaType === "manga" ? "MANGA" : "ANIME"}
                        </span>

                        {resolvedStatusLabel && (
                          <span
                            className={cn(
                              "inline-flex h-[20px] sm:h-[22px] max-w-[68%] items-center rounded-[4px] border px-1.5 sm:px-2 text-[9px] sm:text-[10px] leading-none font-semibold shadow-md shrink-0",
                              statusConfig
                                ? statusConfig.color
                                : "border-border/80 bg-surface/95 text-text"
                            )}
                          >
                            <span className="truncate">{resolvedStatusLabel}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-border bg-surface px-3 py-2.5">
                      <p
                        className="text-xs sm:text-sm font-bold text-text leading-snug line-clamp-2"
                        title={selectedItem.title}
                      >
                        {selectedItem.title}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="reminder-date" className={FIELD_LABEL_CLASS}>
                    Tanggal
                  </label>
                  <input
                    id="reminder-date"
                    type="date"
                    min={minDate || undefined}
                    value={dateValue}
                    disabled={isSubmitting}
                    onChange={(e) => onDateChange(e.target.value)}
                    className={PICKER_INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reminder-time" className={FIELD_LABEL_CLASS}>
                    Jam
                  </label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={timeValue}
                    disabled={isSubmitting}
                    onChange={(e) => onTimeChange(e.target.value)}
                    className={PICKER_INPUT_CLASS}
                  />
                </div>

                <div className="flex-1 flex flex-col space-y-1.5">
                  <label htmlFor="reminder-message" className={FIELD_LABEL_CLASS}>
                    Catatan
                  </label>

                  <div className="flex-1 flex flex-col justify-between rounded-[4px] border border-border bg-bg transition-colors hover:border-primary focus-within:border-primary">
                    <textarea
                      id="reminder-message"
                      rows={4}
                      maxLength={MAX_REMINDER_MESSAGE_LENGTH}
                      value={messageValue}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        onMessageChange(e.target.value.slice(0, MAX_REMINDER_MESSAGE_LENGTH))
                      }
                      placeholder="Contoh: Lanjut episode 12 atau baca chapter baru..."
                      className="block w-full flex-1 min-h-[100px] resize-none bg-transparent px-3 pt-2.5 pb-1 text-xs sm:text-sm text-text placeholder:text-text-3 outline-none disabled:opacity-50"
                    />
                    <div className="flex justify-end px-2.5 pb-1.5 select-none">
                      <span
                        className={cn(
                          "text-[10px] sm:text-[11px] font-mono tabular-nums",
                          isAtMsgLimit
                            ? "text-destructive font-semibold"
                            : isNearMsgLimit
                              ? "text-amber-600 dark:text-amber-400 font-medium"
                              : "text-text-3"
                        )}
                      >
                        {msgLen}/{MAX_REMINDER_MESSAGE_LENGTH}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {validationError && (
              <p className="text-[11px] font-medium text-destructive">
                {validationError}
              </p>
            )}
          </div>

          {/* 3. Submit (lebar penuh box) */}
          <div className="space-y-2 shrink-0">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSubmitting}
              disabled={!canSubmit || isPermissionDenied}
              className="w-full rounded-[4px]"
            >
              <Plus size={15} />
              <span>Simpan Pengingat</span>
            </Button>

            {isPermissionDenied && (
              <p className="text-[11px] font-medium text-destructive">
                Aktifkan izin notifikasi pada setelan situs browser Anda terlebih
                dahulu untuk menyimpan pengingat baru.
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
