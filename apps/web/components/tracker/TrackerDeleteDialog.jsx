"use client";

import { BookOpen, Film, RefreshCw, X } from "lucide-react";

/**
 * Dialog modal konfirmasi penghapusan item dari Tracker.
 */
export default function TrackerDeleteDialog({
  item,
  isDeleting,
  onClose,
  onConfirm,
}) {
  if (!item) return null;

  const mediaType = (item.mediaType || item.media_type || "anime").toLowerCase();
  const posterUrl = item.imageUrl || item.image_url;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-3.5 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-sm sm:max-w-md animate-in zoom-in-95 duration-200">
        <div className="relative w-full rounded-2xl sm:rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-2xl space-y-3.5 sm:space-y-4">
          {/* Tombol Tutup (X) rapi di sudut kanan atas modal */}
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="absolute top-3.5 right-3.5 z-20 p-1 rounded-md bg-transparent border-0 text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
            aria-label="Tutup dialog"
            title="Tutup"
          >
            <X size={18} strokeWidth={2.25} />
          </button>

          {/* Header Dialog: Judul & Penjelasan */}
          <div className="space-y-1 pr-7">
            <h3
              id="delete-dialog-title"
              className="text-sm sm:text-base font-bold text-text tracking-tight font-heading"
            >
              Hapus dari Tracker?
            </h3>
            <p className="text-xs text-text-2 leading-relaxed">
              Item ini beserta riwayat progresnya akan dihapus permanen dari daftar tracker Anda.
            </p>
          </div>

          {/* Pratinjau Item yang Akan Dihapus */}
          <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-surface-2/40 p-2.5 sm:p-3">
            <div className="relative h-16 w-11 sm:h-[76px] sm:w-[54px] shrink-0 overflow-hidden rounded-md border border-border bg-surface-2">
              {posterUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={posterUrl}
                  alt={item.title || "Poster"}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-text-3">
                  {mediaType === "manga" ? (
                    <BookOpen size={16} />
                  ) : (
                    <Film size={16} />
                  )}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <span className="inline-block rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-text-2">
                {mediaType}
              </span>
              <h4
                className="line-clamp-2 text-xs sm:text-sm font-bold text-text leading-snug"
                title={item.title}
              >
                {item.title || "Untitled"}
              </h4>
              <p className="text-[11px] sm:text-xs font-mono text-text-2">
                Progres: {mediaType === "manga" ? "Ch" : "Ep"} {item.progress || 0}
              </p>
            </div>
          </div>

          {/* Tombol Aksi: Ya, Hapus (kiri) & Batal (kanan) */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onConfirm(item.id, item.title)}
              disabled={isDeleting}
              className="flex-1 h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive/90 px-4 text-xs sm:text-[13px] font-bold text-primary-foreground shadow-sm transition-all active:scale-95 cursor-pointer text-center disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>Menghapus...</span>
                </>
              ) : (
                <span>Ya, Hapus</span>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="flex-1 h-9 sm:h-10 inline-flex items-center justify-center rounded-lg border border-border bg-surface-2 hover:bg-surface-2-hover hover:border-border-hover px-4 text-xs sm:text-[13px] font-semibold text-text-2 hover:text-text transition-all active:scale-95 cursor-pointer text-center disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
