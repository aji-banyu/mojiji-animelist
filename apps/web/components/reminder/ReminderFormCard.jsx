"use client";

import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Film,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MAX_REMINDER_MESSAGE_LENGTH,
  toLocalDateAndTimeInputs,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

/**
 * Panel komposer jadwal pengingat baru untuk koleksi Tracker (MJ-132).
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

  const applyTonight = () => {
    const now = new Date();
    const target = new Date(now);
    target.setHours(20, 0, 0, 0);
    if (target.getTime() <= now.getTime() + 2 * 60 * 1000) {
      target.setDate(target.getDate() + 1);
    }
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
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-text font-heading tracking-tight">
          Jadwalkan Pengingat
        </h2>
        <p className="text-xs text-text-2 leading-relaxed">
          Pilih judul dari koleksi tracker dan tentukan waktu kirim notifikasi.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-st-drop-soft px-3 py-2.5 text-xs font-medium text-st-drop-soft-text"
        >
          <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {isTrackerLoading && options.length === 0 ? (
        <div className="space-y-3.5 animate-pulse py-1" aria-busy="true" aria-label="Memuat daftar koleksi tracker">
          <div className="h-4 w-32 rounded bg-surface-2" />
          <div className="h-11 w-full rounded-lg bg-surface-2" />
          <div className="h-16 w-full rounded-xl bg-surface-2" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-lg bg-surface-2" />
            <div className="h-11 rounded-lg bg-surface-2" />
          </div>
          <div className="h-20 w-full rounded-lg bg-surface-2" />
          <div className="h-11 w-full rounded-lg bg-surface-2" />
        </div>
      ) : options.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-bg/60 p-5 text-center space-y-3">
          <p className="text-xs sm:text-sm font-medium text-text-2 leading-relaxed">
            Koleksi tracker kamu masih kosong. Tambahkan anime atau manga ke tracker terlebih dahulu sebelum menjadwalkan pengingat.
          </p>
          <Link
            href="/explore/"
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <Compass size={14} aria-hidden="true" />
            <span>Jelajahi Katalog</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {/* 1. Pilih Judul dari Tracker */}
          <div className="space-y-2">
            <label
              htmlFor="reminder-title-select"
              className="block text-xs font-semibold text-text-2"
            >
              Judul dari Tracker
            </label>
            <select
              id="reminder-title-select"
              value={selectedKey}
              onChange={(e) => onSelectKey(e.target.value)}
              disabled={isSubmitting}
              className="h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm text-text outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary disabled:opacity-50 cursor-pointer"
            >
              {options.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  [{opt.mediaType === "manga" ? "Manga" : "Anime"}] {opt.title}
                </option>
              ))}
            </select>

            {selectedItem && (
              <div className="flex items-center gap-3 rounded-xl bg-bg/75 px-3 py-2.5">
                {selectedItem.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedItem.imageUrl}
                    alt={selectedItem.title}
                    width={36}
                    height={50}
                    className="h-[50px] w-9 shrink-0 rounded-md object-cover bg-surface-2"
                  />
                ) : (
                  <span className="flex h-[50px] w-9 shrink-0 items-center justify-center rounded-md bg-surface-2 text-text-3">
                    {selectedItem.mediaType === "manga" ? (
                      <BookOpen size={15} aria-hidden="true" />
                    ) : (
                      <Film size={15} aria-hidden="true" />
                    )}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-semibold text-text">
                    {selectedItem.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-2 capitalize">
                    {selectedItem.mediaType}
                    {selectedItem.statusLabel ? ` · ${selectedItem.statusLabel}` : ""}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 2. Tanggal & Jam Pengingat */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="reminder-date"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text-2"
                >
                  <Calendar size={12} aria-hidden="true" />
                  <span>Tanggal</span>
                </label>
                <input
                  id="reminder-date"
                  type="date"
                  min={minDate}
                  value={dateValue}
                  disabled={isSubmitting}
                  onChange={(e) => onDateChange(e.target.value)}
                  className="h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm text-text outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary disabled:opacity-50"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reminder-time"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text-2"
                >
                  <Clock size={12} aria-hidden="true" />
                  <span>Jam</span>
                </label>
                <input
                  id="reminder-time"
                  type="time"
                  value={timeValue}
                  disabled={isSubmitting}
                  onChange={(e) => onTimeChange(e.target.value)}
                  className="h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm text-text outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary disabled:opacity-50"
                />
              </div>
            </div>

            {/* Pintasan Waktu Cepat */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-medium text-text-3 mr-0.5">
                Pintasan:
              </span>
              {[
                { label: "+15 mnt", onClick: () => applyPresetMinutes(15) },
                { label: "+1 jam", onClick: () => applyPresetMinutes(60) },
                { label: "Malam ini 20:00", onClick: applyTonight },
                { label: "Besok 19:00", onClick: applyTomorrowEvening },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isSubmitting}
                  onClick={preset.onClick}
                  className="min-h-[36px] sm:min-h-[30px] rounded-md border border-border bg-bg px-2.5 py-1 text-[11px] font-medium text-text-2 hover:border-border-hover hover:bg-surface-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {validationError && (
              <p role="alert" className="text-xs font-medium text-st-drop-soft-text">
                {validationError}
              </p>
            )}
          </div>

          {/* 3. Catatan Opsional */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reminder-message"
                className="block text-xs font-semibold text-text-2"
              >
                Catatan <span className="font-normal text-text-3">(opsional)</span>
              </label>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  isAtMsgLimit
                    ? "text-st-drop-soft-text font-semibold"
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
              placeholder="Lanjut episode berikutnya atau baca chapter baru"
              className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-text placeholder:text-text-3 outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary disabled:opacity-50"
            />
          </div>

          {/* 4. Tombol Simpan */}
          <div className="space-y-2 pt-1">
            <Button
              type="submit"
              variant="primary"
              size="none"
              loading={isSubmitting}
              disabled={!canSubmit}
              className="min-h-[44px] w-full rounded-lg px-4 text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {!isSubmitting && <Plus size={16} aria-hidden="true" />}
              <span>{isSubmitting ? "Menyimpan..." : "Simpan Pengingat"}</span>
            </Button>

            {isPermissionDenied && (
              <p className="text-xs text-st-drop-soft-text leading-relaxed">
                Aktifkan izin notifikasi pada setelan situs peramban agar jadwal baru bisa disimpan.
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
