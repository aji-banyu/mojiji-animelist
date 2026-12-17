"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { saveHomeReturnState } from "@/lib/homeScrollState";

/**
 * Header seragam untuk section Beranda: judul di kiri dan tautan "Lihat semua" di kanan.
 */
export default function HomeSectionHeader({
  title,
  subtitle = "",
  href = "/explore/",
  actionLabel = "Lihat semua",
  sectionId = "",
  showSeeAll = true,
}) {
  const handleSaveReturn = () => {
    if (!sectionId || typeof window === "undefined") return;
    saveHomeReturnState({
      sectionId,
      scrollY: window.scrollY,
    });
  };

  return (
    <div className="flex items-center justify-between gap-3 pb-0.5 sm:pb-1">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
        <h2 className="text-[17px] sm:text-2xl font-black text-text tracking-tight font-heading select-none">
          {title}
        </h2>
        {subtitle ? (
          <span className="text-[11px] sm:text-sm font-medium text-text-2 select-none">
            {subtitle}
          </span>
        ) : null}
      </div>
      {showSeeAll && href ? (
        <Link
          href={href}
          onClick={handleSaveReturn}
          className="group inline-flex shrink-0 items-center gap-0.5 sm:gap-1 text-[11px] sm:text-xs font-semibold sm:font-bold text-text-2 sm:text-text hover:text-accent-text dark:hover:text-accent active:text-accent-text dark:active:text-accent focus-visible:text-accent-text dark:focus-visible:text-accent py-0.5 transition-colors cursor-pointer outline-none"
        >
          <span className="group-hover:underline underline-offset-4">
            {actionLabel}
          </span>
          <ChevronRight
            size={12}
            className="sm:h-3.5 sm:w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </Link>
      ) : null}
    </div>
  );
}
