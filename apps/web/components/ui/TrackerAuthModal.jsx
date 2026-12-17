"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X } from "lucide-react";
import RatingBadge from "@/components/ui/RatingBadge";
import { getCatalogDetailApi } from "@/lib/api";
import {
  HERO_TRAILER_BANNERS,
  fetchAniListMediaDetails,
} from "@/lib/catalogEnricher";

const MODAL_PREVIEW_CACHE_MAX = 40;
const modalPreviewCache = new Map();

function getCachedModalPreview(key) {
  if (!key) return null;
  return modalPreviewCache.get(key) || null;
}

function setCachedModalPreview(key, value) {
  if (!key || !value) return;
  if (modalPreviewCache.has(key)) {
    modalPreviewCache.delete(key);
  }
  modalPreviewCache.set(key, value);
  if (modalPreviewCache.size > MODAL_PREVIEW_CACHE_MAX) {
    const oldestKey = modalPreviewCache.keys().next().value;
    modalPreviewCache.delete(oldestKey);
  }
}

function formatScoreBadgeValue(rawScore) {
  if (rawScore === undefined || rawScore === null || rawScore === "" || rawScore === "-") {
    return null;
  }
  const str = String(rawScore).trim();
  const parsed = parseFloat(str.replace(",", "."));
  if (Number.isNaN(parsed) || parsed <= 0) return null;
  return str.includes(",") ? parsed.toFixed(2).replace(/\.?0+$/, "") : str;
}

function extractModalYear(rawYear) {
  if (!rawYear) return null;
  const str = String(rawYear).trim();
  const match = str.match(/\d{4}/);
  return match ? match[0] : str;
}

/**
 * Modal Prompt Auth Sinematik untuk tamu yang menekan tombol + Tracker.
 * Digunakan bersama oleh HeroBanner, Detail, dan CatalogCard agar konsisten.
 */
