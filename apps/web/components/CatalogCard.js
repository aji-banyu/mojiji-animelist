"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Plus, Check, Loader2 } from "lucide-react";
import RatingBadge, { formatScore } from "@/components/ui/RatingBadge";
import useQuickTracker from "@/hooks/useQuickTracker";

// Helper inisial judul cerdas untuk fallback visual jika poster gagal dimuat
function getTitleInitials(title = "") {
  if (!title) return "MJ";
  const clean = title.replace(/[^\w\s]/gi, " ").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  if (words.length >= 2) {
    if (words[1].toLowerCase() === "no" && words.length >= 2) {
      return words[0][0].toUpperCase() + "n";
    }
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return title.slice(0, 2).toUpperCase();
}

// Format episode sesuai kontrak: "12 Eps" (atau "Ch" untuk manga)
function formatEpisodes(item) {
  const eps = item.episodes || item.metaCount || "";
  const str = String(eps).trim();
  if (!str) return item.type === "manga" ? "Manga" : "TV";

  if (/^\d+\s*eps$/i.test(str)) {
    const num = str.match(/\d+/)[0];
    return `${num} Eps`;
  }
  if (/^eps\.?\s*\d+/i.test(str)) {
    const num = str.match(/\d+/)?.[0];
    return num ? `${num} Eps` : str;
  }
  if (/^\d+$/.test(str)) {
    return `${str} ${item.type === "manga" ? "Ch" : "Eps"}`;
  }
  if (/^ch\.?\s*\d+/i.test(str)) {
    const num = str.match(/\d+/)?.[0];
    return num ? `${num} Ch` : str;
  }
  return str;
}

// Format tahun (misal: "2024"); kembalikan null jika sumber tidak menyediakan tahun
function formatYear(item) {
  if (item.year) {
    const str = String(item.year).trim();
    const match = str.match(/\d{4}/);
    if (match) return match[0];
    return str;
  }
  return null;
}

// Format total watch / views (misal: "2.1m", "850k"); kembalikan null jika tidak tersedia
function formatViews(item) {
  if (item.views) return String(item.views).trim();
  return null;
}

export default function CatalogCard({
  item,
  className = "",
  variant = "portrait",
  compactMobile = false,
}) {
  const [imgError, setImgError] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const {
    type,
    id,
    title,
    formatBadge,
    isTracked,
    isSubmitting,
    handleQuickAdd,
  } = useQuickTracker(item);

  if (!item) return null;

  const isLandscape = variant === "landscape";
  const hasWideBanner = Boolean(
    isLandscape &&
    !bannerError &&
    item.bannerImage &&
    item.bannerImage !== item.image
  );
  const eps = formatEpisodes(item);
  const year = formatYear(item);
  const views = formatViews(item);
  const score = formatScore(item.score);
  const initials = item.initials || getTitleInitials(title);
  const detailHref = `/detail/?type=${type}&id=${id}`;

  return (
    <div
      className={`group relative flex flex-col overflow-hidden border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-border-hover shadow-sm hover:shadow-md select-none ${
        compactMobile ? "rounded-lg sm:rounded-xl" : "rounded-xl"
      } ${className}`}
    >
      {/* Bagian Atas: Poster 3:4 atau Banner 16:9 untuk varian landscape */}
      <div
        className={`relative ${isLandscape ? "aspect-video" : "aspect-[3/4]"} w-full overflow-hidden bg-bg`}
      >
        <Link href={detailHref} scroll={true} className="block h-full w-full cursor-pointer">
          {hasWideBanner ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.bannerImage}
                alt={title}
                onError={() => setBannerError(true)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105 select-none"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12]/55 via-transparent to-[#0b0d12]/15" />
            </>
          ) : !imgError && item.image ? (
            isLandscape ? (
              <div className="relative h-full w-full overflow-hidden bg-[#12141a]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-125 blur-md brightness-50 saturate-125 select-none"
                  loading="lazy"
                />
                <div className="relative z-0 mx-auto h-full aspect-[3/4] overflow-hidden shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={title}
                    onError={() => setImgError(true)}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 select-none"
                    loading="lazy"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12]/45 via-transparent to-[#0b0d12]/10" />
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.image}
                alt={title}
                onError={() => setImgError(true)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 select-none"
                loading="lazy"
              />
            )
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface">
              <span className="text-2xl sm:text-3xl font-black text-text/80 font-heading">
                {initials}
              </span>
            </div>
          )}

          {/* Badge Atas: Kiri Rating Kuning Solid, Kanan Tipe Pekat Solid (Tidak Bertabrakan) */}
          <div className="absolute top-1.5 inset-x-1.5 sm:top-2 sm:inset-x-2 z-10 flex items-center justify-between gap-1 pointer-events-none">
            <RatingBadge
              score={score}
              className={
                compactMobile
                  ? "px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[11px] rounded sm:rounded-md [&>svg]:h-[9px] [&>svg]:w-[9px] sm:[&>svg]:h-2.5 sm:[&>svg]:w-2.5"
                  : ""
              }
            />
            <div
              className={`inline-flex items-center bg-bg border border-border font-bold text-text shadow-md ${
                compactMobile
                  ? "max-w-[54%] sm:max-w-[58%] rounded sm:rounded-[4px] px-1 sm:px-2 py-0.5 text-[8px] sm:text-[11px]"
                  : "max-w-[58%] rounded-[4px] px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px]"
              }`}
            >
              <span className="truncate">{formatBadge}</span>
            </div>
          </div>

          {isLandscape && item.statusBadge && (
            <span className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 z-10 inline-flex items-center rounded-[4px] bg-[#0b0d12]/85 border border-[#d4e4ed]/15 px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[10px] font-semibold text-[#e6f0f5] pointer-events-none">
              <span>{item.statusBadge}</span>
            </span>
          )}
        </Link>

        {/* Tombol Quick-Add Tracker: area sentuh diperluas via pseudo-element agar nyaman di mobile */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          title={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          disabled={isSubmitting}
          className={[
            "absolute z-10 before:content-[''] before:absolute before:-inset-2 md:before:-inset-1",
            compactMobile
              ? "bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 flex h-7 w-7 sm:h-[30px] sm:w-[30px] items-center justify-center rounded-md"
              : "bottom-2 right-2 flex h-8 w-8 sm:h-[30px] sm:w-[30px] items-center justify-center rounded-md",
            "bg-primary hover:bg-primary-hover active:scale-95",
            "text-primary-foreground border border-border/30 shadow-sm",
            "transition-all duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer",
            isSubmitting ? "opacity-80 cursor-wait !translate-y-0 !opacity-100" : "",
            "translate-y-0 opacity-100 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100",
          ].join(" ")}
        >
          {isSubmitting ? (
            <Loader2 size={compactMobile ? 12 : 14} strokeWidth={2.5} className="animate-spin sm:h-3.5 sm:w-3.5" />
          ) : isTracked ? (
            <Check size={compactMobile ? 12 : 14} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
          ) : (
            <Plus size={compactMobile ? 12 : 14} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
          )}
        </button>
      </div>

      {/* Bagian Bawah: Background Sendiri Berisi Judul & Metadata (12 Eps, Tahun, Total Watch) */}
      <Link
        href={detailHref}
        scroll={true}
        className={`bg-surface border-t border-border flex flex-col justify-between flex-1 min-w-0 cursor-pointer ${
          compactMobile
            ? isLandscape
              ? "px-2 py-1.5 sm:p-3 gap-1 sm:gap-1.5"
              : "p-1.5 sm:p-3 gap-1 sm:gap-1.5"
            : "p-2 sm:p-3 gap-1 sm:gap-1.5"
        }`}
      >
        <h3
          title={title}
          className={`font-bold text-text group-hover:text-primary-text transition-colors leading-snug tracking-tight ${
            compactMobile && !isLandscape
              ? "text-[11px] sm:text-[13px] line-clamp-2 sm:line-clamp-1 min-h-[2.75em] sm:min-h-0"
              : isLandscape
                ? "text-[11px] sm:text-[13px] line-clamp-1"
                : "text-xs sm:text-[13px] line-clamp-1"
          }`}
        >
          {title}
        </h3>

        {/* Metadata Baris: hanya tampilkan tahun & views yang tersedia dari sumber asli */}
        <div
          className={`flex items-center justify-between gap-1 text-text-2 font-medium pt-0.5 min-w-0 ${
            compactMobile
              ? isLandscape
                ? "text-[9.5px] sm:text-[11px]"
                : "text-[9px] sm:text-[11px]"
              : "text-[10px] sm:text-[11px]"
          }`}
        >
          <div className="flex items-center gap-1 sm:gap-1.5 truncate min-w-0">
            <span className="font-semibold text-text/90 truncate">{eps}</span>
            {year && (
              <>
                <span
                  aria-hidden="true"
                  className={`text-text-3 text-[9px] shrink-0 ${
                    compactMobile && !isLandscape ? "hidden sm:inline" : ""
                  }`}
                >
                  •
                </span>
                <span className={`shrink-0 ${compactMobile && !isLandscape ? "hidden sm:inline" : ""}`}>
                  {year}
                </span>
              </>
            )}
          </div>
          {views && (
            <div
              className={`flex items-center gap-0.5 sm:gap-1 text-text-2 shrink-0 pl-0.5 ${
                compactMobile
                  ? isLandscape
                    ? "text-[9.5px] sm:text-[11px]"
                    : "text-[9px] sm:text-[11px]"
                  : "text-[10px] sm:text-[11px]"
              }`}
            >
              <Eye size={compactMobile ? 10 : 11} aria-hidden="true" className="text-text-3 sm:h-[11px] sm:w-[11px]" />
              <span className="tabular-nums font-mono">{views}</span>
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
