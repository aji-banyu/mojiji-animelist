"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  Trash2,
  RotateCcw,
  Pencil,
} from "lucide-react";
import {
  resolveTrackerTotal,
  calculateProgressPercent,
  getTrackerStatusTheme,
} from "@/lib/trackerHelper";

function normalizeModalStatus(rawStatus, mediaType) {
  const norm = String(rawStatus || "plan").toLowerCase();
  if (norm === "plan_to_watch" || norm === "plan_to_read" || norm === "planned") return "plan";
  if (norm === "paused") return "on_hold";
  if (norm === "finished") return "completed";
  if (norm === "watching" && mediaType === "manga") return "reading";
  if (norm === "reading" && mediaType === "anime") return "watching";
  return norm;
}

function resolveInitialProgress(item, initialStat) {
  const initialProg = Math.max(0, Number(item?.progress) || 0);
  if (initialStat === "completed" && initialProg === 0) {
    const resolved = resolveTrackerTotal(item);
    const tot = resolved > 0 ? resolved : Number(item?.total) || 0;
    if (tot > 0) return tot;
  }
  return initialProg;
}

export default function TrackerEditModal({
  item,
  onClose,
  onSave,
  onDelete,
  isLoading,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const mediaType = (item?.mediaType || item?.media_type || "anime").toLowerCase();

  // Draft lokal: Perubahan hanya disimpan ke database jika user klik "Simpan perubahan"
  const initialStat = normalizeModalStatus(item?.status, mediaType);
  const [draftStatus, setDraftStatus] = useState(initialStat);
  const [draftProgress, setDraftProgress] = useState(() =>
    resolveInitialProgress(item, initialStat)
  );
  const [progressInput, setProgressInput] = useState(() =>
    String(resolveInitialProgress(item, initialStat))
  );

  // Riwayat perubahan state (progress & status) agar bisa di-undo secara sinkron
  const [history, setHistory] = useState([]);
  const inputEditSnapshotRef = useRef(null);

  // Ikon Silang (X) atau Escape: Tutup modal TANPA menyimpan perubahan dengan animasi turun
  const handleCloseWithoutSaving = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 240);
  }, [isClosing, onClose]);

  // Tutup dengan Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleCloseWithoutSaving();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleCloseWithoutSaving]);

  // Tombol Selesai: Simpan perubahan status & progress secara resmi
  const handleSaveAndClose = () => {
    if (isClosing) return;
    if (onSave) {
      onSave(item, draftStatus, draftProgress);
    }
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 240);
  };

  if (!item) return null;

  const poster = item.imageUrl || item.image_url;
  const resolvedTotal = resolveTrackerTotal(item);
  const total = resolvedTotal > 0 ? resolvedTotal : Number(item.total) || 0;
  const percent = calculateProgressPercent(draftProgress, total, draftStatus);

  // Status options: 3 di baris pertama + 2 di baris kedua agar proporsi tombol seimbang
  const isManga = mediaType === "manga";
  const statusOptions = [
    {
      value: "plan",
      label: "Plan",
      ...getTrackerStatusTheme("plan"),
    },
    {
      value: isManga ? "reading" : "watching",
      label: isManga ? "Reading" : "Watching",
      ...getTrackerStatusTheme("watching"),
    },
    {
      value: "on_hold",
      label: "On-Hold",
      ...getTrackerStatusTheme("on_hold"),
    },
    {
      value: "completed",
      label: "Completed",
      ...getTrackerStatusTheme("completed"),
    },
    {
      value: "dropped",
      label: "Dropped",
      ...getTrackerStatusTheme("dropped"),
    },
  ];

  const resolveNextStatus = (currentStatus, nextProg) => {
    if (total > 0 && nextProg >= total) return "completed";
    if (currentStatus === "plan" && nextProg > 0) return isManga ? "reading" : "watching";
    if (currentStatus === "completed" && total > 0 && nextProg < total) {
      return isManga ? "reading" : "watching";
    }
    return currentStatus;
  };

  // Pemilihan status: mencatat state sebelumnya ke riwayat
  const handleStatusSelect = (optValue) => {
    if (draftStatus === optValue) return;
    setHistory((prev) => [...prev, { progress: draftProgress, status: draftStatus }]);
    setDraftStatus(optValue);

    if (optValue === "completed") {
      if (total > 0 && draftProgress < total) {
        setDraftProgress(total);
        setProgressInput(String(total));
      }
    } else if (draftStatus === "completed" && optValue !== "completed") {
      if (total > 0 && draftProgress >= total) {
        const decremented = Math.max(0, total - 1);
        setDraftProgress(decremented);
        setProgressInput(String(decremented));
      }
    }
  };

  // Tambah progress (+1, +5, +10): mencatat state sebelumnya ke riwayat
  const handleIncrementClick = (amount) => {
    inputEditSnapshotRef.current = null;
    const nextProg =
      total > 0 ? Math.min(total, Math.max(0, draftProgress + amount)) : Math.max(0, draftProgress + amount);
    setHistory((prev) => [...prev, { progress: draftProgress, status: draftStatus }]);
    setDraftProgress(nextProg);
    setProgressInput(String(nextProg));
    setDraftStatus((prevStatus) => resolveNextStatus(prevStatus, nextProg));
  };

  // Input ketik angka langsung (mendukung judul 1000+ episode/chapter)
  const recordTypedUndoOnce = (nextProg) => {
    const snap = inputEditSnapshotRef.current;
    if (snap && !snap.recorded && nextProg !== snap.progress) {
      setHistory((prev) => [...prev, { progress: snap.progress, status: snap.status }]);
      snap.recorded = true;
    }
  };

  const handleProgressInputFocus = (e) => {
    inputEditSnapshotRef.current = {
      progress: draftProgress,
      status: draftStatus,
      recorded: false,
    };
    e.target.select();
  };

  const handleProgressInputChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, "");
    if (digitsOnly === "") {
      recordTypedUndoOnce(0);
      setProgressInput("");
      setDraftProgress(0);
      setDraftStatus((prevStatus) => resolveNextStatus(prevStatus, 0));
      return;
    }

    const parsed = parseInt(digitsOnly, 10);
    const clamped = total > 0 ? Math.min(total, parsed) : parsed;
    recordTypedUndoOnce(clamped);
    setProgressInput(String(clamped));
    setDraftProgress(clamped);
    setDraftStatus((prevStatus) => resolveNextStatus(prevStatus, clamped));
  };

  const handleProgressInputBlur = () => {
    inputEditSnapshotRef.current = null;
    setProgressInput(String(draftProgress));
  };

  const canUndo = history.length > 0;

  const handleUndo = () => {
    if (history.length === 0) return;
    inputEditSnapshotRef.current = null;
    const lastState = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setDraftProgress(lastState.progress);
    setProgressInput(String(lastState.progress));
    setDraftStatus(lastState.status);
  };

  const renderStatusButton = (opt) => {
    const isSelected = draftStatus === opt.value;
    return (
      <button
        key={opt.value}
        type="button"
        onClick={() => handleStatusSelect(opt.value)}
        disabled={isLoading}
        className={`rounded-md border min-h-[40px] py-2 sm:py-2.5 px-2 sm:px-3 text-[11px] sm:text-[13px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring transition-all active:scale-95 cursor-pointer ${isSelected
          ? `border-transparent font-bold ${opt.optionActive}`
          : `border-border bg-transparent font-medium hover:border-border-hover hover:bg-surface-2/40 ${opt.inactiveText}`
          }`}
      >
        <span className="truncate">{opt.label}</span>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tracker-title"
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm p-2.5 pb-4 sm:p-4 transition-opacity duration-200 ease-out ${isClosing ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
    >
      <div
        className={`relative w-full sm:max-w-[448px] ${isClosing ? "animate-modal-slide-down pointer-events-none" : "animate-modal-slide-up"
          }`}
      >
        <div className="relative w-full max-h-[88dvh] overflow-y-auto rounded-2xl sm:rounded-xl border border-border bg-surface p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4">
          {/* Tombol Tutup (X) rapi di sudut kanan atas kotak pop-up */}
          <button
            type="button"
            onClick={handleCloseWithoutSaving}
            className="absolute top-3.5 right-3.5 z-20 p-1 rounded-md bg-transparent border-0 text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Tutup"
            title="Tutup (Batal simpan)"
          >
            <X size={18} strokeWidth={2.25} />
          </button>

          {/* Poster & Info Judul */}
          <div className="flex items-start gap-3 sm:gap-3.5 border-b border-border pb-3.5 sm:pb-4 pr-7">
            {/* Thumbnail Poster */}
            <div className="relative h-24 w-[66px] sm:h-28 sm:w-[78px] shrink-0 overflow-hidden rounded-lg border border-border bg-transparent shadow-xs">
              {poster ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={poster}
                  alt={item.title || "Poster"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-text-3">
                  {mediaType === "manga" ? "MANGA" : "ANIME"}
                </div>
              )}
            </div>

            {/* Info Judul & Tag Tipe/Total */}
            <div className="flex-1 min-w-0 pt-0.5 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded-sm bg-transparent border border-border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-text-2">
                  {mediaType}
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-text-2">
                  {total > 0 ? `${total} ${mediaType === "manga" ? "Chapters" : "Episodes"}` : "Total TBA"}
                </span>
              </div>

              <h3
                id="modal-tracker-title"
                className="text-sm sm:text-lg font-black text-text line-clamp-2 leading-snug tracking-tight font-heading"
                title={item.title}
              >
                {item.title}
              </h3>
            </div>
          </div>

          {/* Ketika delete ditekan, bagian status tertutup menjadi dialog konfirmasi hapus */}
          {confirmDelete ? (
            <div className="py-1 space-y-3 animate-in fade-in duration-150">
              <div className="text-xs sm:text-sm font-bold text-text leading-snug">
                Yakin ingin menghapus &ldquo;{item.title}&rdquo;?
              </div>
              <p className="text-xs text-text-2 leading-relaxed">
                Item ini akan dihapus permanen dari daftar tracker Anda.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onDelete(item.id, item.title)}
                  disabled={isLoading}
                  className="flex-1 rounded-md bg-destructive hover:bg-destructive/90 px-3.5 py-2.5 text-xs sm:text-[13px] font-bold text-primary-foreground shadow-sm active:scale-95 transition-all cursor-pointer text-center"
                >
                  Ya, Hapus Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-md border border-border bg-transparent px-4 py-2.5 text-xs sm:text-[13px] font-semibold text-text-2 hover:bg-surface-2/40 hover:text-text transition-all cursor-pointer text-center"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            /* Status Section (Baris 1: 3 tombol, Baris 2: 2 tombol) */
            <div className="space-y-2">
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-2">
                Status
              </label>
              <div className="space-y-1.5 sm:space-y-2">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {statusOptions.slice(0, 3).map(renderStatusButton)}
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                  {statusOptions.slice(3).map(renderStatusButton)}
                </div>
              </div>
            </div>
          )}

          {/* Pembatas baris & Seksi Progress */}
          <div className="border-t border-border pt-3.5 sm:pt-4">
            <div
              className={`space-y-2 sm:space-y-2.5 transition-all duration-200 ${confirmDelete ? "opacity-30 pointer-events-none select-none cursor-not-allowed" : ""
                }`}
            >
              {/* Label Progress di luar atas box */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-text-2">
                  Progress
                </span>
                <span className="text-[11px] sm:text-xs font-mono font-bold tabular-nums text-text-2">
                  {percent}%
                </span>
              </div>

              {/* Box Progress */}
              <div className="space-y-2.5 sm:space-y-3 rounded-lg border border-border bg-transparent p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2.5 text-[11px] sm:text-xs">
                  <label
                    htmlFor="modal-tracker-progress-input"
                    className="font-medium text-text-2 shrink-0 cursor-pointer"
                  >
                    Ketik {isManga ? "Chapter" : "Episode"}
                  </label>
                  <div className="flex items-center gap-2 text-text tabular-nums font-mono">
                    <div className="relative flex items-center">
                      <Pencil
                        size={11}
                        className="pointer-events-none absolute left-2.5 text-text-3"
                        aria-hidden="true"
                      />
                      <input
                        id="modal-tracker-progress-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="Ketik"
                        value={progressInput}
                        onFocus={handleProgressInputFocus}
                        onChange={handleProgressInputChange}
                        onBlur={handleProgressInputBlur}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            e.currentTarget.blur();
                          }
                        }}
                        disabled={isLoading || confirmDelete}
                        aria-label={`Ketik jumlah ${isManga ? "Chapter" : "Episode"}`}
                        className="w-18 sm:w-24 rounded-md border border-border-hover bg-muted/55 dark:bg-background/75 pl-7 pr-2.5 py-1 text-right text-xs sm:text-[13px] font-mono font-bold text-text placeholder:text-[11px] placeholder:font-sans placeholder:font-medium placeholder:text-text-3 outline-none transition-colors hover:border-primary/60 focus:border-primary focus:bg-surface dark:focus:bg-background focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50"
                      />
                    </div>
                    <span className="font-bold text-text-2">
                      / {total > 0 ? total : "TBA"}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-transparent border border-border">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                {/* Baris Kontrol Progres (+1, +5, +10, Undo) */}
                <div className="flex items-center gap-1.5 sm:gap-2 pt-0.5">
                  {[
                    { amount: 1, label: `+1 ${isManga ? "Chapter" : "Episode"}`, flex: true },
                    { amount: 5, label: "+5", flex: false },
                    { amount: 10, label: "+10", flex: false },
                  ].map(({ amount, label, flex }) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => handleIncrementClick(amount)}
                      disabled={isLoading || confirmDelete || (total > 0 && draftProgress >= total)}
                      className={`${flex ? "flex-1 min-w-0 px-2 sm:px-3" : "px-2.5 sm:px-3.5"
                        } h-9 sm:h-10 inline-flex items-center justify-center rounded-md border border-border bg-transparent text-[11px] sm:text-[13px] font-bold text-text whitespace-nowrap transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
                      title={flex ? undefined : `+${amount} ${isManga ? "Chapter" : "Episode"}`}
                    >
                      <span>{label}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={isLoading || confirmDelete || !canUndo}
                    className={`h-9 w-9 sm:h-10 sm:w-10 shrink-0 inline-flex items-center justify-center rounded-md border bg-transparent transition-all cursor-pointer active:scale-95 ${canUndo && !confirmDelete
                      ? "border-border text-text hover:border-primary/60 hover:bg-surface-2/40"
                      : "border-border/50 text-text-3 cursor-not-allowed opacity-30"
                      }`}
                    title={
                      canUndo
                        ? "Undo perubahan sebelumnya"
                        : "Belum ada riwayat perubahan progres"
                    }
                    aria-label="Undo"
                  >
                    <RotateCcw size={14} className="sm:h-[15px] sm:w-[15px]" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer: Tombol Hapus & Simpan perubahan */}
          {!confirmDelete && (
            <div className="pt-0.5 flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={isLoading}
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border border-border bg-transparent text-text-2 transition-colors hover:border-destructive/60 hover:bg-destructive/10 hover:text-destructive cursor-pointer active:scale-95 disabled:opacity-40"
                title="Hapus dari tracker"
                aria-label="Hapus item dari tracker"
              >
                <Trash2 size={15} className="sm:h-4 sm:w-4" />
              </button>

              <button
                type="button"
                onClick={handleSaveAndClose}
                disabled={isLoading}
                className="flex-1 h-10 inline-flex items-center justify-center rounded-md bg-primary hover:bg-primary-hover px-4 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring transition-colors cursor-pointer disabled:opacity-50"
              >
                Simpan perubahan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
