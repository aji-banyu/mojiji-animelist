"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CatalogCard from "@/components/CatalogCard";
import HomeSectionHeader from "@/components/home/HomeSectionHeader";

/**
 * Horizontal catalog slider section with scroll arrows and right-aligned "Lihat semua".
 */
export default function HomeSectionSlider({
  title,
  sectionId = "",
  sortBy = "popularity",
  cardLayout = "portrait",
  exploreHref: customExploreHref,
  items = [],
  isLoading = false,
}) {
  const scrollRef = useRef(null);
  const resolvedSectionId =
    sectionId ||
    String(title || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const isLandscape = cardLayout === "landscape";
  const cardSizeClass = isLandscape
    ? "w-[56vw] max-w-[206px] sm:max-w-none sm:w-[272px] md:w-[288px]"
    : "w-[calc((100%-16px)/3.18)] min-w-[92px] sm:w-40 md:w-[176px]";
  const mediaAspectClass = isLandscape ? "aspect-video" : "aspect-[3/4]";

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const distance = isLandscape ? 590 : 520;
      const scrollAmount = direction === "left" ? -distance : distance;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const exploreHref =
    customExploreHref ||
    (sortBy && sortBy !== "popularity" ? `/explore/?sort=${sortBy}` : "/explore/");

  return (
    <section data-home-section={resolvedSectionId} className="space-y-3 sm:space-y-4">
      <HomeSectionHeader
        title={title}
        href={exploreHref}
        sectionId={resolvedSectionId}
      />

      <div className="relative group/slider">
        <button
          type="button"
          onClick={() => handleScroll("left")}
          aria-label={`Geser ${title} ke kiri`}
          className="hidden sm:flex absolute left-1 sm:-left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text hover:text-primary-foreground hover:bg-primary hover:border-primary shadow-xl backdrop-blur-md transition-all cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95"
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"
          onClick={() => handleScroll("right")}
          aria-label={`Geser ${title} ke kanan`}
          className="hidden sm:flex absolute right-1 sm:-right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text hover:text-primary-foreground hover:bg-primary hover:border-primary shadow-xl backdrop-blur-md transition-all cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95"
        >
          <ChevronRight size={18} />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-2 sm:gap-3.5 overflow-x-auto scroll-smooth pb-2.5 sm:pb-3 pt-1 scrollbar-none snap-x snap-mandatory -mx-3 px-3 sm:mx-0 sm:px-1 scroll-pl-3 sm:scroll-pl-1"
        >
          {isLoading && items.length === 0
            ? [1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={`${title}-skeleton-${idx}`}
                className={`${cardSizeClass} shrink-0 snap-start overflow-hidden rounded-lg sm:rounded-xl border border-border bg-surface animate-pulse`}
              >
                <div className={`${mediaAspectClass} w-full bg-surface-2`} />
                <div className="p-1.5 sm:p-2.5 space-y-1.5 sm:space-y-2 border-t border-border">
                  <div className="h-3.5 w-4/5 rounded bg-surface-2" />
                  <div className="h-2.5 sm:h-3 w-1/2 rounded bg-surface-2/70" />
                </div>
              </div>
            ))
            : items.map((item) => (
              <CatalogCard
                key={`${title}-${item.type}-${item.id}`}
                item={item}
                variant={cardLayout}
                compactMobile
                className={`${cardSizeClass} shrink-0 snap-start`}
              />
            ))}
        </div>
      </div>
    </section>
  );
}

