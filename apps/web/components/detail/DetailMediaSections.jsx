"use client";

import { useState } from "react";
import { ChevronDown, VideoOff } from "lucide-react";
import Pagination from "@/components/ui/Pagination";

const CHARACTER_LIST_PAGE_SIZE = 4;
const STAFF_LIST_PAGE_SIZE = 6;

/**
 * Mengiris daftar karakter atau staf per halaman agar tinggi kartu tetap ringkas.
 */
function paginateDetailList(
  items = [],
  currentPage = 1,
  pageSize = CHARACTER_LIST_PAGE_SIZE
) {
  const list = Array.isArray(items) ? items : [];
  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  return {
    totalItems,
    totalPages,
    safePage,
    paginatedItems: list.slice(startIndex, startIndex + pageSize),
  };
}

export function DetailSynopsis({ synopsis }) {
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false);

  const synopsisText = (synopsis || "Sinopsis belum tersedia untuk judul ini.")
    .replace(/\[Written by MAL Rewrite\]/gi, "")
    .replace(/\(Source:[^)]+\)/gi, "")
    .trim();

  const isLongSynopsis = synopsisText.length > 200;

  return (
    <section aria-label="Sinopsis" className="w-full">
      <div className="space-y-2.5">
        <p
          className={`text-sm sm:text-base leading-relaxed text-text/90 font-normal text-justify select-text ${isSynopsisExpanded
            ? "transition-all duration-300"
            : "line-clamp-3"
            }`}
        >
          {synopsisText}
        </p>
        {isLongSynopsis && (
          <button
            type="button"
            aria-expanded={isSynopsisExpanded}
            onClick={() => setIsSynopsisExpanded((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded text-accent-text font-bold text-xs sm:text-sm hover:text-accent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring select-none"
          >
            <span>
              {isSynopsisExpanded
                ? "Tampilkan Lebih Sedikit"
                : "Baca Selengkapnya"}
            </span>
            <ChevronDown
              size={14}
              strokeWidth={2.5}
              aria-hidden="true"
              className={`transition-transform duration-200 ${isSynopsisExpanded ? "rotate-180" : ""
                }`}
            />
          </button>
        )}
      </div>
    </section>
  );
}

export function DetailTrailerSection({ data, isAnime, trailerHasError }) {
  if (!isAnime) return null;

  return (
    <section
      aria-label="Trailer"
      className="w-full overflow-hidden rounded-none border border-border bg-surface shadow-sm"
    >
      {data?.trailer?.embedUrl && !trailerHasError ? (
        <div className="relative aspect-video w-full bg-bg rounded-none">
          <iframe
            src={data.trailer.embedUrl}
            title={`${data.title || "Anime"} - Trailer`}
            className="h-full w-full border-0 rounded-none"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex aspect-video min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-none bg-surface-2/60 px-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-none border border-border bg-surface text-text-3 shadow-sm">
            <VideoOff size={22} />
          </div>
          <div className="max-w-md space-y-1">
            <p className="text-sm sm:text-base font-bold text-text font-heading">
              Trailer Tidak Tersedia
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-text-2">
              {trailerHasError
                ? "Video trailer tidak dapat dimuat atau dibatasi untuk pemutaran sematan."
                : "Video trailer resmi untuk judul ini belum tersedia saat ini."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default function DetailMediaSections({
  data,
  isAnime,
  trailerHasError,
  showTrailer = true,
}) {
  const [characterPage, setCharacterPage] = useState(1);
  const [staffPage, setStaffPage] = useState(1);

  const characterPagination = paginateDetailList(
    data?.characters,
    characterPage,
    CHARACTER_LIST_PAGE_SIZE
  );
  const staffPagination = paginateDetailList(
    data?.staff,
    staffPage,
    STAFF_LIST_PAGE_SIZE
  );

  return (
    <div className="lg:col-span-8 min-w-0 space-y-6">
      {/* Trailer (Desktop berada di kolom kanan tepat di atas Characters & Voice Actors) */}
      {showTrailer && (
        <DetailTrailerSection
          data={data}
          isAnime={isAnime}
          trailerHasError={trailerHasError}
        />
      )}

      {/* Characters */}
      <div className="space-y-4 rounded-none border border-border bg-surface p-4 sm:p-6 shadow-sm">
        <h3 className="text-lg sm:text-xl font-black tracking-tight text-text font-heading">
          {isAnime ? "Characters & Voice Actors" : "Characters"}
        </h3>
        {characterPagination.totalItems > 0 ? (
          <>
            <div className="flex flex-col gap-3">
              {characterPagination.paginatedItems.map((char, idx) => (
                <div
                  key={`${characterPagination.safePage}-${idx}-${char.name}`}
                  className="flex items-center justify-between gap-2 rounded-none border border-border bg-transparent p-2.5 sm:p-3.5 overflow-hidden min-w-0"
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="h-12 w-9 sm:h-14 sm:w-11 shrink-0 overflow-hidden rounded-none bg-surface border border-border">
                      {char.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={char.image}
                          alt={char.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-surface text-text-2 text-sm font-bold">
                          ?
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden min-w-0 flex-1">
                      <p className="text-xs sm:text-base font-bold text-text truncate">
                        {char.name}
                      </p>
                      <p className="text-[11px] sm:text-sm text-text-2 truncate mt-0.5">
                        {char.role}
                      </p>
                    </div>
                  </div>

                  {isAnime && char.voiceActor && (
                    <div className="flex items-center justify-end gap-2 sm:gap-3 text-right pl-1.5 sm:pl-3 shrink-0 max-w-[48%] sm:max-w-[50%] overflow-hidden min-w-0">
                      <div className="overflow-hidden min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-text truncate">
                          {char.voiceActor.name}
                        </p>
                        <p className="text-[11px] sm:text-xs text-text-2 truncate mt-0.5">
                          {char.voiceActor.language}
                        </p>
                      </div>
                      <div className="h-12 w-9 sm:h-14 sm:w-11 shrink-0 overflow-hidden rounded-none bg-surface border border-border">
                        {char.voiceActor.image ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={char.voiceActor.image}
                            alt={char.voiceActor.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-surface text-text-2 text-sm font-bold">
                            ?
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Pagination
              size="sm"
              activeColor="primary"
              currentPage={characterPagination.safePage}
              totalPages={characterPagination.totalPages}
              maxVisiblePages={3}
              showFirstLast={false}
              ariaLabel="Navigasi Halaman Karakter"
              onPageChange={setCharacterPage}
              className="pt-2 pb-0.5"
            />
          </>
        ) : (
          <p className="py-2 text-xs sm:text-sm text-text-2">
            Data karakter belum tersedia dari API untuk judul ini.
          </p>
        )}
      </div>

      {/* Staff */}
      {(isAnime || staffPagination.totalItems > 0) && (
        <div className="space-y-4 rounded-none border border-border bg-surface p-4 sm:p-6 shadow-sm">
          <h3 className="text-lg sm:text-xl font-black tracking-tight text-text font-heading">
            Staff
          </h3>
          {staffPagination.totalItems > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {staffPagination.paginatedItems.map((st, idx) => (
                  <div
                    key={`${staffPagination.safePage}-${idx}-${st.name}`}
                    className="flex items-center gap-2.5 sm:gap-3.5 rounded-none border border-border bg-transparent p-2.5 sm:p-3.5 overflow-hidden min-w-0"
                  >
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-none bg-surface border border-border">
                      {st.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={st.image}
                          alt={st.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-surface text-text-2 text-sm font-bold">
                          ?
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden min-w-0 flex-1">
                      <p className="text-sm sm:text-base font-bold text-text truncate">
                        {st.name}
                      </p>
                      <p className="text-xs sm:text-sm text-text-2 truncate mt-0.5">
                        {st.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Pagination
                size="sm"
                activeColor="primary"
                currentPage={staffPagination.safePage}
                totalPages={staffPagination.totalPages}
                maxVisiblePages={3}
                showFirstLast={false}
                ariaLabel="Navigasi Halaman Staff"
                onPageChange={setStaffPage}
                className="pt-2 pb-0.5"
              />
            </>
          ) : (
            <p className="py-2 text-xs sm:text-sm text-text-2">
              Data staf produksi belum tersedia dari API untuk judul ini.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

