"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIVE_CLASSES = {
  primary: "bg-primary text-primary-foreground shadow-sm border border-primary",
  accent: "bg-accent text-accent-foreground shadow-sm border border-accent",
  secondary: "bg-secondary text-secondary-foreground shadow-sm border border-secondary",
};

const SIZE_CLASSES = {
  sm: {
    container: "space-y-3 pt-4 pb-0.5",
    row: "gap-1 sm:gap-1.5",
    navButton: "h-7 w-7 sm:h-8 sm:w-8 rounded-[4px]",
    pageButton: "h-7 min-w-7 px-1.5 sm:h-8 sm:min-w-8 sm:px-2 rounded-[4px]",
    pageText: "text-[11px] sm:text-xs",
    icon: 14,
    iconClass: "h-3.5 w-3.5",
  },
  md: {
    container: "space-y-3 pt-6 pb-2",
    row: "gap-1 sm:gap-2",
    navButton: "h-7 w-7 sm:h-10 sm:w-10 rounded-[4px]",
    pageButton: "h-7 min-w-7 px-1.5 sm:h-10 sm:min-w-10 sm:px-2.5 rounded-[4px]",
    pageText: "text-[11px] sm:text-sm",
    icon: 16,
    iconClass: "h-3.5 w-3.5 sm:h-4 sm:w-4",
  },
};

const WINDOW_SIZE = 4;
const WINDOW_STEP = 3;

function computeBaseWindowStart(
  page,
  totalPages,
  windowStep = WINDOW_STEP
) {
  const safePage = Math.max(1, Number(page) || 1);
  if (
    totalPages > 1 &&
    safePage === totalPages &&
    (safePage - 1) % windowStep === 0
  ) {
    return Math.max(1, safePage - windowStep);
  }
  return 1 + Math.floor((safePage - 1) / windowStep) * windowStep;
}

function resolveNextWindowStart(
  prevStart,
  prevPage,
  nextPage,
  totalPages,
  windowSize = WINDOW_SIZE,
  windowStep = WINDOW_STEP
) {
  if (totalPages <= windowSize) return 1;

  if (nextPage === prevPage) {
    if (
      prevStart < 1 ||
      prevStart > totalPages ||
      nextPage < prevStart ||
      nextPage > prevStart + windowStep
    ) {
      return computeBaseWindowStart(nextPage, totalPages, windowStep);
    }
    return prevStart;
  }

  // Maju: saat mencapai ujung kanan blok dan masih ada halaman sesudahnya, geser blok ke kanan
  if (nextPage > prevPage) {
    if (nextPage === prevStart + windowStep && nextPage < totalPages) {
      return nextPage;
    }
    if (nextPage >= prevStart && nextPage <= prevStart + windowStep) {
      return prevStart;
    }
    return computeBaseWindowStart(nextPage, totalPages, windowStep);
  }

  // Mundur: saat kembali ke ujung kiri blok, geser balik ke blok sebelumnya
  if (nextPage === prevStart && prevStart > 1) {
    return Math.max(1, prevStart - windowStep);
  }
  if (nextPage >= prevStart && nextPage <= prevStart + windowStep) {
    return prevStart;
  }
  return computeBaseWindowStart(nextPage, totalPages, windowStep);
}

/**
 * Shared sliding window pagination aligned with the Mojiji design system.
 */
