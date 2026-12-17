"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import HomePeekSlider, { PEEK_SLIDE_WIDTH_CLASS } from "@/components/home/HomePeekSlider";
import HomeSectionHeader from "@/components/home/HomeSectionHeader";
import RatingBadge from "@/components/ui/RatingBadge";
import Tag from "@/components/ui/Tag";
import useQuickTracker from "@/hooks/useQuickTracker";

const ITEMS_PER_SLIDE_MOBILE = 4;
const ITEMS_PER_SLIDE = 9;
const MAX_SLIDES = 3;
const MAX_LEADERBOARD_ITEMS = ITEMS_PER_SLIDE * MAX_SLIDES;

function getTitleInitials(title = "") {
  if (!title) return "MJ";
  const clean = title.replace(/[^\w\s]/gi, " ").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

function LeaderboardRowCard({ item, rank, className = "" }) {
  const [imgError, setImgError] = useState(false);
  const [backdropError, setBackdropError] = useState(false);
  const {
    type,
    id,
    title,
    formatBadge,
    isTracked,
    isSubmitting,
    handleQuickAdd,
  } = useQuickTracker(item);

  const detailHref = `/detail/?type=${type}&id=${id}`;
  const genres = Array.isArray(item.genres) ? item.genres.slice(0, 2) : [];
  const backdropUrl = item.bannerImage || item.image || "";

  return (
    <div
      className={`group relative flex items-center gap-2 sm:gap-3 overflow-hidden rounded-lg sm:rounded-xl border border-[#2a2e39] dark:border-border bg-[#12141a] p-2 sm:p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2FA3D0]/50 shadow-sm hover:shadow-md select-none min-h-[70px] sm:min-h-[78px] md:min-h-0 md:h-full ${className}`}
    >
      {/* Lapisan Latar Banner + Gradasi Hitam Sinematik */}
      {!backdropError && backdropUrl && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={backdropUrl}
          alt=""
          aria-hidden="true"
          onError={() => setBackdropError(true)}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50 transition-all duration-300 group-hover:scale-105 group-hover:opacity-65 select-none"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0d12]/95 via-[#0b0d12]/80 to-[#0b0d12]/35"
      />

      {/* Nomor Peringkat Polos Tanpa Box */}
      <span
        className="relative z-10 w-5 sm:w-8 shrink-0 text-center text-[11px] sm:text-[15px] font-black text-[#d4e4ed]/85 group-hover:text-[#e6f0f5] tabular-nums transition-colors text-shadow-backdrop"
        aria-label={`Peringkat ${rank}`}
      >
        #{rank}
      </span>

      {/* Poster Thumbnail */}
      <Link
        href={detailHref}
        scroll={true}
        className="relative z-10 aspect-[3/4] w-10 sm:w-[58px] shrink-0 overflow-hidden rounded-md sm:rounded-lg border border-[#d4e4ed]/15 bg-[#1c1d22] shadow-md cursor-pointer"
      >
        {!imgError && item.image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={item.image}
            alt={title}
            onError={() => setImgError(true)}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 select-none"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#1c1d22]">
            <span className="text-[11px] sm:text-xs font-black text-[#d4e4ed]/80 font-heading">
              {getTitleInitials(title)}
            </span>
          </div>
        )}
      </Link>

      {/* Info Ringkas: Judul, Skor + Tipe/Tahun, Genre */}
      <Link
        href={detailHref}
        scroll={true}
        className="relative z-10 flex-1 min-w-0 space-y-1 sm:space-y-1.5 cursor-pointer"
      >
        <h3
          title={title}
          className="text-xs sm:text-[13px] font-bold text-[#e6f0f5] line-clamp-1 group-hover:text-[#2FA3D0] transition-colors leading-snug tracking-tight text-shadow-backdrop"
        >
          {title}
        </h3>

        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <RatingBadge
            score={item.score}
            size="default"
            className="px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[11px] rounded sm:rounded-md [&>svg]:h-[9px] [&>svg]:w-[9px] sm:[&>svg]:h-2.5 sm:[&>svg]:w-2.5"
          />
          <span className="text-[10px] sm:text-[11px] font-medium text-[#d4e4ed]/80 truncate text-shadow-backdrop">
            {formatBadge}
            {item.year ? ` • ${item.year}` : ""}
          </span>
        </div>

        {genres.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 overflow-hidden">
            {genres.map((genre) => (
              <Tag
                key={genre}
                size="sm"
                className="shrink-0 px-1.5 py-0.5 sm:px-2 text-[9px] sm:text-[10px] leading-tight rounded sm:rounded-md bg-[#d4e4ed]/12 text-[#e6f0f5] border border-[#d4e4ed]/10 backdrop-blur-[2px]"
              >
                {genre}
              </Tag>
            ))}
          </div>
        )}
      </Link>

      {/* Tombol Quick-Add Tracker (#2FA3D0) */}
      <button
        type="button"
        onClick={handleQuickAdd}
        aria-label={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
        title={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
        disabled={isSubmitting}
        className={[
          "relative z-10 flex h-7 w-7 sm:h-[30px] sm:w-[30px] shrink-0 items-center justify-center rounded-md",
          "bg-[#2FA3D0] hover:bg-[#258BB3] active:bg-[#1E7598] active:scale-95",
          "text-primary-foreground border border-[#d4e4ed]/20 shadow-md",
          "transition-all duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer",
          isSubmitting ? "opacity-80 cursor-wait !translate-y-0 !opacity-100" : "",
          "translate-y-0 opacity-100 md:translate-y-1.5 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100",
        ].join(" ")}
      >
        {isSubmitting ? (
          <Loader2 size={13} strokeWidth={2.5} className="animate-spin sm:h-3.5 sm:w-3.5" />
        ) : isTracked ? (
          <Check size={13} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
        ) : (
          <Plus size={13} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
        )}
      </button>
    </div>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="flex items-stretch gap-2.5 sm:gap-4 overflow-hidden pb-2 pt-1 -mx-3 px-3 sm:mx-0 sm:px-1">
      {[0, 1].map((slideIdx) => (
        <div
          key={`top-rated-skeleton-slide-${slideIdx}`}
          className={`${PEEK_SLIDE_WIDTH_CLASS} grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5`}
        >
          {Array.from({ length: ITEMS_PER_SLIDE }, (_, idx) => (
            <div
              key={`top-rated-skeleton-${slideIdx}-${idx}`}
              className={`${idx >= ITEMS_PER_SLIDE_MOBILE ? "hidden md:flex" : "flex"} items-center gap-2 sm:gap-3 rounded-lg sm:rounded-xl border border-border bg-surface p-2 sm:p-3 animate-pulse ${idx === ITEMS_PER_SLIDE - 1 ? "md:col-span-2 lg:col-span-1" : ""
                }`}
            >
              <div className="h-6 w-5 sm:h-9 sm:w-8 shrink-0 rounded-md sm:rounded-lg bg-surface-2" />
              <div className="aspect-[3/4] w-10 sm:w-[58px] shrink-0 rounded-md sm:rounded-lg bg-surface-2" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-4/5 rounded bg-surface-2" />
                <div className="h-3 w-1/2 rounded bg-surface-2/80" />
                <div className="flex gap-1.5">
                  <div className="h-4 w-12 rounded bg-surface-2/70" />
                  <div className="h-4 w-14 rounded bg-surface-2/70" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Leaderboard Slider Grid 3x3 untuk section Top Rated di Beranda:
 * Bergeser halus tanpa pagination dengan slide berikutnya menyempil di tepi (hingga #27),
 * dan memadat menjadi 5 baris per slide pada mobile (< md) agar ringkas saat digulir.
 */
export default function HomeTopRatedLeaderboard({
  title = "Top Rated",
  items = [],
  isLoading = false,
}) {
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => setIsMobileViewport(mq.matches);
    syncViewport();
    mq.addEventListener("change", syncViewport);
    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  const perSlide = isMobileViewport ? ITEMS_PER_SLIDE_MOBILE : ITEMS_PER_SLIDE;

  const slides = useMemo(() => {
    const source = Array.isArray(items) ? items : [];
    const sorted = [...source]
      .sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0))
      .slice(0, MAX_LEADERBOARD_ITEMS);

    const chunks = [];
    for (let i = 0; i < sorted.length; i += perSlide) {
      chunks.push(sorted.slice(i, i + perSlide));
    }
    return chunks;
  }, [items, perSlide]);

  return (
    <section
      aria-label={title}
      data-home-section="top-rated"
      className="space-y-3 sm:space-y-4"
    >
      <HomeSectionHeader
        title={title}
        href="/explore/?sort=best"
        sectionId="top-rated"
      />

      <HomePeekSlider
        sectionTitle={title}
        slideCount={slides.length}
        isLoading={isLoading}
        skeleton={<LeaderboardSkeleton />}
        alignClass={isMobileViewport ? "items-start" : "items-stretch"}
      >
        {slides.map((slideItems, slideIdx) => (
          <div
            key={`top-rated-slide-${slideIdx}`}
            data-peek-slide
            className={`${PEEK_SLIDE_WIDTH_CLASS} grid grid-cols-1 content-start md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2.5 sm:gap-3.5 ${isMobileViewport ? "" : "h-full"}`}
          >
            {slideItems.map((item, idx) => {
              const rank = slideIdx * perSlide + idx + 1;
              const spanFixClass =
                !isMobileViewport &&
                slideItems.length === ITEMS_PER_SLIDE &&
                idx === ITEMS_PER_SLIDE - 1
                  ? "md:col-span-2 lg:col-span-1"
                  : "";

              return (
                <LeaderboardRowCard
                  key={`top-rated-${item.type}-${item.id}-${rank}`}
                  item={item}
                  rank={rank}
                  className={spanFixClass}
                />
              );
            })}
          </div>
        ))}
      </HomePeekSlider>
    </section>
  );
}
