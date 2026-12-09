"use client";

import { useState } from "react";
import Link from "next/link";
import HomeSectionHeader from "@/components/home/HomeSectionHeader";
import Tag from "@/components/ui/Tag";
import { ALL_EXPLORE_GENRES } from "@/lib/homeData";
import { saveHomeReturnState } from "@/lib/homeScrollState";

const MOBILE_INITIAL_GENRES = 14;

const PRIORITY_GENRES = [
  "Action",
  "Adventure",
  "Romance",
  "Fantasy",
  "Comedy",
  "Drama",
  "Slice of Life",
  "Supernatural",
  "Mystery",
  "Psychological",
  "Sci-Fi",
  "Isekai",
  "Historical",
  "Horror",
  "Sports",
  "School",
  "Award Winning",
  "Martial Arts",
  "Thriller",
  "Music",
];

const STRIP_GENRES = [
  ...PRIORITY_GENRES.filter((g) => ALL_EXPLORE_GENRES.includes(g)),
  ...ALL_EXPLORE_GENRES.filter((g) => !PRIORITY_GENRES.includes(g)),
];

const FORMAT_ITEMS = [
  { label: "Movie", href: "/explore/?type=anime&format=Movie" },
  { label: "OVA", href: "/explore/?type=anime&format=OVA" },
  { label: "ONA", href: "/explore/?type=anime&format=ONA" },
  { label: "Special", href: "/explore/?type=anime&format=Special" },
  { label: "Manhwa", href: "/explore/?type=manga&format=Manhwa" },
  { label: "Manhua", href: "/explore/?type=manga&format=Manhua" },
  { label: "Light Novel", href: "/explore/?type=manga&format=Light%20Novel" },
  { label: "Novel", href: "/explore/?type=manga&format=Novel" },
  { label: "One-shot", href: "/explore/?type=manga&format=One-shot" },
];

const STRIP_COLUMNS = [
  {
    key: "genre",
    title: "Genres",
    href: "/explore/",
    showSeeAll: false,
    colClass: "lg:col-span-8",
    items: STRIP_GENRES.map((genre) => ({
      label: genre,
      href: `/explore/?genre=${encodeURIComponent(genre)}`,
    })),
  },
  {
    key: "format",
    title: "Format Lainnya",
    href: "/explore/",
    showSeeAll: false,
    colClass: "lg:col-span-4",
    items: FORMAT_ITEMS,
  },
];

/**
 * Strip penemuan Genres dan Format Lainnya 2 kolom sejajar di Beranda,
 * menggunakan komponen Tag serta token hover tema dari globals.css.
 */
export default function HomeGenreStrip() {
  const [genresExpanded, setGenresExpanded] = useState(false);

  return (
    <section
      aria-label="Genres dan Format Lainnya"
      data-home-section="genres-format"
      className="w-full"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-6 items-stretch">
        {STRIP_COLUMNS.map((col) => {
          const isGenreCol = col.key === "genre";
          const hiddenMobileCount = isGenreCol
            ? Math.max(0, col.items.length - MOBILE_INITIAL_GENRES)
            : 0;

          return (
            <div key={col.key} className={`${col.colClass} flex flex-col gap-3 sm:gap-4 min-w-0`}>
              <HomeSectionHeader
                title={col.title}
                href={col.href}
                showSeeAll={col.showSeeAll}
              />

              <div className="flex-1 rounded-none border border-border/70 bg-surface/50 px-3 py-3 sm:px-4 sm:py-3.5">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {col.items.map((item, idx) => {
                    const hideOnCollapsedMobile =
                      isGenreCol && !genresExpanded && idx >= MOBILE_INITIAL_GENRES;

                    return (
                      <Tag
                        key={item.label}
                        as={Link}
                        href={item.href}
                        onClick={() =>
                          saveHomeReturnState({
                            sectionId: "genres-format",
                            scrollY: window.scrollY,
                          })
                        }
                        variant="plain"
                        size="default"
                        className={`${
                          hideOnCollapsedMobile ? "hidden sm:inline-flex" : "inline-flex"
                        } shrink-0 whitespace-nowrap sm:px-3 sm:py-1.5 !font-semibold !text-text dark:!text-[#e6f0f5] cursor-pointer transition-all duration-150 active:scale-95 hover:!bg-secondary hover:!border-secondary hover:!text-secondary-foreground dark:hover:!text-secondary-foreground`}
                      >
                        {item.label}
                      </Tag>
                    );
                  })}
                </div>

                {isGenreCol && hiddenMobileCount > 0 && (
                  <div className="sm:hidden mt-2.5 flex justify-start">
                    <button
                      type="button"
                      onClick={() => setGenresExpanded((prev) => !prev)}
                      aria-expanded={genresExpanded}
                      className="text-xs font-semibold text-primary-text hover:underline underline-offset-4 transition-colors active:opacity-80 cursor-pointer select-none bg-transparent border-0 p-0"
                    >
                      {genresExpanded ? "Show less" : "Show more"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
