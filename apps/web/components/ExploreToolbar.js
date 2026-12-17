"use client";

import { useState, useRef, useEffect } from "react";
import {
  Search,
  X,
  Loader2,
  ChevronDown,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import SearchInput from "@/components/ui/SearchInput";
import { cn } from "@/lib/utils";

function ActiveBadgeChip({
  icon,
  label,
  value,
  quoted = true,
  onClear,
  clearLabel,
}) {
  return (
    <div className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-md sm:rounded-lg bg-secondary px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-secondary-foreground shadow-sm">
      {icon}
      <span className="truncate">
        {label}:{" "}
        <strong className="font-bold">
          {quoted ? `"${value}"` : value}
        </strong>
      </span>
      <button
        type="button"
        onClick={onClear}
        aria-label={clearLabel}
        title={clearLabel}
        className="ml-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-black/15 hover:bg-black/25 dark:bg-white/15 dark:hover:bg-white/25 transition-colors cursor-pointer"
      >
        <X size={11} strokeWidth={2.5} />
      </button>
    </div>
  );
}

/**
 * Reusable search bar, mobile filter trigger, sort dropdown, and active search banner for Explore.
 */
export default function ExploreToolbar({
  headerContent = null,
  leftMeta = null,
  searchInput = "",
  appliedSearchQuery = "",
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  sourceFilter = "",
  onClearSource,
  selectedGenres = [],
  onRemoveGenre,
  selectedFormat = "Semua",
  onClearFormat,
  onResetFilters,
  sortBy,
  sortOptions = [],
  onSortChange,
  activeFilterCount = 0,
  onOpenMobileSidebar,
  isLoading = false,
}) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  // Tutup sort dropdown saat klik di luar area menu atau tekan Escape
  useEffect(() => {
    if (!sortOpen) return;

    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSortOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen]);

  const activeSortLabel =
    sortOptions.find((s) => s.value === sortBy)?.label || "Urutkan";

  const activeChips = [];
  if (appliedSearchQuery.trim()) {
    activeChips.push({
      key: "search",
      icon: isLoading ? (
        <Loader2 size={13} className="shrink-0 animate-spin opacity-90" />
      ) : (
        <Search size={13} className="shrink-0 opacity-90" />
      ),
      label: "Hasil",
      value: appliedSearchQuery,
      quoted: true,
      onClear: onClearSearch,
      clearLabel: "Hapus pencarian",
    });
  }
  if (sourceFilter.trim()) {
    activeChips.push({
      key: "source",
      icon: null,
      label: "Source",
      value: sourceFilter,
      quoted: true,
      onClear: onClearSource,
      clearLabel: "Hapus filter source",
    });
  }
  if (selectedFormat && selectedFormat !== "Semua") {
    activeChips.push({
      key: "format",
      icon: null,
      label: "Format",
      value: selectedFormat,
      quoted: false,
      onClear: onClearFormat,
      clearLabel: "Hapus filter format",
    });
  }
  selectedGenres.forEach((genre) => {
    activeChips.push({
      key: `genre-${genre}`,
      icon: null,
      label: "Genre",
      value: genre,
      quoted: false,
      onClear: () => onRemoveGenre?.(genre),
      clearLabel: `Hapus filter genre ${genre}`,
    });
  });

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Bar Atas: Judul -> Pencarian Mobile -> Filter + Jumlah Judul + Sort Dropdown */}
      <div className="flex flex-col gap-2.5 sm:gap-3">
        <header className="flex flex-col gap-2.5 lg:block">
          {headerContent}

          {/* Pencarian Mobile (di bawah judul pada < md, submit lewat Enter atau tombol Cari) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit?.();
            }}
            className="flex items-center gap-2 md:hidden"
          >
            <SearchInput
              value={searchInput}
              onChange={(e) => onSearchChange?.(e.target.value)}
              onClear={onClearSearch}
              placeholder="Cari judul lalu tekan Cari..."
              aria-label="Cari judul anime atau manga"
              variant="navbar"
              className="h-10 flex-1"
            />
            <Button
              type="submit"
              size="none"
              className="h-10 shrink-0 rounded-full bg-primary hover:bg-primary-hover px-4 text-xs font-bold text-primary-foreground shadow-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              Cari
            </Button>
          </form>
        </header>

        {/* Bar Kontrol: Mobile Filter + Info Jumlah (kiri) & Sort Dropdown (pojok kanan) */}
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            {/* Tombol Buka Filter Mobile */}
            <div className="relative lg:hidden shrink-0">
              <Button
                variant="outline"
                size="icon"
                onClick={onOpenMobileSidebar}
                aria-label="Buka Filter"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-md"
              >
                <SlidersHorizontal size={14} className="sm:h-4 sm:w-4" />
              </Button>
              {activeFilterCount > 0 && (
                <span className="pointer-events-none absolute -top-1 -right-1 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-accent text-[8px] sm:text-[9px] font-bold text-accent-foreground shadow-sm">
                  {activeFilterCount}
                </span>
              )}
            </div>

            {leftMeta}
          </div>

          {/* Sort Dropdown (Pojok Kanan) */}
          <div className="relative shrink-0" ref={sortRef}>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOpen((prev) => !prev)}
              aria-expanded={sortOpen}
              aria-haspopup="listbox"
              className="h-8 sm:h-9 gap-1.5 sm:gap-2 rounded-md sm:rounded-lg px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold justify-between sm:justify-center"
            >
              <span>{activeSortLabel}</span>
              <ChevronDown
                size={13}
                className={cn(
                  "sm:h-[15px] sm:w-[15px] text-text-2 transition-transform duration-150",
                  sortOpen && "rotate-180"
                )}
              />
            </Button>

            {sortOpen && (
              <div
                role="listbox"
                aria-label="Urutkan berdasarkan"
                className="absolute right-0 top-full mt-1.5 sm:mt-2 z-30 w-40 sm:w-44 overflow-hidden rounded-lg border border-border bg-surface shadow-lg animate-in fade-in zoom-in-95 duration-150"
              >
                {sortOptions.map((opt) => {
                  const isSelected = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSortChange(opt.value);
                        setSortOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm transition-colors cursor-pointer",
                        isSelected
                          ? "bg-accent-soft text-accent-text font-bold"
                          : "font-medium text-text-2 hover:text-text hover:bg-surface-2"
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} className="text-accent-text" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chip Pencarian / Filter Aktif (Ringkas dengan bg-secondary) */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <ActiveBadgeChip
              key={chip.key}
              icon={chip.icon}
              label={chip.label}
              value={chip.value}
              quoted={chip.quoted}
              onClear={chip.onClear}
              clearLabel={chip.clearLabel}
            />
          ))}

          {activeChips.length > 1 && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-1.5 py-1 text-xs font-semibold text-accent-text hover:text-accent hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Hapus semua
            </button>
          )}
        </div>
      )}
    </div>
  );
}

