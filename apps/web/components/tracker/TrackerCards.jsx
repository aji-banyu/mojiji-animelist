"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Film,
  BookOpen,
  Trash2,
  ExternalLink,
  Check,
  Clock,
  Pause,
  Ban,
  SlidersHorizontal,
} from "lucide-react";
import { getTrackerStatusTheme } from "@/lib/trackerHelper";

const STATUS_OPTIONS_ANIME = [
  { value: "watching", label: "Watching" },
  { value: "plan", label: "Plan to Watch" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On-Hold" },
  { value: "dropped", label: "Dropped" },
];

const STATUS_OPTIONS_MANGA = [
  { value: "reading", label: "Reading" },
  { value: "plan", label: "Plan to Read" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On-Hold" },
  { value: "dropped", label: "Dropped" },
];

const STATUS_BADGE_META = {
  watching: { label: "Watching", icon: Film },
  reading: { label: "Reading", icon: BookOpen },
  completed: { label: "Completed", icon: Check },
  finished: { label: "Completed", icon: Check },
  plan: { label: "Plan", icon: Clock },
  plan_to_watch: { label: "Plan", icon: Clock },
  plan_to_read: { label: "Plan", icon: Clock },
  planned: { label: "Plan", icon: Clock },
  on_hold: { label: "On-Hold", icon: Pause },
  paused: { label: "On-Hold", icon: Pause },
  dropped: { label: "Dropped", icon: Ban },
};

// Konfigurasi warna status yang selaras dengan pilihan di pop-up modal untuk tema Gelap & Terang
export function getStatusBadgeConfig(status) {
  const norm = String(status || "").toLowerCase();
  const meta = STATUS_BADGE_META[norm] || { label: norm, icon: Film };
  return {
    ...meta,
    color: getTrackerStatusTheme(norm).badgeColor,
  };
}

export function getStatusLabel(status, mediaType) {
  const options = mediaType === "manga" ? STATUS_OPTIONS_MANGA : STATUS_OPTIONS_ANIME;
  const found = options.find((opt) => opt.value === status);
  return found ? found.label : status;
}

export function TrackerPosterImage({ poster, title, mediaType, iconSize = 18 }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [poster]);

  if (poster && !imgError) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={poster}
        alt={title || "Poster"}
        onError={() => setImgError(true)}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-surface-2 text-text-3">
      {mediaType === "manga" ? <BookOpen size={iconSize} /> : <Film size={iconSize} />}
    </div>
  );
}

export function TrackerStatusBadge({
  item,
  mediaType,
  onSelect,
  overPoster = false,
  compact = false,
  gridMobile = false,
}) {
  const statusConfig = getStatusBadgeConfig(item.status);
  const label = getStatusLabel(item.status, mediaType);

  const button = (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`inline-flex max-w-full items-center border font-semibold transition-all active:scale-95 cursor-pointer ${overPoster
        ? "h-full rounded-sm px-1.5 sm:px-2 text-[8px] sm:text-[10px] leading-none sm:leading-[1.35]"
        : gridMobile
          ? "h-[18px] rounded-sm px-1.5 text-[9px] leading-none tracking-tight"
          : compact
            ? "h-5 rounded-sm px-1.5 text-[10px] leading-none"
            : "rounded-full py-0.5 px-2.5 text-[10px] sm:text-[11px] hover:scale-105"
        } ${statusConfig.color}`}
      title="Klik untuk ubah status atau kelola progres"
    >
      <span className="truncate">{label}</span>
    </button>
  );

  if (overPoster) {
    return (
      <span className="inline-flex h-[18px] sm:h-[22px] max-w-full items-center rounded-sm shadow-md">
        {button}
      </span>
    );
  }

  return button;
}

