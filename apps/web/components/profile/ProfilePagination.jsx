"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ProfilePagination - Kontrol pagination ringkas (< dan >) dengan keterangan halaman
 * untuk seluruh panel halaman Profil.
 */
export default function ProfilePagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  showWhenSinglePage = false,
  ariaLabel = "Navigasi halaman",
  className,
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safePage = Math.min(Math.max(1, Number(currentPage) || 1), safeTotalPages);

  if (!showWhenSinglePage && safeTotalPages <= 1) {
    return null;
  }

  const buttonClass =
    "flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-2 transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary-text active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:bg-surface disabled:hover:text-text-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring";

  return (
    <nav
      className={cn("flex flex-col items-center gap-2", className)}
      aria-label={ariaLabel}
    >
      <div className="flex items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          title="Halaman sebelumnya"
          className={buttonClass}
        >
          <ChevronLeft size={16} strokeWidth={2.3} aria-hidden="true" />
        </button>

        <span className="min-w-[84px] text-center text-xs font-semibold text-text-2 tabular-nums">
          {safePage} / {safeTotalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          disabled={safePage >= safeTotalPages}
          aria-label="Halaman selanjutnya"
          title="Halaman selanjutnya"
          className={buttonClass}
        >
          <ChevronRight size={16} strokeWidth={2.3} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
