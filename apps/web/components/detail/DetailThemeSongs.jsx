"use client";

import { useState } from "react";
import Pagination from "@/components/ui/Pagination";

const THEME_SONGS_PAGE_SIZE = 5;

function ThemeSongGroup({
  groupKey,
  title,
  items,
  currentPage,
  isFirst,
  isLast,
  onPageChange,
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(items.length / THEME_SONGS_PAGE_SIZE)
  );
  const safePage = Math.min(Math.max(1, currentPage || 1), totalPages);
  const startIndex = (safePage - 1) * THEME_SONGS_PAGE_SIZE;
  const paginatedItems = items.slice(
    startIndex,
    startIndex + THEME_SONGS_PAGE_SIZE
  );

  return (
    <div
      aria-label={title}
      className={`flex flex-col space-y-2.5 sm:space-y-3.5 min-w-0 ${
        !isFirst ? "pt-4 sm:pt-5" : ""
      } ${!isLast ? "pb-4 sm:pb-5" : ""}`}
    >
      <h3 className="text-sm sm:text-lg font-black tracking-tight text-text font-heading">
        {title}
      </h3>

      <div className="rounded-none border border-border/80 bg-transparent divide-y divide-border/60 overflow-hidden">
        {paginatedItems.map((song, idx) => (
          <div
            key={`${groupKey}-${safePage}-${idx}-${song.title}`}
            className="px-2.5 py-1.5 sm:px-3 sm:py-2 min-w-0"
          >
            <p
              title={song.title}
              className="text-[11px] sm:text-xs font-semibold text-text leading-snug line-clamp-1"
            >
              {song.title}
            </p>
            {song.artist && song.artist !== "-" && (
              <p className="text-[10px] sm:text-[11px] text-text-2 truncate mt-0.5">
                by {song.artist}
              </p>
            )}
          </div>
        ))}
      </div>

      <Pagination
        size="sm"
        activeColor="primary"
        currentPage={safePage}
        totalPages={totalPages}
        maxVisiblePages={3}
        showFirstLast={false}
        ariaLabel={`Navigasi Halaman ${title}`}
        onPageChange={onPageChange}
        className="pt-1 pb-0"
      />
    </div>
  );
}

/**
 * Menampilkan kotak gabungan "Opening Theme Songs" dan "Ending Theme Songs"
 * tersusun rapi dalam satu box pada halaman detail Anime (sidebar di desktop,
 * di bawah Trailer pada mobile), masing-masing hingga 5 lagu/halaman.
 */
export default function DetailThemeSongs({ data, isAnime }) {
  const openings = Array.isArray(data?.openings) ? data.openings : [];
  const endings = Array.isArray(data?.endings) ? data.endings : [];

  const [pages, setPages] = useState({ opening: 1, ending: 1 });

  const themeGroups = [
    { key: "opening", title: "Opening Theme Songs", items: openings },
    { key: "ending", title: "Ending Theme Songs", items: endings },
  ].filter((group) => group.items.length > 0);

  if (!isAnime || themeGroups.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Theme Songs"
      className="rounded-none border border-border bg-surface p-3.5 sm:p-5 shadow-sm min-w-0 divide-y divide-border"
    >
      {themeGroups.map((group, idx) => (
        <ThemeSongGroup
          key={group.key}
          groupKey={group.key}
          title={group.title}
          items={group.items}
          currentPage={pages[group.key] || 1}
          isFirst={idx === 0}
          isLast={idx === themeGroups.length - 1}
          onPageChange={(nextPage) =>
            setPages((prev) => ({
              ...prev,
              [group.key]: nextPage,
            }))
          }
        />
      ))}
    </section>
  );
}