export function TrackerActionButtons({
  item,
  detailHref,
  progress = 0,
  total = 0,
  isActionLoading,
  onIncrement,
  onEdit,
  onDelete,
  variant = "grid",
}) {
  const isGrid = variant === "grid";
  const iconSize = 12;
  const iconClass = isGrid ? "" : "md:h-[13px] md:w-[13px]";
  const baseBtnClass = `pointer-events-auto inline-flex items-center justify-center rounded-md border border-border bg-surface-2 font-semibold transition-all duration-200 cursor-pointer active:scale-95 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring ${isGrid ? "h-7 text-[10px] sm:text-[11px]" : "h-7 md:h-8 text-[10px] md:text-xs"
    }`;
  const isCompleted = String(item.status || "").toLowerCase() === "completed";
  const isAtLimit = isCompleted || (total > 0 && progress >= total);
  const incrementDisabled = isActionLoading || isAtLimit;

  return (
    <div className={`pointer-events-none flex items-center ${isGrid ? "gap-1 sm:gap-1.5" : "gap-1 md:gap-1.5"}`}>
      {onIncrement && (
        <button
          type="button"
          onClick={() => onIncrement(item)}
          disabled={incrementDisabled}
          className={`pointer-events-auto inline-flex items-center justify-center rounded-md border font-bold tabular-nums transition-all duration-200 active:scale-95 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring ${
            isGrid
              ? "h-7 px-1.5 sm:px-2 text-[10px] sm:text-[11px] shrink-0"
              : "h-7 md:h-8 px-2 md:px-2.5 text-[10px] md:text-xs shrink-0"
          } ${
            incrementDisabled
              ? "border-border bg-surface-2 text-text-3 opacity-50 cursor-not-allowed"
              : "border-primary/40 bg-primary text-primary-foreground hover:bg-primary-hover cursor-pointer"
          }`}
          title={
            isAtLimit
              ? "Progres sudah mencapai batas maksimal"
              : "Tambah progres +1"
          }
          aria-label={`Tambah progres +1 untuk ${item.title || "item"}`}
        >
          +1
        </button>
      )}

      <button
        type="button"
        onClick={() => onEdit(item)}
        className={`${baseBtnClass} gap-1 md:gap-1.5 text-text hover:border-primary hover:bg-primary hover:text-primary-foreground group/btn ${isGrid ? "flex-1 min-w-0 px-1 sm:px-2" : "w-7 md:w-auto shrink-0 md:px-2.5"
          }`}
        title="Kelola status & progres"
        aria-label={`Kelola status dan progres ${item.title || "item"}`}
      >
        <SlidersHorizontal
          size={iconSize}
          className={`text-text-2 transition-colors duration-200 group-hover/btn:text-primary-foreground shrink-0 ${iconClass}`}
        />
        <span className={isGrid ? "hidden sm:inline truncate" : "hidden md:inline"}>Kelola</span>
      </button>

      <Link
        href={detailHref}
        scroll={true}
        className={`${baseBtnClass} gap-1 text-text-2 hover:border-border-hover hover:bg-surface hover:text-text ${isGrid ? "w-7 shrink-0" : "w-7 shrink-0 md:w-auto md:px-2.5"
          }`}
        title="Lihat detail katalog"
        aria-label={`Lihat detail ${item.title || "item"}`}
      >
        {!isGrid && <span className="hidden md:inline">Detail</span>}
        <ExternalLink size={iconSize} className={`shrink-0 ${iconClass}`} />
      </Link>

      <button
        type="button"
        onClick={() => onDelete(item)}
        disabled={isActionLoading}
        className={`${baseBtnClass} text-text-2 hover:border-border-hover hover:bg-surface hover:text-text disabled:opacity-40 ${isGrid ? "w-7 shrink-0" : "w-7 md:w-8 shrink-0"
          }`}
        title="Hapus dari tracker"
        aria-label={`Hapus ${item.title || "item"} dari tracker`}
      >
        <Trash2 size={iconSize} className={`shrink-0 ${iconClass}`} />
      </button>
    </div>
  );
}

export function TrackerCardOverlayButton({ title, onSelect, roundedClass = "" }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`absolute inset-0 z-10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-inset ${roundedClass}`.trim()}
      aria-label={`Kelola status dan progres ${title || "item"}`}
      title={
        title ? `${title}: Klik untuk kelola` : "Klik untuk kelola status & progres"
      }
    />
  );
}

