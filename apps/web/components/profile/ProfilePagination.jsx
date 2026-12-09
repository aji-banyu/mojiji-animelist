"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ProfilePagination — Kontrol pagination ringkas (< dan >) bernuansa polos/netral
 * dengan keterangan "Halaman X dari Y" di bawahnya untuk seluruh panel halaman Profil.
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
    "flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-border bg-surface text-text-2 shadow-xs transition-all hover:bg-surface-2 hover:text-text hover:border-border-hover active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer";

  return (
    <div
      className={cn("flex flex-col items-center gap-1.5", className)}
      aria-label={ariaLabel}
    >
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          title="Halaman sebelumnya"
          className={buttonClass}
        >
          <ChevronLeft size={14} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          disabled={safePage >= safeTotalPages}
          aria-label="Halaman selanjutnya"
          title="Halaman selanjutnya"
          className={buttonClass}
        >
          <ChevronRight size={14} strokeWidth={2.5} />
        </button>
      </div>

      <p className="text-center text-[11px] sm:text-xs font-medium text-text-2 tabular-nums">
        Halaman {safePage} dari {safeTotalPages}
      </p>
    </div>
  );
}