export default function Pagination({
  currentPage,
  totalPages = 1,
  onPageChange,
  activeColor = "accent",
  size = "md",
  rounded = "box",
  totalItems,
  itemsPerPage,
  itemLabel = "koleksi",
  summaryPosition = "top",
  maxVisiblePages = WINDOW_SIZE,
  showFirstLast = true,
  ariaLabel = "Navigasi Halaman",
  className,
}) {
  const safeCurrentPage = Math.max(1, Number(currentPage) || 1);
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const windowSize = Math.max(2, Number(maxVisiblePages) || WINDOW_SIZE);
  const windowStep = Math.max(1, windowSize - 1);

  const [windowState, setWindowState] = useState(() => ({
    page: safeCurrentPage,
    total: safeTotalPages,
    windowSize,
    startPage: computeBaseWindowStart(safeCurrentPage, safeTotalPages, windowStep),
  }));

  const resolvedStartPage =
    windowState.page === safeCurrentPage &&
      windowState.total === safeTotalPages &&
      windowState.windowSize === windowSize
      ? windowState.startPage
      : resolveNextWindowStart(
        windowState.startPage,
        windowState.page,
        safeCurrentPage,
        safeTotalPages,
        windowSize,
        windowStep
      );

  if (
    windowState.page !== safeCurrentPage ||
    windowState.total !== safeTotalPages ||
    windowState.windowSize !== windowSize
  ) {
    setWindowState({
      page: safeCurrentPage,
      total: safeTotalPages,
      windowSize,
      startPage: resolvedStartPage,
    });
  }

  if (safeTotalPages <= 1) return null;

  const endPage = Math.min(resolvedStartPage + windowSize - 1, safeTotalPages);
  const pages = [];
  for (let i = resolvedStartPage; i <= endPage; i++) {
    pages.push(i);
  }

  const hasSummary =
    typeof totalItems === "number" &&
    typeof itemsPerPage === "number" &&
    totalItems > 0 &&
    itemsPerPage > 0;
  const startItem = hasSummary ? (safeCurrentPage - 1) * itemsPerPage + 1 : 0;
  const endItem = hasSummary ? Math.min(safeCurrentPage * itemsPerPage, totalItems) : 0;

  const sizeConfig = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const roundedClass =
    rounded === "lg"
      ? "rounded-lg"
      : rounded === "md"
        ? "rounded-md"
        : rounded === "xl"
          ? "rounded-xl"
          : rounded === "full"
            ? "rounded-full"
            : "rounded-[4px]";
  const baseButtonClass =
    "flex items-center justify-center border border-border bg-surface text-text-2 transition-all hover:bg-surface-2 hover:text-text hover:border-border-hover active:scale-95 disabled:opacity-25 disabled:pointer-events-none cursor-pointer shadow-sm";
  const navButtonClass = cn(baseButtonClass, sizeConfig.navButton, roundedClass);
  const activeClass = ACTIVE_CLASSES[activeColor] || ACTIVE_CLASSES.accent;

  const summaryElement = hasSummary ? (
    <p className="text-center text-xs font-medium text-text-2">
      Menampilkan{" "}
      <span className="font-semibold text-text tabular-nums">
        {startItem}–{endItem}
      </span>{" "}
      dari{" "}
      <span className="font-semibold text-text tabular-nums">
        {totalItems}
      </span>{" "}
      {itemLabel}
    </p>
  ) : null;

  return (
    <div className={cn(sizeConfig.container, className)}>
      {summaryPosition === "top" && summaryElement}

      <div
        className={cn("flex flex-wrap items-center justify-center", sizeConfig.row)}
        aria-label={ariaLabel}
      >
        {showFirstLast && (
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={safeCurrentPage <= 1}
            aria-label="Halaman Pertama"
            title="Halaman Pertama"
            className={navButtonClass}
          >
            <ChevronsLeft size={sizeConfig.icon} strokeWidth={2.5} className={sizeConfig.iconClass} />
          </button>
        )}

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          aria-label="Halaman Sebelumnya"
          title="Halaman Sebelumnya"
          className={navButtonClass}
        >
          <ChevronLeft size={sizeConfig.icon} strokeWidth={2.5} className={sizeConfig.iconClass} />
        </button>

        {pages.map((p) => {
          const isActive = p === safeCurrentPage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center justify-center font-bold transition-all active:scale-95 cursor-pointer tabular-nums",
                sizeConfig.pageButton,
                sizeConfig.pageText,
                roundedClass,
                isActive
                  ? activeClass
                  : "border border-border bg-surface text-text-2 hover:bg-surface-2 hover:text-text hover:border-border-hover shadow-sm"
              )}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= safeTotalPages}
          aria-label="Halaman Selanjutnya"
          title="Halaman Selanjutnya"
          className={navButtonClass}
        >
          <ChevronRight size={sizeConfig.icon} strokeWidth={2.5} className={sizeConfig.iconClass} />
        </button>

        {showFirstLast && (
          <button
            type="button"
            onClick={() => onPageChange(safeTotalPages)}
            disabled={safeCurrentPage >= safeTotalPages}
            aria-label="Halaman Terakhir"
            title="Halaman Terakhir"
            className={navButtonClass}
          >
            <ChevronsRight size={sizeConfig.icon} strokeWidth={2.5} className={sizeConfig.iconClass} />
          </button>
        )}
      </div>

      {summaryPosition === "bottom" && summaryElement}
    </div>
  );
}

