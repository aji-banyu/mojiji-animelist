"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Move, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

const CROP_VIEWPORT_SIZE = 256;
const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.05;

/**
 * AvatarCropper - Panel crop foto profil 1:1 interaktif (drag/geser + zoom)
 * tanpa library eksternal, menghasilkan Blob JPEG/PNG 512x512 di bawah batas 2 MB.
 */
export default function AvatarCropper({
  imageSrc,
  sourceMime = "image/jpeg",
  onCancel,
  onApply,
}) {
  const imgRef = useRef(null);
  const dragRef = useRef(null);

  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [loadError, setLoadError] = useState("");

  const hasImage = naturalSize.width > 0 && naturalSize.height > 0;
  const baseScale = hasImage
    ? Math.max(
        CROP_VIEWPORT_SIZE / naturalSize.width,
        CROP_VIEWPORT_SIZE / naturalSize.height
      )
    : 1;

  const clampOffset = useCallback(
    (nextX, nextY, nextZoom) => {
      if (!naturalSize.width || !naturalSize.height) {
        return { x: 0, y: 0 };
      }
      const dispW = naturalSize.width * baseScale * nextZoom;
      const dispH = naturalSize.height * baseScale * nextZoom;
      const maxX = Math.max(0, (dispW - CROP_VIEWPORT_SIZE) / 2);
      const maxY = Math.max(0, (dispH - CROP_VIEWPORT_SIZE) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, nextX)),
        y: Math.min(maxY, Math.max(-maxY, nextY)),
      };
    },
    [naturalSize.width, naturalSize.height, baseScale]
  );

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setLoadError("");
  }, [imageSrc]);

  const handleImageLoad = (e) => {
    const el = e.currentTarget;
    const width = el.naturalWidth || el.width;
    const height = el.naturalHeight || el.height;
    if (!width || !height) {
      setLoadError("Ukuran gambar tidak valid.");
      return;
    }
    setNaturalSize({ width, height });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setLoadError("");
  };

  const applyZoom = useCallback(
    (rawZoom) => {
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(rawZoom)));
      setZoom(clampedZoom);
      setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    },
    [clampOffset]
  );

  const handlePointerDown = (e) => {
    if (!hasImage || isExporting) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom)
    );
  };

  const handlePointerUp = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleKeyDown = (e) => {
    if (!hasImage || isExporting) return;
    const step = e.shiftKey ? 16 : 8;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setOffset((prev) => clampOffset(prev.x - step, prev.y, zoom));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setOffset((prev) => clampOffset(prev.x + step, prev.y, zoom));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOffset((prev) => clampOffset(prev.x, prev.y - step, zoom));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOffset((prev) => clampOffset(prev.x, prev.y + step, zoom));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      applyZoom(zoom + ZOOM_STEP * 2);
    } else if (e.key === "-") {
      e.preventDefault();
      applyZoom(zoom - ZOOM_STEP * 2);
    }
  };

  const handleWheel = (e) => {
    if (!hasImage || isExporting) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    applyZoom(zoom + delta);
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirmCrop = async () => {
    const imgEl = imgRef.current;
    if (!imgEl || !hasImage || isExporting) return;

    setIsExporting(true);
    setLoadError("");

    try {
      const dispW = naturalSize.width * baseScale * zoom;
      const dispH = naturalSize.height * baseScale * zoom;
      const imgLeft = (CROP_VIEWPORT_SIZE - dispW) / 2 + offset.x;
      const imgTop = (CROP_VIEWPORT_SIZE - dispH) / 2 + offset.y;
      const ratio = OUTPUT_SIZE / CROP_VIEWPORT_SIZE;

      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Browser tidak mendukung pemrosesan kanvas gambar.");
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const isPng = sourceMime === "image/png";
      if (!isPng) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      }

      ctx.drawImage(
        imgEl,
        imgLeft * ratio,
        imgTop * ratio,
        dispW * ratio,
        dispH * ratio
      );

      const exportBlob = (mime, quality) =>
        new Promise((resolve) => {
          canvas.toBlob((blob) => resolve(blob), mime, quality);
        });

      let blob = await exportBlob(isPng ? "image/png" : "image/jpeg", 0.9);
      if (!blob || blob.size > 2 * 1024 * 1024) {
        blob = await exportBlob("image/jpeg", 0.84);
      }
      if (!blob || blob.size > 2 * 1024 * 1024) {
        throw new Error("Ukuran hasil crop masih melebihi 2 MB.");
      }

      onApply(blob);
    } catch (err) {
      setLoadError(err?.message || "Gagal memotong foto profil.");
    } finally {
      setIsExporting(false);
    }
  };

  const dispW = hasImage ? naturalSize.width * baseScale * zoom : CROP_VIEWPORT_SIZE;
  const dispH = hasImage ? naturalSize.height * baseScale * zoom : CROP_VIEWPORT_SIZE;
  const imgLeft = (CROP_VIEWPORT_SIZE - dispW) / 2 + offset.x;
  const imgTop = (CROP_VIEWPORT_SIZE - dispH) / 2 + offset.y;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-text font-heading">
            Atur Posisi &amp; Crop Foto Profil
          </h3>
          <p className="text-xs text-text-2">
            Geser foto dan atur perbesaran hingga pas di dalam bingkai lingkaran.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasImage || isExporting || (zoom === 1 && offset.x === 0 && offset.y === 0)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-semibold text-text-2 hover:bg-surface-2-hover hover:text-text transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {loadError && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/35 bg-st-drop-soft px-3 py-2 text-xs font-medium text-st-drop-soft-text"
        >
          {loadError}
        </p>
      )}

      {/* Area Kanvas Interaktif */}
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-bg p-4 sm:p-5">
        <div
          role="application"
          tabIndex={0}
          aria-label="Area crop foto profil. Geser dengan mouse, sentuhan, atau tombol panah untuk memosisikan foto."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          style={{ width: CROP_VIEWPORT_SIZE, height: CROP_VIEWPORT_SIZE }}
          className="relative overflow-hidden rounded-xl border border-border bg-surface-2 touch-none select-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Foto yang akan dipotong"
            draggable={false}
            onLoad={handleImageLoad}
            onError={() => setLoadError("Berkas tidak dapat dibaca sebagai gambar.")}
            style={
              hasImage
                ? {
                    width: `${dispW}px`,
                    height: `${dispH}px`,
                    left: `${imgLeft}px`,
                    top: `${imgTop}px`,
                  }
                : undefined
            }
            className="pointer-events-none absolute max-w-none select-none"
          />

          {/* Overlay Masker Lingkaran */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/85"
            style={{
              boxShadow: "0 0 0 9999px rgba(9, 11, 16, 0.62)",
            }}
          />

          {/* Garis bantu halus saat menggeser */}
          {isDragging && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
            >
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
            </div>
          )}
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-text-3">
          <Move size={12} aria-hidden="true" />
          <span>Seret gambar untuk menyesuaikan posisi</span>
        </p>

        {/* Kontrol Zoom */}
        <div className="w-full max-w-[280px] flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => applyZoom(zoom - 0.15)}
            disabled={!hasImage || isExporting || zoom <= MIN_ZOOM}
            aria-label="Perkecil foto"
            className="flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <ZoomOut size={15} aria-hidden="true" />
          </button>

          <div className="flex-1 flex flex-col gap-1">
            <input
              type="range"
              aria-label="Tingkat perbesaran foto profil"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              disabled={!hasImage || isExporting}
              onChange={(e) => applyZoom(e.target.value)}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-text-3 tabular-nums">
              <span>Zoom</span>
              <span className="font-semibold text-text-2">{zoomPercent}%</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => applyZoom(zoom + 0.15)}
            disabled={!hasImage || isExporting || zoom >= MAX_ZOOM}
            aria-label="Perbesar foto"
            className="flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <ZoomIn size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Tombol Aksi Crop */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          size="none"
          disabled={isExporting}
          onClick={onCancel}
          className="min-h-[44px] sm:min-h-[40px] px-4 text-xs font-semibold rounded-lg"
        >
          Batal
        </Button>
        <Button
          type="button"
          size="none"
          disabled={!hasImage || isExporting}
          onClick={handleConfirmCrop}
          className="min-h-[44px] sm:min-h-[40px] px-5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
        >
          {isExporting ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <Check size={14} aria-hidden="true" />
          )}
          <span>{isExporting ? "Memotong..." : "Terapkan Crop"}</span>
        </Button>
      </div>
    </div>
  );
}
