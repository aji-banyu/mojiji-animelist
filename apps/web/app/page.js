"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import ContinueTrackerSection from "@/components/home/ContinueTrackerSection";
import HeroBanner from "@/components/home/HeroBanner";
import HomeGenreStrip from "@/components/home/HomeGenreStrip";
import HomeSectionSlider from "@/components/home/HomeSectionSlider";
import HomeTopRatedLeaderboard from "@/components/home/HomeTopRatedLeaderboard";
import ScrollToTopButton from "@/components/ui/ScrollToTopButton";
import { fetchAniListBannerBatch } from "@/lib/catalogEnricher";
import { fetchExploreCatalog, fetchHomeCategoryData } from "@/lib/homeData";
import { clearHomeReturnState, readHomeReturnState } from "@/lib/homeScrollState";
import useAuthStore from "@/store/authStore";
import useFilterStore from "@/store/filterStore";
import useTrackerStore from "@/store/trackerStore";

const GENRE_NORMALIZE_MAP = {
  Slice_of_Life: "Slice of Life",
  Suspense: "Thriller",
};

function normalizeGenres(genres = []) {
  if (!genres || genres.length === 0) return ["Action", "Adventure"];
  return genres.slice(0, 2).map((g) => GENRE_NORMALIZE_MAP[g] || g);
}

// 6 Anime Populer Terbaik Dunia (Cadangan instan dengan backdrop trailer HD 1080p)
const FAMOUS_POPULAR_HERO = [
  {
    id: 16498,
    type: "anime",
    format: "TV",
    title: "Shingeki no Kyojin",
    score: 8.6,
    genres: ["Action", "Drama"],
    synopsis:
      "Centuries ago, mankind was slaughtered to near extinction by monstrous humanoid creatures called Titans, forcing humanity to hide behind enormous concentric walls.",
    year: "2013",
    metaCount: "25 eps",
    image: "https://cdn.myanimelist.net/images/anime/10/47347.jpg",
    bannerImage: "https://img.youtube.com/vi/LHtdKWJdif4/maxresdefault.jpg",
  },
  {
    id: 1535,
    type: "anime",
    format: "TV",
    title: "Death Note",
    score: 8.6,
    genres: ["Supernatural", "Thriller"],
    synopsis:
      "Brutal murders, petty thefts, and senseless violence pollute the human world. Light Yagami stumbles upon a mysterious notebook capable of killing anyone whose name is written inside.",
    year: "2006",
    metaCount: "37 eps",
    image: "https://cdn.myanimelist.net/images/anime/1079/138100.jpg",
    bannerImage: "https://img.youtube.com/vi/Vt_3c8BgxV4/maxresdefault.jpg",
  },
  {
    id: 5114,
    type: "anime",
    format: "TV",
    title: "Fullmetal Alchemist: Brotherhood",
    score: 9.1,
    genres: ["Action", "Adventure"],
    synopsis:
      "After a horrific alchemy experiment goes wrong in the Elric household, brothers Edward and Alphonse are left in a catastrophic new reality as they search for the Philosopher's Stone.",
    year: "2009",
    metaCount: "64 eps",
    image: "https://cdn.myanimelist.net/images/anime/1223/96541.jpg",
    bannerImage: "https://img.youtube.com/vi/1ac3_YdSSy0/maxresdefault.jpg",
  },
  {
    id: 30276,
    type: "anime",
    format: "TV",
    title: "One Punch Man",
    score: 8.5,
    genres: ["Action", "Comedy"],
    synopsis:
      "The seemingly unimpressive Saitama has a rather unique hobby: being a hero. After three years of intense training, he can defeat any opponent with just a single punch.",
    year: "2015",
    metaCount: "12 eps",
    image: "https://cdn.myanimelist.net/images/anime/12/76049.jpg",
    bannerImage: "https://img.youtube.com/vi/ExUMiF1L0HA/maxresdefault.jpg",
  },
  {
    id: 38000,
    type: "anime",
    format: "TV",
    title: "Kimetsu no Yaiba",
    score: 8.5,
    genres: ["Action", "Historical"],
    synopsis:
      "Ever since the death of his father, the burden of supporting the family has fallen upon Tanjirou Kamado's shoulders. Tragedy strikes when demons attack, leaving only him and his sister Nezuko alive.",
    year: "2019",
    metaCount: "26 eps",
    image: "https://cdn.myanimelist.net/images/anime/1286/99889.jpg",
    bannerImage: "https://img.youtube.com/vi/6vMuWuWlW4I/maxresdefault.jpg",
  },
  {
    id: 31964,
    type: "anime",
    format: "TV",
    title: "Boku no Hero Academia",
    score: 8.1,
    genres: ["Action", "Adventure"],
    synopsis:
      "The appearance of \"quirks,\" newly discovered super powers, has been steadily increasing over the years, leaving Izuku Midoriya dreaming of becoming a hero despite being born without one.",
    year: "2016",
    metaCount: "13 eps",
    image: "https://cdn.myanimelist.net/images/anime/10/78745.jpg",
    bannerImage: "https://img.youtube.com/vi/D5fYOnwYkj4/maxresdefault.jpg",
  },
];

