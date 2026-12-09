"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Loader2,
} from "lucide-react";
import RatingBadge from "@/components/ui/RatingBadge";
import useQuickTracker from "@/hooks/useQuickTracker";

const NAV_ARROW_BASE =
  "hidden sm:flex absolute top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text shadow-xl backdrop-blur-md transition-all";
const NAV_ARROW_ENABLED =
  "hover:text-primary-foreground hover:bg-primary hover:border-primary cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95";
const NAV_ARROW_DISABLED = "opacity-30 cursor-not-allowed pointer-events-none";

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

function getFooterMetaParts(item, formatBadge) {
  const countLabel =
    item.episodes > 0
      ? `${item.episodes} Eps`
      : item.chapters > 0
        ? `${item.chapters} Ch`
        : null;

  return {
    primaryLabel:
      countLabel || formatBadge || (item.type === "manga" ? "Manga" : "TV"),
    yearStr: item.year ? String(item.year) : null,
  };
}

function RelatedSeriesCard({ item }) {
  const [imgError, setImgError] = useState(false);
  const {
    type,
    id,
    title,
    formatBadge,
    isTracked,
    isSubmitting,
    handleQuickAdd,
  } = useQuickTracker(item);

  const hasValidScore = typeof item.score === "number" && item.score > 0;
  const detailHref = `/detail/?type=${type}&id=${id}`;
  const { primaryLabel, yearStr } = getFooterMetaParts(item, formatBadge);

  return (
    <article
      data-related-card
      className="group relative flex flex-col w-[calc((100%-16px)/3.18)] min-w-[92px] sm:w-[164px] md:w-[176px] shrink-0 snap-start rounded-lg sm:rounded-xl overflow-hidden border border-border bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-border-hover shadow-sm hover:shadow-md select-none"
    >
      {/* Poster 3:4 */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-bg">
        <Link href={detailHref} scroll={true} className="block h-full w-full cursor-pointer">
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
            <div className="flex h-full w-full items-center justify-center bg-surface-2">
              <span className="text-2xl sm:text-3xl font-black text-text/80 font-heading">
                {getTitleInitials(title)}
              </span>
            </div>
          )}

          {/* Badge Atas: Rating Kuning (bila ada) & Format */}
          <div className="absolute top-1.5 inset-x-1.5 sm:top-2 sm:inset-x-2 z-10 flex items-center justify-between gap-1 pointer-events-none">
            {hasValidScore ? (
              <RatingBadge
                score={item.score}
                className="px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[11px] rounded sm:rounded-md"
              />
            ) : (
              <span />
            )}
            <div className="inline-flex max-w-[54%] sm:max-w-[58%] items-center rounded sm:rounded-[4px] bg-bg/95 border border-border px-1 sm:px-2 py-0.5 text-[8px] sm:text-[11px] font-bold text-text shadow-md">
              <span className="truncate">{formatBadge}</span>
            </div>
          </div>
        </Link>

        {/* Tombol Quick-Add Tracker biru (#2FA3D0): slide-up saat hover desktop, selalu tampil di mobile */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          title={isTracked ? "Sudah di Tracker" : "Tambah ke Tracker"}
          disabled={isSubmitting}
          className={[
            "absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 z-10",
            "flex h-6 w-6 sm:h-[30px] sm:w-[30px] items-center justify-center rounded-md",
            "bg-[#2FA3D0] hover:bg-[#258BB3] active:bg-[#1E7598] active:scale-95",
            "text-primary-foreground border border-[#d4e4ed]/20 shadow-md shadow-black/25",
            "transition-all duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer",
            isSubmitting ? "opacity-80 cursor-wait !translate-y-0 !opacity-100" : "",
            "translate-y-0 opacity-100 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100",
          ].join(" ")}
        >
          {isSubmitting ? (
            <Loader2 size={12} strokeWidth={2.5} className="animate-spin sm:h-3.5 sm:w-3.5" />
          ) : isTracked ? (
            <Check size={12} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
          ) : (
            <Plus size={12} strokeWidth={2.75} className="sm:h-3.5 sm:w-3.5" />
          )}
        </button>
      </div>

      {/* Footer Kartu: Judul & Metadata Ringkas */}
      <Link
        href={detailHref}
        scroll={true}
        className="p-1.5 sm:p-3 bg-surface border-t border-border flex flex-col justify-between flex-1 gap-1 sm:gap-1.5 min-w-0 cursor-pointer"
      >
        <h3
          title={title}
          className="text-[11px] sm:text-[13px] font-bold text-text line-clamp-2 sm:line-clamp-1 min-h-[2.75em] sm:min-h-0 group-hover:text-[#2FA3D0] transition-colors leading-snug tracking-tight"
        >
          {title}
        </h3>

        <div className="flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[11px] text-text-2 font-medium pt-0.5 truncate">
          <span className="font-semibold text-text/90 truncate">{primaryLabel}</span>
          {yearStr && (
            <>
              <span className="hidden sm:inline text-text-3 text-[9px]">•</span>
              <span className="hidden sm:inline">{yearStr}</span>
            </>
          )}
        </div>
      </Link>
    </article>
  );
}

