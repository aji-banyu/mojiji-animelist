"use client";

import { useMemo } from "react";

/**
 * ProfileStats — Lima kartu statistik ringkasan nyata dari koleksi Tracker pengguna:
 * Total Anime, Total Manga, Total Anime & Manga, Total Episode, dan Total Chapter.
 */
export default function ProfileStats({ trackerItems = [] }) {
  const stats = useMemo(() => {
    const animeItems = trackerItems.filter(
      (it) =>
        (it.media_type || it.mediaType || "anime").toLowerCase() === "anime"
    );
    const mangaItems = trackerItems.filter(
      (it) =>
        (it.media_type || it.mediaType || "anime").toLowerCase() === "manga"
    );

    const totalAnime = animeItems.length;
    const totalManga = mangaItems.length;
    const totalAll = totalAnime + totalManga;

    const totalEpisodes = animeItems.reduce(
      (sum, it) => sum + (Number(it.progress) || 0),
      0
    );
    const totalChapters = mangaItems.reduce(
      (sum, it) => sum + (Number(it.progress) || 0),
      0
    );

    return {
      totalAnime,
      totalManga,
      totalAll,
      totalEpisodes,
      totalChapters,
    };
  }, [trackerItems]);

  const cards = [
    {
      label: "Total Anime",
      value: stats.totalAnime.toLocaleString("id-ID"),
      mobilePosClass: "col-start-1 row-start-1 row-span-2 sm:col-auto sm:row-auto",
    },
    {
      label: "Total Manga",
      value: stats.totalManga.toLocaleString("id-ID"),
      mobilePosClass: "col-start-1 row-start-3 row-span-2 sm:col-auto sm:row-auto",
    },
    {
      label: "Total Anime & Manga",
      value: stats.totalAll.toLocaleString("id-ID"),
      mobilePosClass: "col-start-1 row-start-5 row-span-2 sm:col-auto sm:row-auto",
    },
    {
      label: "Total Episode",
      value: stats.totalEpisodes.toLocaleString("id-ID"),
      mobilePosClass: "col-start-2 row-start-1 row-span-3 sm:col-auto sm:row-auto",
    },
    {
      label: "Total Chapter",
      value: stats.totalChapters.toLocaleString("id-ID"),
      mobilePosClass: "col-start-2 row-start-4 row-span-3 sm:col-auto sm:row-auto",
    },
  ];

  return (
    <div className="grid grid-cols-2 grid-rows-6 sm:grid-cols-3 sm:grid-rows-none lg:grid-cols-5 lg:max-w-[680px] gap-2 sm:gap-2.5">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`flex flex-col items-center justify-center rounded-md sm:rounded-lg border border-border bg-surface px-2 py-2 sm:px-2.5 sm:py-2.5 text-center shadow-xs ${card.mobilePosClass}`}
        >
          <p className="text-[9px] sm:text-[10px] font-medium text-text-2 uppercase tracking-wide leading-tight">
            {card.label}
          </p>
          <p className="mt-0.5 sm:mt-1 text-base sm:text-xl lg:text-2xl font-black text-text tracking-tight font-heading tabular-nums leading-tight">
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
