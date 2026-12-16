"use client";

import { useMemo } from "react";
import { BookOpen, Film, Layers } from "lucide-react";

/**
 * ProfileStats - Ringkasan statistik nyata dari koleksi Tracker pengguna dalam 3 kelompok
 * terstruktur: Total Koleksi (dengan proporsi Anime vs Manga), Anime (Judul & Episode),
 * serta Manga (Judul & Chapter).
 */
export default function ProfileStats({ trackerItems = [], isLoading = false }) {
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

    const animeShare = totalAll > 0 ? Math.round((totalAnime / totalAll) * 100) : 0;
    const mangaShare = totalAll > 0 ? 100 - animeShare : 0;

    return {
      totalAnime,
      totalManga,
      totalAll,
      totalEpisodes,
      totalChapters,
      animeShare,
      mangaShare,
    };
  }, [trackerItems]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">
      {/* Kartu Utama: Total Anime & Manga + Bar Proporsi Nyata */}
      <div className="sm:col-span-2 lg:col-span-4 relative overflow-hidden rounded-xl border border-primary/25 bg-gradient-to-br from-primary-soft via-surface to-surface p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary-text">
              Total Anime &amp; Manga
            </p>
            {isLoading ? (
              <div className="h-9 w-16 rounded-md bg-surface-2 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-text tracking-tight font-heading tabular-nums leading-none">
                  {stats.totalAll.toLocaleString("id-ID")}
                </span>
                <span className="text-xs font-medium text-text-2">
                  judul di tracker
                </span>
              </div>
            )}
          </div>
          <Layers
            size={18}
            className="text-primary-text shrink-0 mt-0.5"
            aria-hidden="true"
          />
        </div>

        {/* Proporsi Real Anime vs Manga */}
        <div className="space-y-2">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-surface-2 flex"
            role="img"
            aria-label={
              stats.totalAll > 0
                ? `Proporsi koleksi: ${stats.animeShare}% Anime dan ${stats.mangaShare}% Manga`
                : "Belum ada koleksi tersimpan"
            }
          >
            {!isLoading && stats.totalAnime > 0 && (
              <div
                className="h-full bg-media-anime transition-all duration-300"
                style={{ width: `${stats.animeShare}%` }}
              />
            )}
            {!isLoading && stats.totalManga > 0 && (
              <div
                className="h-full bg-media-manga transition-all duration-300"
                style={{ width: `${stats.mangaShare}%` }}
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-3 text-[11px] font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-text-2">
              <span
                className="h-2 w-2 rounded-full bg-media-anime shrink-0"
                aria-hidden="true"
              />
              <span>Anime {isLoading ? "..." : `${stats.animeShare}%`}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-text-2">
              <span
                className="h-2 w-2 rounded-full bg-media-manga shrink-0"
                aria-hidden="true"
              />
              <span>Manga {isLoading ? "..." : `${stats.mangaShare}%`}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Kartu Domain Anime: Total Anime + Total Episode */}
      <div className="lg:col-span-4 rounded-xl border border-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-media-anime/40">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-primary-text">
            <Film size={15} className="shrink-0" aria-hidden="true" />
            <span>Ringkasan Anime</span>
          </span>
          <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-text">
            Tontonan
          </span>
        </div>

        <div className="grid grid-cols-2 divide-x divide-border">
          <div className="pr-3 sm:pr-4">
            <p className="text-[11px] font-semibold text-text-2">Total Anime</p>
            {isLoading ? (
              <div className="mt-1.5 h-7 w-12 rounded bg-surface-2 animate-pulse" />
            ) : (
              <p className="mt-1 text-2xl sm:text-[28px] font-black text-text tracking-tight font-heading tabular-nums leading-none">
                {stats.totalAnime.toLocaleString("id-ID")}
              </p>
            )}
          </div>

          <div className="pl-3 sm:pl-4">
            <p className="text-[11px] font-semibold text-text-2">Total Episode</p>
            {isLoading ? (
              <div className="mt-1.5 h-7 w-14 rounded bg-surface-2 animate-pulse" />
            ) : (
              <p className="mt-1 text-2xl sm:text-[28px] font-black text-primary-text tracking-tight font-heading tabular-nums leading-none">
                {stats.totalEpisodes.toLocaleString("id-ID")}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Kartu Domain Manga: Total Manga + Total Chapter */}
      <div className="lg:col-span-4 rounded-xl border border-border bg-surface p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-media-manga/40">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#9e4312] dark:text-media-manga">
            <BookOpen size={15} className="shrink-0" aria-hidden="true" />
            <span>Ringkasan Manga</span>
          </span>
          <span className="rounded-md bg-st-hold-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-st-hold-soft-text">
            Bacaan
          </span>
        </div>

        <div className="grid grid-cols-2 divide-x divide-border">
          <div className="pr-3 sm:pr-4">
            <p className="text-[11px] font-semibold text-text-2">Total Manga</p>
            {isLoading ? (
              <div className="mt-1.5 h-7 w-12 rounded bg-surface-2 animate-pulse" />
            ) : (
              <p className="mt-1 text-2xl sm:text-[28px] font-black text-text tracking-tight font-heading tabular-nums leading-none">
                {stats.totalManga.toLocaleString("id-ID")}
              </p>
            )}
          </div>

          <div className="pl-3 sm:pl-4">
            <p className="text-[11px] font-semibold text-text-2">Total Chapter</p>
            {isLoading ? (
              <div className="mt-1.5 h-7 w-14 rounded bg-surface-2 animate-pulse" />
            ) : (
              <p className="mt-1 text-2xl sm:text-[28px] font-black text-[#9e4312] dark:text-media-manga tracking-tight font-heading tabular-nums leading-none">
                {stats.totalChapters.toLocaleString("id-ID")}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
