"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Eye, Plus, Check, Loader2 } from "lucide-react";
import HomePeekSlider, { PEEK_SLIDE_WIDTH_CLASS } from "@/components/home/HomePeekSlider";
import HomeSectionHeader from "@/components/home/HomeSectionHeader";
import RatingBadge, { formatScore } from "@/components/ui/RatingBadge";
import useQuickTracker from "@/hooks/useQuickTracker";

const ITEMS_PER_PAGE = 9;
const MAX_PAGES = 5;

const slot = (slotClass, variant = "poster") => ({ slotClass, variant });

// 2 pola Bento Grid bergantian (3 kartu Landscape 2x1 + 6 kartu Poster 1x1 tanpa kartu 2x2 besar)
// Halaman pertama mengikuti persis susunan Gambar 2 (Bento Zig-Zag B), lalu bergantian dengan Zig-Zag A.
const BENTO_PAGE_LAYOUTS = [
  // Pola B (Gaya Gambar 2): Row 1 (Poster, Poster, Landscape, Poster, Poster) & Row 2 (Landscape, Poster, Poster, Landscape)
  [
    slot("col-span-1 md:col-start-1 md:col-span-1 md:row-start-1 lg:col-start-1 lg:col-span-1 lg:row-start-1"),
    slot("col-span-1 md:col-start-4 md:col-span-1 md:row-start-1 lg:col-start-2 lg:col-span-1 lg:row-start-1"),
    slot(
      "col-span-2 md:col-start-2 md:col-span-2 md:row-start-1 md:h-full lg:col-start-3 lg:col-span-2 lg:row-start-1",
      "landscape"
    ),
    slot("col-span-1 md:col-start-3 md:col-span-1 md:row-start-2 lg:col-start-5 lg:col-span-1 lg:row-start-1"),
    slot("col-span-1 md:col-start-4 md:col-span-1 md:row-start-2 lg:col-start-6 lg:col-span-1 lg:row-start-1"),
    slot(
      "col-span-2 md:col-start-1 md:col-span-2 md:row-start-2 md:h-full lg:col-start-1 lg:col-span-2 lg:row-start-2",
      "landscape"
    ),
    slot("col-span-1 md:col-start-1 md:col-span-1 md:row-start-3 lg:col-start-3 lg:col-span-1 lg:row-start-2"),
    slot("col-span-1 md:col-start-2 md:col-span-1 md:row-start-3 lg:col-start-4 lg:col-span-1 lg:row-start-2"),
    slot(
      "col-span-2 md:col-start-3 md:col-span-2 md:row-start-3 md:h-full lg:col-start-5 lg:col-span-2 lg:row-start-2",
      "landscape"
    ),
  ],
  // Pola A (Zig-Zag pelengkap): Row 1 (Landscape, Poster, Poster, Landscape) & Row 2 (Poster, Poster, Landscape, Poster, Poster)
  [
    slot(
      "col-span-2 md:col-start-1 md:col-span-2 md:row-start-1 md:h-full lg:col-start-1 lg:col-span-2 lg:row-start-1",
      "landscape"
    ),
    slot("col-span-1 md:col-start-3 md:col-span-1 md:row-start-1 lg:col-start-3 lg:col-span-1 lg:row-start-1"),
    slot("col-span-1 md:col-start-4 md:col-span-1 md:row-start-1 lg:col-start-4 lg:col-span-1 lg:row-start-1"),
    slot(
      "col-span-2 md:col-start-3 md:col-span-2 md:row-start-2 md:h-full lg:col-start-5 lg:col-span-2 lg:row-start-1",
      "landscape"
    ),
    slot("col-span-1 md:col-start-1 md:col-span-1 md:row-start-2 lg:col-start-1 lg:col-span-1 lg:row-start-2"),
    slot("col-span-1 md:col-start-2 md:col-span-1 md:row-start-2 lg:col-start-2 lg:col-span-1 lg:row-start-2"),
    slot(
      "col-span-2 md:col-start-2 md:col-span-2 md:row-start-3 md:h-full lg:col-start-3 lg:col-span-2 lg:row-start-2",
      "landscape"
    ),
    slot("col-span-1 md:col-start-1 md:col-span-1 md:row-start-3 lg:col-start-5 lg:col-span-1 lg:row-start-2"),
    slot("col-span-1 md:col-start-4 md:col-span-1 md:row-start-3 lg:col-start-6 lg:col-span-1 lg:row-start-2"),
  ],
];

