"use client";

import Link from "next/link";
import {
  Bell,
  Calendar,
  Clock,
  Film,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Compass,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MAX_REMINDER_MESSAGE_LENGTH,
  toLocalDateAndTimeInputs,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

/**
 * Form kartu pembuatan pengingat jadwal tonton/baca (MJ-132).
 */
export default function ReminderFormCard({
  options,
  selectedKey,
  onSelectKey,
  selectedItem,
  isTrackerLoading,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  messageValue,
  onMessageChange,
  validationError,
  submitError,
  submitSuccess,
  isSubmitting,
  canSubmit,
  isPermissionDenied = false,
  onSubmit,
}) {
  const applyPresetMinutes = (minutesAhead) => {
    const target = new Date(Date.now() + minutesAhead * 60 * 1000);
    const { date, time } = toLocalDateAndTimeInputs(target);
    onDateChange(date);
    onTimeChange(time);
  };

  const applyTomorrowEvening = () => {
    const target = new Date();
    target.setDate(target.getDate() + 1);
    target.setHours(19, 0, 0, 0);
    const { date, time } = toLocalDateAndTimeInputs(target);
    onDateChange(date);
    onTimeChange(time);
  };

  const { date: minDate } = toLocalDateAndTimeInputs(new Date());
  const msgLen = messageValue.length;
  const isNearMsgLimit = msgLen >= 220 && msgLen < MAX_REMINDER_MESSAGE_LENGTH;
  const isAtMsgLimit = msgLen >= MAX_REMINDER_MESSAGE_LENGTH;

  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary-text dark:text-primary border border-primary/25">
          <Bell size={16} />
        </span>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text font-heading">
            Buat Pengingat Baru
          </h2>
          <p className="text-[11px] sm:text-xs text-text-2">
            Pilih judul dari koleksi tracker dan tentukan waktunya.
          </p>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {isTrackerLoading && options.length === 0 ? (
        <div className="space-y-3 animate-pulse py-2">
          <div className="h-4 w-28 rounded bg-surface-2" />
          <div className="h-10 w-full rounded-lg bg-surface-2" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-10 rounded-lg bg-surface-2" />
            <div className="h-10 rounded-lg bg-surface-2" />
          </div>
          <div className="h-20 w-full rounded-lg bg-surface-2" />
        </div>
      ) : options.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface-2/50 p-4 text-center space-y-3">
          <p className="text-xs sm:text-sm font-medium text-text-2 leading-relaxed">
            Koleksi tracker Anda masih kosong. Tambahkan anime atau manga ke
            tracker terlebih dahulu untuk membuat pengingat.
          </p>
          <Link
            href="/explore/"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-xs transition-colors"
          >
            <Compass size={14} />
            <span>Jelajahi Katalog</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {/* 1. Pilih Judul dari Tracker */}
          <div className="space-y-1.5">
            <label
              htmlFor="reminder-title-select"
              className="block text-xs font-semibold text-text"
            >
              Judul Anime / Manga
            </label>
            <select
              id="reminder-title-select"
              value={selectedKey}
              onChange={(e) => onSelectKey(e.target.value)}
              disabled={isSubmitting}
              className="h-10 sm:h-11 w-full rounded-lg border border-border bg-bg px-3 text-xs sm:text-sm text-text outline-none transition-colors hover:border-border-hover focus:border-primary disabled:opacity-50 cursor-pointer"
            >
              {options.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  [{opt.mediaType === "manga" ? "Manga" : "Anime"}] {opt.title}
                </option>
              ))}
            </select>

            {selectedItem && (
              <div className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-surface-2/60 px-2.5 py-2">
                {selectedItem.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedItem.imageUrl}
                    alt={selectedItem.title}
                    className="h-10 w-8 shrink-0 rounded object-cover border border-border"
                  />
                ) : (
                  <span className="flex h-10 w-8 shrink-0 items-center justify-center rounded bg-surface border border-border text-text-3">
                    {selectedItem.mediaType === "manga" ? (
                      <BookOpen size={14} />
                    ) : (
                      <Film size={14} />
                    )}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-text">
                    {selectedItem.title}
                  </p>
                  <p className="text-[11px] text-text-2 capitalize">
                    {selectedItem.mediaType}
                    {selectedItem.statusLabel ? ` • ${selectedItem.statusLabel}` : ""}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 2. Tanggal & Jam Pengingat */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="reminder-date"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text"
                >
                  <Calendar size={12} className="text-text-2" />
                  <span>Tanggal</span>
                </label>
                <input
                  id="reminder-date"
                  type="date"
                  min={minDate}
                  value={dateValue}
                  disabled={isSubmitting}
                  onChange={(e) => onDateChange(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-bg px-3 text-xs sm:text-sm text-text outline-none transition-colors hover:border-border-hover focus:border-primary disabled:opacity-50"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reminder-time"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text"
                >
                  <Clock size={12} className="text-text-2" />
                  <span>Jam</span>
                </label>
                <input
                  id="reminder-time"
                  type="time"
                  value={timeValue}
                  disabled={isSubmitting}
                  onChange={(e) => onTimeChange(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-bg px-3 text-xs sm:text-sm text-text outline-none transition-colors hover:border-border-hover focus:border-primary disabled:opacity-50"
                />
              </div>
            </div>

            {/* Pintasan Waktu Cepat */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-text-3 mr-0.5">Cepat:</span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => applyPresetMinutes(5)}
                className="rounded-md border border-border bg-surface-2 hover:bg-surface-2-hover px-2 py-1 text-[11px] font-medium text-text-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50"
              >
                +5 menit
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => applyPresetMinutes(60)}
                className="rounded-md border border-border bg-surface-2 hover:bg-surface-2-hover px-2 py-1 text-[11px] font-medium text-text-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50"
              >
                +1 jam
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={applyTomorrowEvening}
                className="rounded-md border border-border bg-surface-2 hover:bg-surface-2-hover px-2 py-1 text-[11px] font-medium text-text-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50"
              >
                Besok 19:00
              </button>
            </div>

            {validationError && (
              <p className="text-[11px] font-medium text-destructive">
                {validationError}
              </p>
            )}
          </div>

          {/* 3. Catatan Opsional */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reminder-message"
                className="block text-xs font-semibold text-text"
              >
                Catatan <span className="font-normal text-text-3">(opsional)</span>
              </label>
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
            <textarea
              id="reminder-message"
              rows={2}
              maxLength={MAX_REMINDER_MESSAGE_LENGTH}
              value={messageValue}
              disabled={isSubmitting}
              onChange={(e) =>
                onMessageChange(e.target.value.slice(0, MAX_REMINDER_MESSAGE_LENGTH))
              }
              placeholder="Contoh: Lanjut episode 12 atau baca chapter baru..."
              className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs sm:text-sm text-text placeholder:text-text-3 outline-none transition-colors hover:border-border-hover focus:border-primary disabled:opacity-50"
            />
          </div>

          {/* 4. Submit */}
          <div className="space-y-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isSubmitting}
              disabled={!canSubmit || isPermissionDenied}
              className="w-full rounded-lg"
            >
              <Plus size={15} />
              <span>Simpan Pengingat</span>
            </Button>

            {isPermissionDenied && (
              <p className="text-[11px] font-medium text-destructive text-center">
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