/**
 * Section "Seri Terkait" full-width pada halaman detail Anime/Manga:
 * Menampilkan sekuel, prekuel, side story, spin-off, dan adaptasi lintas media (Anime ↔ Manga)
 * dalam slider kartu poster horizontal 3:4 selaras Beranda.
 */
export default function DetailRelatedSlider({
  relations = [],
  currentType = "anime",
  currentId = null,
}) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const validRelations = useMemo(() => {
    const selfType = currentType === "manga" ? "manga" : "anime";
    const selfId = Number(currentId);
    return (Array.isArray(relations) ? relations : []).filter((rel) => {
      if (!rel || !rel.malId || !rel.title) return false;
      if (selfId && Number(rel.malId) === selfId && rel.type === selfType) {
        return false;
      }
      return true;
    });
  }, [relations, currentType, currentId]);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll > 4 && el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateScrollState);
    const el = scrollRef.current;
    let observer = null;

    if (el && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
    }
    window.addEventListener("resize", updateScrollState);

    return () => {
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, validRelations.length]);

  if (validRelations.length === 0) {
    return null;
  }

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;

    const firstCard = el.querySelector("[data-related-card]");
    const computedGap = parseFloat(
      window.getComputedStyle(el).columnGap || window.getComputedStyle(el).gap || "14"
    );
    const cardStep = firstCard
      ? firstCard.getBoundingClientRect().width + (Number.isFinite(computedGap) ? computedGap : 14)
      : 190;
    const cardsPerStep = Math.max(1, Math.floor((el.clientWidth - 40) / cardStep));
    const step = cardStep * cardsPerStep;

    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  const hasOverflow = canScrollLeft || canScrollRight;
  const navButtons = [
    {
      dir: "left",
      enabled: canScrollLeft,
      posClass: "left-1 sm:-left-4 lg:-left-5",
      label: "Geser Seri Terkait ke kiri",
      Icon: ChevronLeft,
    },
    {
      dir: "right",
      enabled: canScrollRight,
      posClass: "right-1 sm:-right-4 lg:-right-5",
      label: "Geser Seri Terkait ke kanan",
      Icon: ChevronRight,
    },
  ];

  return (
    <section aria-label="Seri Terkait" className="w-full min-w-0 pt-2 space-y-3 sm:space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-base sm:text-xl font-black tracking-tight text-text font-heading select-none">
          Seri Terkait
        </h2>
        <span className="text-xs sm:text-base font-bold text-text-2 tabular-nums select-none">
          {validRelations.length}
        </span>
      </div>

      <div className="relative w-full min-w-0 group/related-slider">
        {hasOverflow &&
          navButtons.map(({ dir, enabled, posClass, label, Icon }) => (
            <button
              key={dir}
              type="button"
              onClick={() => handleScroll(dir)}
              disabled={!enabled}
              aria-disabled={!enabled}
              aria-label={label}
              className={`${NAV_ARROW_BASE} ${posClass} ${enabled ? NAV_ARROW_ENABLED : NAV_ARROW_DISABLED
                }`}
            >
              <Icon size={18} />
            </button>
          ))}

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex items-stretch gap-2 sm:gap-3.5 overflow-x-auto scroll-smooth pb-2 pt-1 scrollbar-none snap-x snap-mandatory -mx-3 px-3 sm:mx-0 sm:px-1 scroll-pl-3 sm:scroll-pl-1"
        >
          {validRelations.map((item) => (
            <RelatedSeriesCard
              key={`${item.type}-${item.malId}-${item.relationType}`}
              item={item}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