const EMPTY_SECTION_DATA = { anime: [], manga: [] };
const HOME_CACHE_TTL_MS = 5 * 60 * 1000;

const HOME_SECTION_CONFIGS = [
  {
    catalogKey: "latestData",
    loadingKey: "latest",
    category: "latest",
    animeLimit: 15,
    mangaLimit: 15,
  },
  {
    catalogKey: "topRatedData",
    loadingKey: "topRated",
    category: "top_rated",
    animeLimit: 15,
    mangaLimit: 15,
  },
  {
    catalogKey: "trendingData",
    loadingKey: "trending",
    category: "trending",
    animeLimit: 25,
    mangaLimit: 15,
  },
  {
    catalogKey: "popularData",
    loadingKey: "popular",
    category: "popular",
    animeLimit: 20,
    mangaLimit: 15,
    includeHero: true,
  },
];

function hasFreshHomeCatalog(catalog) {
  return (
    Boolean(catalog?.fetchedAt) &&
    catalog?.isComplete !== false &&
    catalog?.tvAnimeMode === "trending" &&
    catalog?.popularMangaMode === "manga-portrait-24" &&
    Array.isArray(catalog?.tvAnimeData) &&
    catalog.tvAnimeData.length > 0 &&
    Array.isArray(catalog?.popularMangaData) &&
    catalog.popularMangaData.length > 0 &&
    Date.now() - catalog.fetchedAt < HOME_CACHE_TTL_MS
  );
}

function mapHomeItems(items = [], defaultType = "anime") {
  return items
    .filter((it) => it.title && it.title !== "Untitled")
    .map((item) => ({
      id: item.id || item.malId,
      type: item.type || defaultType,
      typeLabel: item.format || (defaultType === "anime" ? "TV" : "Manga"),
      title: item.title,
      score:
        typeof item.score === "number"
          ? item.score
          : parseFloat(item.score) || 8.5,
      metaCount: item.episodes || item.metaCount || (defaultType === "anime" ? "24 Eps" : "Manga"),
      episodes: item.episodes || item.metaCount || (defaultType === "anime" ? "24 Eps" : "Manga"),
      views: item.views || "1.2m",
      year: item.year || "2024",
      image: item.image,
      bannerImage: item.bannerImage || item.image,
      genres: normalizeGenres(item.genres),
      synopsis: item.synopsis || "",
    }));
}

function buildHeroItems(popularAnime = []) {
  const validPopularAnime = popularAnime.filter((it) => {
    const t = it.title.toLowerCase();
    return (
      !t.includes("pv") &&
      !t.includes("music") &&
      !t.includes("commercial") &&
      !t.includes("teaser") &&
      !t.includes("special") &&
      (it.bannerImage || it.image)
    );
  });

  const heroPool =
    validPopularAnime.length >= 6
      ? validPopularAnime
      : [...validPopularAnime, ...FAMOUS_POPULAR_HERO];

  return Array.from(new Map(heroPool.map((it) => [it.id, it])).values()).slice(
    0,
    6
  );
}

function getFilteredList(dataSet, activeTab, isSectionLoading = false) {
  if (activeTab === "anime") {
    if (dataSet.anime.length > 0) return dataSet.anime;
    return isSectionLoading ? [] : FAMOUS_POPULAR_HERO;
  }
  if (activeTab === "manga") return dataSet.manga;

  const combined = [];
  const maxLen = Math.max(dataSet.anime.length, dataSet.manga.length);
  for (let i = 0; i < maxLen; i++) {
    if (dataSet.anime[i]) combined.push(dataSet.anime[i]);
    if (dataSet.manga[i]) combined.push(dataSet.manga[i]);
  }
  if (combined.length > 0) return combined;
  return isSectionLoading ? [] : FAMOUS_POPULAR_HERO;
}