function getPartialSlotConfig(pattern, idx, pageLength) {
  if (idx > 0 && pageLength >= 3 && pattern[idx]?.variant === "landscape") {
    return slot("col-span-2 md:col-span-2 lg:col-span-2", "landscape");
  }
  return slot("col-span-1", "poster");
}

function buildMangaShowcasePages(items = []) {
  const mangaOnly = (Array.isArray(items) ? items : []).filter((item) => {
    const fmt = String(item?.typeLabel || item?.format || "Manga")
      .trim()
      .toLowerCase();
    return fmt === "manga";
  });

  const capped = mangaOnly.slice(0, ITEMS_PER_PAGE * MAX_PAGES);
  const chunks = [];
  for (let i = 0; i < capped.length; i += ITEMS_PER_PAGE) {
    chunks.push(capped.slice(i, i + ITEMS_PER_PAGE));
  }
  return chunks;
}

/**
 * Mengambil hanya item manga yang menempati slot kartu landscape (maks 15 item dari 45)
 * agar halaman Beranda memperkaya banner horizontal AniList untuk seluruh slide landscape.
 */
export function getMangaShowcaseLandscapeItems(items = []) {
  const pages = buildMangaShowcasePages(items);
  const landscapeItems = [];

  pages.forEach((pageSlice, pageIdx) => {
    const hasCompleteGrid = pageSlice.length === ITEMS_PER_PAGE;
    const pattern = BENTO_PAGE_LAYOUTS[pageIdx % BENTO_PAGE_LAYOUTS.length];

    pageSlice.forEach((item, idx) => {
      const slotConfig = hasCompleteGrid
        ? pattern[idx]
        : getPartialSlotConfig(pattern, idx, pageSlice.length);
      if (slotConfig?.variant === "landscape") {
        landscapeItems.push(item);
      }
    });
  });

  return landscapeItems;
}

function getTitleInitials(title = "") {
  if (!title) return "MJ";
  const words = title
    .replace(/[^\w\s]/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

function formatMangaMetaCount(item) {
  const raw = String(item?.episodes || item?.metaCount || "").trim();
  if (!raw || raw.includes("?")) {
    return item?.format || item?.typeLabel || "Manga";
  }

  const numMatch = raw.match(/\d+/);
  if (/vol/i.test(raw) && numMatch) {
    return `${numMatch[0]} Vol`;
  }
  if ((/ch/i.test(raw) || /^\d+$/.test(raw)) && numMatch) {
    return `${numMatch[0]} Ch`;
  }
  return raw;
}

function formatYear(item) {
  if (item?.year) {
    const match = String(item.year).trim().match(/\d{4}/);
    if (match) return match[0];
    return String(item.year).trim();
  }
  return null;
}

function formatViews(item) {
  if (item?.views) return String(item.views).trim();
  return null;
}

function BentoCardMedia({ item, title, variant }) {
  const [imgError, setImgError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const isLandscape = variant === "landscape";
  const hasWideBanner = Boolean(
    isLandscape &&
    !bannerError &&
    item.bannerImage &&
    item.bannerImage !== item.image
  );

  if (hasWideBanner) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.bannerImage}
          alt={title}
          onError={() => setBannerError(true)}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105 select-none"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12]/55 via-transparent to-[#0b0d12]/15" />
      </>
    );
  }

  if (!imgError && item.image) {
    if (isLandscape) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#12141a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-125 blur-md brightness-50 saturate-125 select-none"
          />
          <div className="relative z-0 mx-auto h-full aspect-[3/4] overflow-hidden shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={title}
              onError={() => setImgError(true)}
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 select-none"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d12]/45 via-transparent to-[#0b0d12]/10" />
        </div>
      );
    }

    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={item.image}
        alt={title}
        onError={() => setImgError(true)}
        referrerPolicy="no-referrer"
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 select-none"
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-surface-2">
      <span className="text-2xl sm:text-3xl font-black text-text/80 font-heading">
        {getTitleInitials(title)}
      </span>
    </div>
  );
}