export function TrackerGridCard({
  item,
  mediaType,
  detailHref,
  poster,
  progress,
  total,
  percent,
  isActionLoading,
  focusKey,
  isHighlighted = false,
  onIncrement,
  onEdit,
  onDelete,
}) {
  const unit = mediaType === "manga" ? "Ch" : "Ep";

  return (
    <div
      data-tracker-focus={focusKey || undefined}
      className={`group relative flex flex-col overflow-hidden rounded-lg sm:rounded-xl border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-border-hover hover:shadow-md ${
        isHighlighted
          ? "border-primary/80 ring-1 ring-primary/35 shadow-sm"
          : "border-border shadow-sm"
      }`}
    >
      <TrackerCardOverlayButton
        title={item.title}
        onSelect={() => onEdit(item)}
        roundedClass="rounded-lg sm:rounded-xl"
      />

      {/* Bagian Atas: Poster Vertikal */}
      <div className="relative aspect-[3/4] sm:aspect-[4/5] w-full overflow-hidden bg-surface-2">
        <div className="h-full w-full">
          <TrackerPosterImage
            poster={poster}
            title={item.title}
            mediaType={mediaType}
            iconSize={24}
          />
        </div>

        {/* Gradien halus di tepi atas agar badge overlay selalu terbaca jelas */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-11 sm:h-12 bg-gradient-to-b from-background/40 via-background/15 to-transparent"
        />

        {/* Badge Overlay Atas: Kiri Tipe Media, Kanan Status (khusus sm+/desktop; di mobile dipindah ke bawah poster) */}
        <div className="pointer-events-none absolute top-1.5 inset-x-1.5 sm:top-2 sm:inset-x-2 z-20 flex items-center justify-between gap-1 sm:gap-1.5">
          <span className="inline-flex h-[15px] sm:h-[22px] items-center rounded-[3px] sm:rounded-sm border border-border/80 bg-surface/95 dark:bg-bg/95 px-1 sm:px-2 text-[7.5px] sm:text-[10px] leading-none sm:leading-[1.35] font-bold uppercase tracking-wide sm:tracking-wider text-text shadow-sm shrink-0">
            {mediaType}
          </span>

          <div className="pointer-events-auto hidden sm:inline-flex items-center max-w-[68%] shrink-0">
            <TrackerStatusBadge
              item={item}
              mediaType={mediaType}
              onSelect={onEdit}
              overPoster
            />
          </div>
        </div>
      </div>

      {/* Bagian Bawah: Status (Mobile), Judul Ringkas, Progres, & Tombol Aksi */}
      <div className="flex flex-1 flex-col justify-between gap-1 sm:gap-1.5 border-t border-border bg-surface p-1.5 sm:p-2.5 min-w-0">
        <div className="space-y-1 sm:space-y-0 min-w-0">
          {/* Status khusus mobile (< sm): tepat di bawah poster, persis di atas judul */}
          <div className="relative z-20 flex items-center sm:hidden pointer-events-none">
            <div className="pointer-events-auto max-w-full">
              <TrackerStatusBadge
                item={item}
                mediaType={mediaType}
                onSelect={onEdit}
                gridMobile
              />
            </div>
          </div>

          <h3 className="text-[11px] sm:text-[13px] font-bold text-text transition-colors group-hover:text-primary-text leading-snug tracking-tight line-clamp-2 sm:line-clamp-1 min-h-[2.75em] sm:min-h-0">
            {item.title || "Untitled"}
          </h3>
        </div>

        <div className="space-y-1 sm:space-y-1.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-0.5 sm:gap-1 text-[9px] sm:text-[11px] font-semibold text-text-2">
              <span className="truncate tabular-nums font-mono">
                {unit} {progress}
                <span className="hidden sm:inline"> </span>/
                <span className="hidden sm:inline"> </span>
                {total > 0 ? total : "TBA"}
              </span>
              <span className="shrink-0 text-text/80 tabular-nums font-mono">
                {percent}%
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div className="relative z-20 mt-0.5 pt-1.5 sm:pt-2 border-t border-border/60 pointer-events-none">
            <TrackerActionButtons
              item={item}
              detailHref={detailHref}
              progress={progress}
              total={total}
              isActionLoading={isActionLoading}
              onIncrement={onIncrement}
              onEdit={onEdit}
              onDelete={onDelete}
              variant="grid"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrackerListRow({
  item,
  mediaType,
  detailHref,
  poster,
  progress,
  total,
  percent,
  isActionLoading,
  focusKey,
  isHighlighted = false,
  onIncrement,
  onEdit,
  onDelete,
}) {
  const unit = mediaType === "manga" ? "Ch" : "Ep";
  const progressText = `${unit} ${progress}/${total > 0 ? total : "TBA"}`;

  return (
    <div
      data-tracker-focus={focusKey || undefined}
      className={`group relative flex items-stretch md:items-center gap-2.5 sm:gap-3 px-2.5 py-2.5 sm:px-4 sm:py-3 transition-colors hover:bg-surface-2/40 md:grid md:grid-cols-[minmax(0,1fr)_124px_170px_244px] md:gap-4 ${
        isHighlighted ? "bg-primary-soft/45 ring-1 ring-inset ring-primary/50" : ""
      }`}
    >
      <TrackerCardOverlayButton
        title={item.title}
        onSelect={() => onEdit(item)}
      />

      {/* Kolom 1: Thumbnail + Info Lengkap (Mobile 3 baris sejajar poster + progress bar, Desktop tetap Judul + Tipe) */}
      <div className="flex min-w-0 flex-1 items-stretch md:items-center gap-2.5 sm:gap-3">
        <div className="relative h-[70px] w-[50px] md:h-15 md:w-11 shrink-0 overflow-hidden rounded-md border border-border bg-surface-2 shadow-xs">
          <TrackerPosterImage
            poster={poster}
            title={item.title}
            mediaType={mediaType}
            iconSize={16}
          />
        </div>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-1 md:block md:space-y-1">
          <span className="block truncate text-[13px] sm:text-sm font-bold text-text transition-colors group-hover:text-primary-text leading-tight">
            {item.title || "Untitled"}
          </span>

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex h-5 md:h-auto items-center rounded-sm bg-surface-2 border border-border px-1.5 md:py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-text-2 shrink-0 leading-none md:leading-normal">
              {mediaType}
            </span>

            <div className="relative z-20 md:hidden min-w-0 flex items-center">
              <TrackerStatusBadge
                item={item}
                mediaType={mediaType}
                onSelect={onEdit}
                compact
              />
            </div>
          </div>

          {/* Baris Bawah Mobile: Progres + Bar (Kiri) & Tombol Aksi Ringkas (Kanan) */}
          <div className="flex items-end justify-between gap-2.5 md:hidden">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-text-2 tabular-nums font-mono leading-none">
                <span className="truncate">{progressText}</span>
                <span className="shrink-0 text-text/80">{percent}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="relative z-20 shrink-0 pointer-events-none">
              <TrackerActionButtons
                item={item}
                detailHref={detailHref}
                progress={progress}
                total={total}
                isActionLoading={isActionLoading}
                onIncrement={onIncrement}
                onEdit={onEdit}
                onDelete={onDelete}
                variant="list"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Kolom 2 (Desktop): Status */}
      <div className="relative z-20 hidden md:flex items-center pointer-events-none">
        <div className="pointer-events-auto">
          <TrackerStatusBadge
            item={item}
            mediaType={mediaType}
            onSelect={onEdit}
          />
        </div>
      </div>

      {/* Kolom 3 (Desktop): Progres Bar + Counter */}
      <div className="hidden md:flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-text tabular-nums font-mono">
          <span>{progressText}</span>
          <span>{percent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2 border border-border/60">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Kolom 4 (Desktop): Aksi */}
      <div className="relative z-20 hidden md:flex items-center justify-start shrink-0 pointer-events-none">
        <TrackerActionButtons
          item={item}
          detailHref={detailHref}
          progress={progress}
          total={total}
          isActionLoading={isActionLoading}
          onIncrement={onIncrement}
          onEdit={onEdit}
          onDelete={onDelete}
          variant="list"
        />
      </div>
    </div>
  );
}
