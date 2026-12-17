"use client";

import { useState, useEffect } from "react";
import { RotateCcw, X, ChevronDown, ChevronUp, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import SegmentedSwitch from "@/components/ui/SegmentedSwitch";
import Tag from "@/components/ui/Tag";

const TYPE_OPTIONS = [
  { id: "all", label: "Semua" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
];

/**
 * Collapsible accordion section for explore filter panels.
 */
export function SidebarSection({ title, defaultOpen = false, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-border/50 last:border-b-0">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between py-2.5 text-sm font-bold text-text transition-colors hover:text-accent-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded"
      >
        <span>{title}</span>
        {isOpen ? (
          <ChevronUp size={16} className="text-text-2" aria-hidden="true" />
        ) : (
          <ChevronDown size={16} className="text-text-2" aria-hidden="true" />
        )}
      </button>
      {isOpen && <div className="pb-3">{children}</div>}
    </div>
  );
}

/**
 * Explore filter sidebar dengan mode staged/draft (tidak langsung request saat diklik).
 * Pengguna memilih seluruh filter lalu menekan tombol "Terapkan Filter" dalam 1 kali request.
 */
export default function ExploreFilterSidebar({
  selectedType,
  onTypeChange,
  genres,
  selectedGenres,
  onToggleGenre,
  formats,
  selectedFormat,
  onSelectFormat,
  activeFilterCount,
  draftFilterCount = 0,
  hasPendingChanges = false,
  onApply,
  onReset,
  mobileOpen,
  onCloseMobile,
}) {
  // Tutup mobile drawer menggunakan tombol Escape
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseMobile?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const formatTitle =
    selectedType === "anime"
      ? "Format (Anime)"
      : selectedType === "manga"
      ? "Format (Manga)"
      : "Format";

  const showResetCount = Math.max(activeFilterCount, draftFilterCount);

  const sidebarContent = (
    <div>
      {/* 1. Tipe Section */}
      <SidebarSection title="Tipe" defaultOpen={true}>
        <SegmentedSwitch
          options={TYPE_OPTIONS}
          value={selectedType}
          onChange={onTypeChange}
          size="xs"
          rounded="sm"
          className="w-full"
          ariaLabel="Filter Tipe Media"
        />
      </SidebarSection>

      {/* 2. Genre Section (Tanpa kotak scroll internal agar semua genre tampil terbuka) */}
      <SidebarSection title="Genre" defaultOpen={true}>
        <div className="flex flex-wrap gap-1.5">
          {genres.map((genre) => {
            const isActive = selectedGenres.includes(genre);
            return (
              <Tag
                key={genre}
                as="button"
                type="button"
                size="compact"
                variant={isActive ? "active" : "filter"}
                aria-pressed={isActive}
                onClick={() => onToggleGenre(genre)}
                className="cursor-pointer transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                {genre}
              </Tag>
            );
          })}
        </div>
      </SidebarSection>

      {/* 3. Format Section (Dinamis Sesuai Tipe) */}
      <SidebarSection title={formatTitle} defaultOpen={true}>
        <div className="flex flex-wrap gap-1.5">
          {formats.map((fmt) => {
            const isSelected = selectedFormat === fmt;
            return (
              <Tag
                key={fmt}
                as="button"
                type="button"
                size="compact"
                variant={isSelected ? "active" : "filter"}
                aria-pressed={isSelected}
                onClick={() => onSelectFormat(fmt)}
                className="cursor-pointer transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                {fmt}
              </Tag>
            );
          })}
        </div>
      </SidebarSection>
    </div>
  );

  const resetHeaderButton = showResetCount > 0 && (
    <button
      type="button"
      onClick={onReset}
      className="group inline-flex items-center gap-1 text-[11px] font-semibold text-accent-text hover:text-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded px-1 py-0.5"
    >
      <RotateCcw size={11} aria-hidden="true" />
      <span className="group-hover:underline underline-offset-4">
        Reset ({showResetCount})
      </span>
    </button>
  );

  const applyFooter = (isMobile = false) => (
    <div className="border-t border-border/60 bg-surface px-4 py-3 shrink-0 space-y-1.5">
      <Button
        type="button"
        onClick={() => {
          onApply?.();
          if (isMobile) onCloseMobile?.();
        }}
        disabled={!hasPendingChanges}
        className="w-full min-h-[40px] rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
      >
        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
        <span>
          {hasPendingChanges ? "Terapkan Filter" : "Filter Sudah Diterapkan"}
        </span>
      </Button>
      {hasPendingChanges && (
        <p className="text-center text-[10px] font-medium text-text-3">
          Klik Terapkan untuk memuat hasil katalog
        </p>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar Card */}
      <aside
        aria-label="Sidebar Filter Katalog"
        className="hidden lg:flex lg:flex-col lg:self-start w-[252px] xl:w-[272px] shrink-0 rounded-lg border border-border bg-surface shadow-xs overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border/50 px-4 py-3 shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider text-text select-none">
            Filter Katalog
          </span>
          {resetHeaderButton}
        </div>
        <div className="px-4 py-1.5">
          {sidebarContent}
        </div>
        {applyFooter(false)}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Katalog"
        >
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="absolute left-0 top-0 bottom-0 flex flex-col w-[min(320px,88vw)] bg-surface border-r border-border shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between border-b border-border/50 px-4 py-3.5 shrink-0">
              <h3 className="text-base font-black text-text tracking-tight font-heading">
                Filter Katalog
              </h3>
              <div className="flex items-center gap-2.5">
                {resetHeaderButton}
                <Button
                  variant="surface"
                  size="icon"
                  onClick={onCloseMobile}
                  aria-label="Tutup Filter"
                  className="h-9 w-9 rounded-md"
                >
                  <X size={16} aria-hidden="true" />
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-2 custom-scrollbar">
              {sidebarContent}
            </div>
            {applyFooter(true)}
          </div>
        </div>
      )}
    </>
  );
}