function MangaBentoCard({ item, slotClass, variant = "poster", stretchLandscape = true }) {
  const {
    type,
    id,
    title,
    formatBadge,
    isTracked,
    isSubmitting,
    handleQuickAdd,
  } = useQuickTracker(item);

  const countLabel = formatMangaMetaCount(item);
  const year = formatYear(item);
  const views = formatViews(item);
  const score = formatScore(item.score);
  const detailHref = `/detail/?type=${type}&id=${id}`;

  const isLandscape = variant === "landscape";

  const mediaFrameClass = isLandscape
    ? stretchLandscape
      ? "aspect-video md:aspect-auto md:flex-1 md:min-h-0"
      : "aspect-video"
    : "aspect-[3/4]";

  return (
    <article
      className={`group relative flex flex-col min-h-0 rounded-xl overflow-hidden border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-border-hover shadow-sm hover:shadow-md select-none ${slotClass}`}
    >
      <div className={`relative w-full overflow-hidden bg-bg ${mediaFrameClass}`}>
        <Link
          href={detailHref}
          scroll={true}
          className={`block h-full w-full cursor-pointer ${isLandscape && stretchLandscape ? "md:absolute md:inset-0" : ""
            }`}
        >
          <BentoCardMedia item={item} title={title} variant={variant} />

          <div className="absolute top-2 inset-x-2 z-10 flex items-center justify-between pointer-events-none">
            <RatingBadge score={score} />
            <div className="inline-flex items-center rounded-md bg-bg border border-border px-2 py-0.5 text-[11px] font-bold text-text shadow-md">
              <span>{formatBadge}</span>
            </div>
          </div>
        </Link>

        {/* Tombol "+" Tracker biru muncul saat kursor mengarah ke card (desktop), selalu tampil di mobile */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          title={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          disabled={isSubmitting}
          className={[
            "absolute bottom-2 right-2 z-10 before:content-[''] before:absolute before:-inset-2 md:before:-inset-1",
            "flex h-8 w-8 sm:h-[30px] sm:w-[30px] items-center justify-center rounded-md",
            "bg-primary hover:bg-primary-hover active:scale-95",
            "text-primary-foreground border border-border/30 shadow-sm",
            "transition-all duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer",
            isSubmitting ? "opacity-80 cursor-wait !translate-y-0 !opacity-100" : "",
            "translate-y-0 opacity-100 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100",
          ].join(" ")}
        >
          {isSubmitting ? (
            <Loader2 size={14} strokeWidth={2.5} className="animate-spin" />
          ) : isTracked ? (
            <Check size={14} strokeWidth={2.75} />
          ) : (
            <Plus size={14} strokeWidth={2.75} />
          )}
        </button>
      </div>

      {/* Footer seragam di seluruh kartu & halaman agar tinggi proporsi tiap slide konsisten */}
      <Link
        href={detailHref}
        scroll={true}
        className="p-2.5 sm:p-3 bg-surface border-t border-border flex flex-col justify-center shrink-0 gap-1 min-w-0 cursor-pointer"
      >
        <h3
          title={title}
          className="text-xs sm:text-[13px] font-bold text-text line-clamp-1 group-hover:text-primary-text transition-colors leading-snug tracking-tight"
        >
          {title}
        </h3>

        <div className="flex items-center justify-between text-[11px] text-text-2 font-medium">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-semibold text-text/90">{countLabel}</span>
            {year && (
              <>
                <span aria-hidden="true" className="text-text-3 text-[9px]">•</span>
                <span>{year}</span>
              </>
            )}
          </div>
          {views && (
            <div className="flex items-center gap-1 text-[11px] text-text-2 shrink-0 pl-1">
              <Eye size={11} aria-hidden="true" className="text-text-3" />
              <span className="tabular-nums font-mono">{views}</span>
            </div>
          )}
        </div>
      </Link>
    </article>
  );
}

function BentoPageGrid({ items, pattern, slideKey }) {
  const hasCompleteGrid = items.length === ITEMS_PER_PAGE;
  const resolvedSlots = items.map((_, idx) =>
    hasCompleteGrid ? pattern[idx] : getPartialSlotConfig(pattern, idx, items.length)
  );
  const hasLandscapeCards = resolvedSlots.some((entry) => entry.variant === "landscape");

  return (
    <div
      data-peek-slide
      className={`${PEEK_SLIDE_WIDTH_CLASS} grid grid-cols-2 ${hasLandscapeCards ? "sm:grid-cols-2" : "sm:grid-cols-3"
        } md:grid-cols-4 lg:grid-cols-6 ${hasCompleteGrid ? "md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]" : ""
        } gap-3 sm:gap-3.5 md:h-full`}
    >
      {items.map((item, idx) => {
        const slotConfig = resolvedSlots[idx];

        return (
          <MangaBentoCard
            key={`${slideKey}-${item.id}-${idx}`}
            item={item}
            slotClass={slotConfig.slotClass}
            variant={slotConfig.variant}
            stretchLandscape={hasCompleteGrid}
          />
        );
      })}
    </div>
  );
}

function BentoSkeleton() {
  return (
    <div className="flex items-start md:items-stretch gap-3.5 sm:gap-4 overflow-hidden pb-2 pt-1 px-1">
      {[0, 1].map((slideIdx) => (
        <div
          key={`manga-bento-skeleton-slide-${slideIdx}`}
          className={`${PEEK_SLIDE_WIDTH_CLASS} grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-6 lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-3.5 md:h-full`}
        >
          {BENTO_PAGE_LAYOUTS[slideIdx].map((entry, idx) => (
            <div
              key={`manga-bento-skeleton-${slideIdx}-${idx}`}
              className={`flex flex-col min-h-0 overflow-hidden rounded-xl border border-border bg-surface animate-pulse ${entry.slotClass}`}
            >
              <div
                className={`w-full bg-surface-2 ${entry.variant === "landscape"
                  ? "aspect-video md:aspect-auto md:flex-1 md:min-h-0"
                  : "aspect-[3/4]"
                  }`}
              />
              <div className="p-2.5 sm:p-3 space-y-2 border-t border-border">
                <div className="h-3.5 w-4/5 rounded bg-surface-2" />
                <div className="h-3 w-1/2 rounded bg-surface-2/70" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Section Bento Grid "Manga Populer" khusus format Manga (tanpa Manhwa) di Beranda.
 * Memakai horizontal smooth slider dengan kartu halaman berikutnya sedikit menyempil di tepi dan berhenti mentok di ujung.
 */
export default function HomeMangaShowcase({
  title = "Manga Populer",
  exploreHref = "/explore/?type=manga&sort=popularity",
  items = [],
  isLoading = false,
}) {
  const pages = useMemo(() => buildMangaShowcasePages(items), [items]);

  if (!isLoading && pages.length === 0) {
    return null;
  }

  return (
    <section aria-label={title} className="space-y-4">
      <HomeSectionHeader title={title} href={exploreHref} />

      <HomePeekSlider
        sectionTitle={title}
        slideCount={pages.length}
        isLoading={isLoading}
        skeleton={<BentoSkeleton />}
        alignClass="items-start md:items-stretch"
      >
        {pages.map((pageItems, pageIdx) => {
          const pattern = BENTO_PAGE_LAYOUTS[pageIdx % BENTO_PAGE_LAYOUTS.length];
          return (
            <BentoPageGrid
              key={`manga-bento-slide-${pageIdx}`}
              items={pageItems}
              pattern={pattern}
              slideKey={`slide-${pageIdx}`}
            />
          );
        })}
      </HomePeekSlider>
    </section>
  );
}