export default function RootHomePage() {
  const homeCatalog = useFilterStore((state) => state.homeCatalog);
  const setHomeCatalog = useFilterStore((state) => state.setHomeCatalog);
  const setHomeHeroIndex = useFilterStore((state) => state.setHomeHeroIndex);

  const heroItems = homeCatalog?.heroItems || FAMOUS_POPULAR_HERO;
  const tvAnimeData = useMemo(
    () => (Array.isArray(homeCatalog?.tvAnimeData) ? homeCatalog.tvAnimeData : []),
    [homeCatalog?.tvAnimeData]
  );
  const popularMangaData = useMemo(
    () =>
      Array.isArray(homeCatalog?.popularMangaData)
        ? homeCatalog.popularMangaData
        : [],
    [homeCatalog?.popularMangaData]
  );
  const latestData = homeCatalog?.latestData || EMPTY_SECTION_DATA;
  const topRatedData = homeCatalog?.topRatedData || EMPTY_SECTION_DATA;
  const trendingData = homeCatalog?.trendingData || EMPTY_SECTION_DATA;
  const popularData = homeCatalog?.popularData || EMPTY_SECTION_DATA;

  const [loadingSections, setLoadingSections] = useState(() => {
    const isFresh = hasFreshHomeCatalog(useFilterStore.getState().homeCatalog);
    return {
      tvAnime: !isFresh,
      popularManga: !isFresh,
      latest: !isFresh,
      topRated: !isFresh,
      trending: !isFresh,
      popular: !isFresh,
    };
  });

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Verifikasi sesi & sinkronkan koleksi tracker user untuk status "+ Tracker / Di Tracker"
  useEffect(() => {
    useAuthStore.getState().checkSession().catch(() => null);
    useTrackerStore.getState().fetchTrackerList().catch(() => { });
  }, []);

  // Pulihkan posisi section Beranda saat kembali dari Jelajah/Tracker setelah klik Lihat semua
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const saved = readHomeReturnState();
    if (!saved) return undefined;

    let cancelled = false;
    let rafId = null;
    let timer1 = null;
    let timer2 = null;

    const applyRestore = (clearAfter) => {
      if (cancelled) return;
      const headerOffset = window.innerWidth >= 640 ? 84 : 72;
      let targetY = Math.max(0, Number(saved.scrollY) || 0);

      if (saved.sectionId) {
        const sectionEl = Array.from(
          document.querySelectorAll("[data-home-section]")
        ).find((el) => el.getAttribute("data-home-section") === saved.sectionId);

        if (sectionEl) {
          const sectionAbsTop = sectionEl.getBoundingClientRect().top + window.scrollY;
          const expectedViewportTop = sectionAbsTop - targetY;
          if (
            expectedViewportTop < headerOffset - 48 ||
            expectedViewportTop > window.innerHeight - 96
          ) {
            targetY = Math.max(0, sectionAbsTop - headerOffset);
          }
        }
      }

      if (targetY > 0) {
        window.scrollTo({ top: targetY, behavior: "instant" });
      }
      if (clearAfter) {
        clearHomeReturnState();
      }
    };

    rafId = window.requestAnimationFrame(() => {
      timer1 = setTimeout(() => applyRestore(false), 45);
      timer2 = setTimeout(() => applyRestore(true), 190);
    });

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timer1 !== null) clearTimeout(timer1);
      if (timer2 !== null) clearTimeout(timer2);
    };
  }, []);

  // Muat data live anime & manga dari API backend (Tenrai) secara progresif dengan pembatalan & cache sesi
  useEffect(() => {
    let isMounted = true;
    const cached = useFilterStore.getState().homeCatalog;
    if (hasFreshHomeCatalog(cached)) {
      return;
    }

    const controller = new AbortController();

    async function enrichItemsWithAniListBanners(items, mediaType, onApply) {
      const missingIds = (Array.isArray(items) ? items : [])
        .filter((it) => !it.bannerImage || it.bannerImage === it.image)
        .map((it) => it.id);

      if (missingIds.length === 0) return;

      const bannerMap = await fetchAniListBannerBatch(missingIds, mediaType, {
        signal: controller.signal,
      });

      if (!isMounted || controller.signal.aborted) return;
      if (!bannerMap || Object.keys(bannerMap).length === 0) return;

      const applyBanner = (list) =>
        list.map((it) => {
          const enrichedBanner = bannerMap[Number(it.id)];
          return enrichedBanner ? { ...it, bannerImage: enrichedBanner } : it;
        });

      setHomeCatalog((prev) => onApply(prev, applyBanner));
    }

    async function loadSectionPair({
      catalogKey,
      loadingKey,
      category,
      animeLimit,
      mangaLimit,
      includeHero = false,
    }) {
      const [animeRes, mangaRes] = await Promise.allSettled([
        fetchHomeCategoryData(category, "anime", 1, animeLimit, {
          signal: controller.signal,
        }),
        fetchHomeCategoryData(category, "manga", 1, mangaLimit, {
          signal: controller.signal,
        }),
      ]);

      if (!isMounted || controller.signal.aborted) return;

      const animeItems =
        animeRes.status === "fulfilled"
          ? mapHomeItems(animeRes.value?.items, "anime")
          : null;
      const mangaItems =
        mangaRes.status === "fulfilled"
          ? mapHomeItems(mangaRes.value?.items, "manga")
          : null;

      setHomeCatalog((prev) => {
        const base = prev || {
          heroItems: FAMOUS_POPULAR_HERO,
          tvAnimeData: [],
          popularMangaData: [],
          latestData: EMPTY_SECTION_DATA,
          topRatedData: EMPTY_SECTION_DATA,
          trendingData: EMPTY_SECTION_DATA,
          popularData: EMPTY_SECTION_DATA,
        };
        const prevSection = base[catalogKey] || EMPTY_SECTION_DATA;
        const nextSection = {
          anime: animeItems !== null ? animeItems : prevSection.anime,
          manga: mangaItems !== null ? mangaItems : prevSection.manga,
        };
        const nextHeroItems =
          includeHero && nextSection.anime.length > 0
            ? buildHeroItems(nextSection.anime)
            : base.heroItems;

        return {
          ...base,
          heroItems: nextHeroItems,
          [catalogKey]: nextSection,
          isComplete: false,
        };
      });

      setLoadingSections((prev) => ({ ...prev, [loadingKey]: false }));
    }

    async function loadPopularMangaSection() {
      try {
        const res = await fetchExploreCatalog({
          type: "manga",
          format: "Manga",
          sortBy: "popularity",
          page: 1,
          limit: 25,
          signal: controller.signal,
        });

        if (!isMounted || controller.signal.aborted) return;

        const rawItems = Array.isArray(res?.items) ? res.items : [];

        // Pengecualian ketat terhadap Manhwa/Manhua/Novel — hanya format Manga saja
        const mangaOnlyRaw = rawItems.filter(
          (item) =>
            String(item.format || "Manga").trim().toLowerCase() === "manga"
        );
        const mappedManga = mapHomeItems(mangaOnlyRaw, "manga");
        const uniqueManga = Array.from(
          new Map(mappedManga.map((it) => [it.id, it])).values()
        ).slice(0, 24);

        setHomeCatalog((prev) => {
          const base = prev || {
            heroItems: FAMOUS_POPULAR_HERO,
            tvAnimeData: [],
            popularMangaData: [],
            popularMangaMode: "manga-portrait-24",
            latestData: EMPTY_SECTION_DATA,
            topRatedData: EMPTY_SECTION_DATA,
            trendingData: EMPTY_SECTION_DATA,
            popularData: EMPTY_SECTION_DATA,
          };
          return {
            ...base,
            popularMangaData:
              uniqueManga.length > 0
                ? uniqueManga
                : Array.isArray(base.popularMangaData)
                  ? base.popularMangaData
                  : [],
            popularMangaMode: "manga-portrait-24",
            isComplete: false,
          };
        });
      } catch (err) {
        if (err?.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Gagal memuat Manga Populer:", err);
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setLoadingSections((prev) => ({ ...prev, popularManga: false }));
        }
      }
    }

    async function loadTvAnimeSection() {
      try {
        const res = await fetchExploreCatalog({
          type: "anime",
          format: "TV",
          sortBy: "trending",
          page: 1,
          limit: 15,
          signal: controller.signal,
        });

        if (!isMounted || controller.signal.aborted) return;

        const tvOnlyRaw = (res?.items || []).filter(
          (item) =>
            String(item.format || "TV").trim().toUpperCase() === "TV"
        );
        const mappedTv = mapHomeItems(
          tvOnlyRaw.length > 0 ? tvOnlyRaw : res?.items || [],
          "anime"
        );

        setHomeCatalog((prev) => {
          const base = prev || {
            heroItems: FAMOUS_POPULAR_HERO,
            tvAnimeData: [],
            tvAnimeMode: "trending",
            popularMangaData: [],
            latestData: EMPTY_SECTION_DATA,
            topRatedData: EMPTY_SECTION_DATA,
            trendingData: EMPTY_SECTION_DATA,
            popularData: EMPTY_SECTION_DATA,
          };
          return {
            ...base,
            tvAnimeData:
              mappedTv.length > 0
                ? mappedTv
                : Array.isArray(base.tvAnimeData)
                  ? base.tvAnimeData
                  : [],
            tvAnimeMode: "trending",
            isComplete: false,
          };
        });

        // Perkaya banner landscape 16:9 dari AniList dalam 1 batch ringan untuk anime TV yang baru punya poster
        await enrichItemsWithAniListBanners(
          mappedTv,
          "anime",
          (prev, applyBanner) => {
            if (!prev || !Array.isArray(prev.tvAnimeData)) return prev;
            return {
              ...prev,
              tvAnimeData: applyBanner(prev.tvAnimeData),
            };
          }
        );
      } catch (err) {
        if (err?.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Gagal memuat Serial TV Anime:", err);
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setLoadingSections((prev) => ({ ...prev, tvAnime: false }));
        }
      }
    }

    async function loadBackendData() {
      try {
        await Promise.allSettled([
          loadTvAnimeSection(),
          loadPopularMangaSection(),
          ...HOME_SECTION_CONFIGS.map(loadSectionPair),
        ]);

        if (!isMounted || controller.signal.aborted) return;

        setHomeCatalog((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            isComplete: true,
          };
        });
        if (!cached) {
          setHomeHeroIndex(0);
        }
      } catch (err) {
        if (err?.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Gagal sinkronisasi katalog:", err);
        }
      }
    }

    loadBackendData();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [setHomeCatalog, setHomeHeroIndex]);

  const tvAnimeList = useMemo(() => {
    if (tvAnimeData.length > 0) return tvAnimeData;
    return loadingSections.tvAnime ? [] : FAMOUS_POPULAR_HERO;
  }, [tvAnimeData, loadingSections.tvAnime]);
  const latestList = useMemo(
    () => getFilteredList(latestData, "all", loadingSections.latest),
    [latestData, loadingSections.latest]
  );
  const topRatedList = useMemo(
    () => getFilteredList(topRatedData, "all", loadingSections.topRated),
    [topRatedData, loadingSections.topRated]
  );
  const trendingList = useMemo(
    () => getFilteredList(trendingData, "all", loadingSections.trending),
    [trendingData, loadingSections.trending]
  );
  const popularList = useMemo(
    () => getFilteredList(popularData, "all", loadingSections.popular),
    [popularData, loadingSections.popular]
  );
  const popularMangaList = useMemo(() => {
    if (popularMangaData.length > 0) return popularMangaData;
    return loadingSections.popularManga
      ? []
      : getFilteredList(popularData, "manga", false).filter(
        (item) =>
          String(item.typeLabel || item.format || "Manga")
            .trim()
            .toLowerCase() === "manga"
      );
  }, [popularMangaData, popularData, loadingSections.popularManga]);

  const toastDotClass =
    toast?.type === "error"
      ? "bg-destructive"
      : toast?.type === "info"
        ? "bg-accent"
        : "bg-status-active";

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] overflow-x-clip bg-bg text-text pb-24 md:pb-16 selection:bg-accent/30 selection:text-text">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-2 rounded-xl border border-border/60 bg-surface px-4 py-3 text-xs font-semibold text-text shadow-sm backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <span className={`flex h-2 w-2 rounded-full ${toastDotClass}`} />
          <span>{toast.message}</span>
        </div>
      )}

      <HeroBanner heroItems={heroItems} onNotify={showToast} />

      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-5 sm:py-12 space-y-7 sm:space-y-12">
        <ContinueTrackerSection onNotify={showToast} />
        <HomeSectionSlider
          title="Sedang Tayang"
          cardLayout="landscape"
          exploreHref="/explore/?type=anime&format=TV&sort=trending"
          items={tvAnimeList}
          isLoading={loadingSections.tvAnime}
        />
        <HomeSectionSlider
          title="Manga Populer"
          cardLayout="portrait"
          exploreHref="/explore/?type=manga&sort=popularity"
          items={popularMangaList}
          isLoading={loadingSections.popularManga}
        />
        <HomeGenreStrip />
        <HomeTopRatedLeaderboard
          title="Top Rated"
          items={topRatedList}
          isLoading={loadingSections.topRated}
        />
        <HomeSectionSlider
          title="Paling Populer"
          sortBy="popularity"
          items={popularList}
          isLoading={loadingSections.popular}
        />
        <HomeSectionSlider
          title="Sedang Tren"
          sortBy="trending"
          items={trendingList}
          isLoading={loadingSections.trending}
        />
        <HomeSectionSlider
          title="Baru Diperbarui"
          sortBy="newest"
          items={latestList}
          isLoading={loadingSections.latest}
        />
      </div>

      <ScrollToTopButton />
    </div>
  );
}
