"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const PEEK_SLIDE_WIDTH_CLASS =
  "w-[calc(100%-24px)] sm:w-[calc(100%-48px)] lg:w-[calc(100%-64px)] shrink-0 snap-start";

const NAV_ARROW_BASE =
  "hidden sm:flex absolute top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text shadow-xl backdrop-blur-md transition-all";
const NAV_ARROW_ENABLED =
  "hover:text-primary-foreground hover:bg-primary hover:border-primary cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95";
const NAV_ARROW_DISABLED = "opacity-30 cursor-not-allowed pointer-events-none";

/**
 * Track slider horizontal seragam dengan slide berikutnya sedikit menyempil di tepi
 * serta tombol panah < > tetap yang berhenti mentok di halaman awal & akhir.
 */
export default function HomePeekSlider({
  sectionTitle,
  slideCount = 0,
  isLoading = false,
  skeleton = null,
  alignClass = "items-stretch",
  children,
}) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      setActiveSlide(0);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll > 4 && el.scrollLeft < maxScroll - 4);

    const slides = Array.from(el.querySelectorAll("[data-peek-slide]"));
    if (slides.length > 0) {
      const baseOffset = slides[0].offsetLeft;
      let closestIdx = 0;
      let closestDist = Infinity;
      slides.forEach((slide, idx) => {
        const dist = Math.abs(slide.offsetLeft - baseOffset - el.scrollLeft);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      setActiveSlide(closestIdx);
    }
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
  }, [updateScrollState, slideCount, isLoading]);

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;

    const firstSlide = el.querySelector("[data-peek-slide]");
    const computedGap = parseFloat(
      window.getComputedStyle(el).columnGap || window.getComputedStyle(el).gap || "16"
    );
    const step = firstSlide
      ? firstSlide.getBoundingClientRect().width + (Number.isFinite(computedGap) ? computedGap : 16)
      : Math.max(300, el.clientWidth * 0.9);

    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  const scrollToSlide = (targetIdx) => {
    const el = scrollRef.current;
    if (!el) return;
    const slides = Array.from(el.querySelectorAll("[data-peek-slide]"));
    const target = slides[targetIdx];
    if (!target) return;
    const baseOffset = slides[0]?.offsetLeft || 0;
    el.scrollTo({
      left: Math.max(0, target.offsetLeft - baseOffset),
      behavior: "smooth",
    });
  };

  const navButtons = [
    {
      dir: "left",
      enabled: canScrollLeft,
      posClass: "left-1 sm:-left-4 lg:-left-5",
      label: `Geser ${sectionTitle} ke kiri`,
      Icon: ChevronLeft,
    },
    {
      dir: "right",
      enabled: canScrollRight,
      posClass: "right-1 sm:-right-4 lg:-right-5",
      label: `Geser ${sectionTitle} ke kanan`,
      Icon: ChevronRight,
    },
  ];

  return (
    <div className="relative group/peek-slider">
      {slideCount > 1 &&
        navButtons.map(({ dir, enabled, posClass, label, Icon }) => (
          <button
            key={dir}
            type="button"
            onClick={() => handleScroll(dir)}
            disabled={!enabled}
            aria-disabled={!enabled}
            aria-label={label}
            className={`${NAV_ARROW_BASE} ${posClass} ${
              enabled ? NAV_ARROW_ENABLED : NAV_ARROW_DISABLED
            }`}
          >
            <Icon size={18} />
          </button>
        ))}

      {isLoading && slideCount === 0 ? (
        skeleton
      ) : (
        <>
          <div
            ref={scrollRef}
            onScroll={updateScrollState}
            className={`flex ${alignClass} gap-2.5 sm:gap-4 overflow-x-auto scroll-smooth pb-2 pt-1 scrollbar-none snap-x snap-mandatory -mx-3 px-3 sm:mx-0 sm:px-1 scroll-pl-3 sm:scroll-pl-1`}
          >
            {children}
          </div>

          {slideCount > 1 && (
            <div className="sm:hidden mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => scrollToSlide(Math.max(0, activeSlide - 1))}
                disabled={!canScrollLeft}
                aria-label={`Geser ${sectionTitle} ke kiri`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text transition-colors hover:bg-surface-2 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>

              <div
                className="flex items-center justify-center gap-1.5"
                role="tablist"
                aria-label={`Halaman ${sectionTitle}`}
              >
                {Array.from({ length: slideCount }, (_, idx) => {
                  const active = idx === activeSlide;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Halaman ${idx + 1} dari ${slideCount}`}
                      onClick={() => scrollToSlide(idx)}
                      className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                        active ? "w-5 bg-primary" : "w-1.5 bg-border hover:bg-border-hover"
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => scrollToSlide(Math.min(slideCount - 1, activeSlide + 1))}
                disabled={!canScrollRight}
                aria-label={`Geser ${sectionTitle} ke kanan`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text transition-colors hover:bg-surface-2 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