export default function TrackerAuthModal({
  isOpen,
  item,
  onClose,
  disableEnrich = false,
}) {
  const [mounted, setMounted] = useState(false);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [enriched, setEnriched] = useState(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const mediaType =
    String(item?.type || "anime").toLowerCase() === "manga" ? "manga" : "anime";
  const isAnime = mediaType === "anime";
  const itemId = item?.id ?? item?.malId ?? null;
  const cacheKey = itemId ? `${mediaType}:${String(itemId)}` : "";

  const basePoster = item?.poster || item?.image || null;
  const baseBannerCandidates = useMemo(() => {
    if (!item) return [];
    const numericId = Number(itemId);
    const heroMatched =
      isAnime && !Number.isNaN(numericId) ? HERO_TRAILER_BANNERS[numericId] : null;
    const raw = [
      item.bannerUrl,
      ...(Array.isArray(item.bannerCandidates) ? item.bannerCandidates : []),
      heroMatched,
      item.anilistBanner,
      item.bannerImage,
      item.anilistTrailerThumb,
      item.trailerThumbnail,
    ].filter((u) => Boolean(u) && u !== basePoster);
    return Array.from(new Set(raw));
  }, [item, itemId, isAnime, basePoster]);

  // Reset image index & load cache saat modal dibuka untuk item tertentu
  useEffect(() => {
    setBannerIdx(0);
    setEnriched(cacheKey ? getCachedModalPreview(cacheKey) : null);
  }, [cacheKey, isOpen]);

  // Lengkapi banner horizontal & sinopsis bila data kartu belum lengkap (dijalankan non-blocking)
  useEffect(() => {
    if (!isOpen || !item || !itemId || disableEnrich) return;

    const cached = getCachedModalPreview(cacheKey);
    const hasWideBannerInItem = Boolean(
      (item.bannerUrl && item.bannerUrl !== basePoster) ||
        (item.anilistBanner && item.anilistBanner !== basePoster) ||
        (item.bannerImage && item.bannerImage !== basePoster) ||
        (isAnime && HERO_TRAILER_BANNERS[Number(itemId)]) ||
        cached?.bannerImage ||
        cached?.trailerThumbnail
    );
    const hasSynopsisInItem = Boolean(item.synopsis || cached?.synopsis);

    if (hasWideBannerInItem && hasSynopsisInItem) return;

    let isMounted = true;
    const controller = new AbortController();

    async function hydratePreview() {
      const [anilistRes, detailRes] = await Promise.allSettled([
        !hasWideBannerInItem
          ? fetchAniListMediaDetails(itemId, mediaType, {
              signal: controller.signal,
            })
          : Promise.resolve(null),
        !hasSynopsisInItem
          ? getCatalogDetailApi(mediaType, itemId, controller.signal)
          : Promise.resolve(null),
      ]);

      if (!isMounted || controller.signal.aborted) return;

      const anilistData =
        anilistRes.status === "fulfilled" ? anilistRes.value : null;
      const detailData =
        detailRes.status === "fulfilled" && detailRes.value?.success
          ? detailRes.value.data
          : null;

      const nextEnriched = {
        bannerImage:
          anilistData?.bannerImage ||
          detailData?.anilistBanner ||
          detailData?.bannerImage ||
          cached?.bannerImage ||
          null,
        trailerThumbnail:
          anilistData?.trailerThumbnail ||
          detailData?.trailer?.images?.maximum_image_url ||
          cached?.trailerThumbnail ||
          null,
        synopsis: detailData?.synopsis || cached?.synopsis || null,
        format:
          anilistData?.format ||
          detailData?.information?.type ||
          detailData?.type ||
          cached?.format ||
          null,
        year:
          anilistData?.year ||
          detailData?.information?.year ||
          detailData?.year ||
          cached?.year ||
          null,
        score:
          detailData?.statistics?.score ||
          detailData?.score ||
          cached?.score ||
          null,
      };

      setCachedModalPreview(cacheKey, nextEnriched);
      setEnriched(nextEnriched);
      setBannerIdx(0);
    }

    hydratePreview().catch(() => {});

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [
    isOpen,
    item,
    itemId,
    mediaType,
    isAnime,
    cacheKey,
    basePoster,
    disableEnrich,
  ]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const resolvedCandidates = useMemo(() => {
    const raw = [
      enriched?.bannerImage,
      ...baseBannerCandidates,
      enriched?.trailerThumbnail,
      basePoster,
    ].filter(Boolean);
    return Array.from(new Set(raw));
  }, [enriched, baseBannerCandidates, basePoster]);

  if (!mounted || !isOpen || !item) return null;

  const activeBannerUrl = resolvedCandidates[bannerIdx] || basePoster || null;
  const isUsingPosterFallback = Boolean(
    activeBannerUrl && basePoster && activeBannerUrl === basePoster
  );

  const displayTitle = item.title || "Untitled";
  const displayYear = extractModalYear(item.year || enriched?.year);
  const rawFormat = String(item.format || item.typeLabel || enriched?.format || "").trim();
  const displayFormat =
    rawFormat &&
    rawFormat !== "-" &&
    rawFormat.toLowerCase() !== mediaType.toLowerCase()
      ? rawFormat
      : isAnime
        ? "TV"
        : null;
  const displayScore = formatScoreBadgeValue(item.score ?? enriched?.score);
  const displaySynopsis = item.synopsis || enriched?.synopsis || "";

  const currentRedirect =
    item.redirectPath ||
    (typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/");
  const encodedRedirect = encodeURIComponent(currentRedirect);
  const modalTitleId = `tracker-auth-modal-title-${mediaType}-${itemId || "item"}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={modalTitleId}
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-background/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full sm:max-w-md animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-250">
        {/* Tombol close ✕ polos di luar box popup */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute -top-11 right-2 sm:top-0 sm:-right-11 z-10 flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md text-text hover:opacity-75 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer"
        >
          <X size={20} strokeWidth={2.5} aria-hidden="true" />
        </button>

        <div className="w-full rounded-t-xl sm:rounded-xl overflow-hidden shadow-2xl text-text bg-surface border border-border">
          {/* ── ZONA HEADER: Banner sinematik + gradient scrim bawah ── */}
          <div className="relative h-[220px] sm:h-[260px] w-full overflow-hidden bg-surface-2">
            {activeBannerUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={activeBannerUrl}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (bannerIdx < resolvedCandidates.length - 1) {
                    setBannerIdx((prev) => prev + 1);
                  }
                }}
                className={
                  isUsingPosterFallback
                    ? "absolute inset-0 h-full w-full object-cover object-top select-none scale-110"
                    : "absolute inset-0 h-full w-full object-cover object-center select-none scale-105"
                }
                style={{
                  filter: isUsingPosterFallback
                    ? "brightness(0.72)"
                    : "brightness(0.78)",
                }}
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-surface-2 to-surface" />
            )}

            {/* Scrim bawah — menyatu halus ke konten kartu */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-surface via-surface/80 to-transparent" />
          </div>

          {/* ── ZONA KONTEN: Di atas background semantik kartu ── */}
          <div className="bg-surface px-5 pb-6 pt-0 space-y-4 -mt-1">
            {/* Judul & Badge Metadata */}
            <div className="space-y-2">
              <h3
                id={modalTitleId}
                className="text-xl sm:text-2xl font-black leading-tight tracking-tight text-text font-heading"
              >
                {displayTitle}
              </h3>

              {/* Badge kapsul metadata: Skor Kuning • Tahun • Format • Tipe */}
              <div className="flex flex-wrap items-center gap-2">
                {displayScore ? <RatingBadge score={displayScore} /> : null}
                {displayYear ? (
                  <span className="rounded-md bg-surface-2 border border-border/80 px-2 py-0.5 text-[11px] font-semibold text-text dark:text-[#e6f0f5]">
                    {displayYear}
                  </span>
                ) : null}
                {displayFormat ? (
                  <span className="rounded-md bg-surface-2 border border-border/80 px-2 py-0.5 text-[11px] font-semibold text-text dark:text-[#e6f0f5]">
                    {displayFormat}
                  </span>
                ) : null}
                <span className="rounded-md bg-surface-2 border border-border/80 px-2 py-0.5 text-[11px] font-semibold text-text dark:text-[#e6f0f5]">
                  {isAnime ? "Anime" : "Manga"}
                </span>
              </div>
            </div>

            {/* Sinopsis ringkas — maks 3 baris */}
            {displaySynopsis ? (
              <p className="text-xs sm:text-sm text-text-2 leading-relaxed line-clamp-3">
                {displaySynopsis}
              </p>
            ) : null}

            {/* CTA utama: Masuk sesuai warna tema + tautan daftar */}
            <div className="pt-1 space-y-3">
              <Link
                href={`/login/?redirect=${encodedRedirect}`}
                onClick={onClose}
                className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-primary hover:bg-primary-hover active:scale-95 px-5 py-3 text-sm font-bold text-primary-foreground shadow-md transition-all select-none"
              >
                <span>Masuk untuk Melacak</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </Link>

              <p className="text-center text-xs text-text-3">
                Belum punya akun?{" "}
                <Link
                  href={`/register/?redirect=${encodedRedirect}`}
                  onClick={onClose}
                  className="font-semibold text-primary underline underline-offset-2 hover:opacity-85 transition-opacity"
                >
                  Daftar Akun Gratis
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
