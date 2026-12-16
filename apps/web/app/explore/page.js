"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Loader2 } from "lucide-react";
import CatalogCard from "@/components/CatalogCard";
import ExploreFilterSidebar from "@/components/ExploreFilterSidebar";
import ExploreToolbar from "@/components/ExploreToolbar";
import Pagination from "@/components/ui/Pagination";
import {
  ALL_EXPLORE_GENRES as ALL_GENRES,
  fetchExploreCatalog,
  matchesSelectedFormat,
  matchesSelectedSource,
} from "@/lib/homeData";
import { isCanceledRequest } from "@/lib/apiError";
import useFilterStore, { buildExploreCacheKey } from "@/store/filterStore";

const ALL_GENRE_LOWER_MAP = new Map(
  ALL_GENRES.map((genre) => [genre.toLowerCase(), genre])
);
ALL_GENRE_LOWER_MAP.set("suspense", "Thriller");

function parseGenreParam(rawGenre) {
  if (!rawGenre) return [];
  const seen = new Set();
  const parsed = [];
  for (const token of String(rawGenre).split(",")) {
    const matched = ALL_GENRE_LOWER_MAP.get(token.trim().toLowerCase());
    if (matched && !seen.has(matched)) {
      seen.add(matched);
      parsed.push(matched);
    }
  }
  return parsed;
}

function buildExploreUrl({
  q = "",
  type = "all",
  genres = [],
  format = "Semua",
  source = "",
  sort = "popularity",
  page = 1,
} = {}) {
  const params = new URLSearchParams();
  const trimmedQ = String(q || "").trim();
  if (trimmedQ) params.set("q", trimmedQ);
  if (type === "anime" || type === "manga") params.set("type", type);
  if (Array.isArray(genres) && genres.length > 0) {
    params.set("genre", genres.join(","));
  }
  if (format && format !== "Semua") {
    params.set("format", format);
  }
  const trimmedSource = String(source || "").trim();
  if (trimmedSource) {
    params.set("source", trimmedSource);
  }
  if (sort && sort !== "popularity") {
    params.set("sort", sort);
  }
  const numericPage = Number(page) || 1;
  if (numericPage > 1) {
    params.set("page", String(numericPage));
  }
  const qs = params.toString();
  return qs ? `/explore/?${qs}` : "/explore/";
}

const FORMAT_OPTIONS_ALL = [
  "TV",
  "Movie",
  "OVA",
  "ONA",
  "Special",
  "Manhwa",
  "Manhua",
  "TV Special",
  "Light Novel",
  "Novel",
  "One-shot",
];
const FORMAT_OPTIONS_ANIME = [
  "TV",
  "Movie",
  "OVA",
  "ONA",
  "Special",
  "TV Special",
];
const FORMAT_OPTIONS_MANGA = ["Manhwa", "Manhua", "Light Novel", "Novel", "One-shot"];

const SORT_OPTIONS = [
  { value: "popularity", label: "Popularitas" },
  { value: "best", label: "Terbaik" },
  { value: "newest", label: "Terbaru" },
  { value: "trending", label: "Trending" },
];

function parseSortParam(rawSort) {
  const normalized = String(rawSort || "").trim().toLowerCase();
  if (normalized === "rating" || normalized === "top_rated") return "best";
  if (normalized === "latest") return "newest";
  if (SORT_OPTIONS.some((s) => s.value === normalized)) return normalized;
  return "popularity";
}

function parseFormatParam(rawFormat) {
  return (
    FORMAT_OPTIONS_ALL.find(
      (f) => f.toLowerCase() === String(rawFormat || "").toLowerCase()
    ) || "Semua"
  );
}

function parsePageParam(rawPage) {
  return Math.max(1, Number.parseInt(rawPage, 10) || 1);
}

function sameStringArray(a, b) {
  return (
    a.length === b.length && a.every((item, index) => item === b[index])
  );
}

const PAGINATION_PAUSE_CLICK_MS = 180;
const PAGINATION_PAUSE_BACK_MS = 260;
const PAGINATION_SCROLL_DURATION_MS = 850;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const qParam = searchParams.get("q") || "";
  const typeParam = searchParams.get("type") || "";
  const genreParam = searchParams.get("genre") || "";
  const formatParam = searchParams.get("format") || "";
  const sourceParam = searchParams.get("source") || "";
  const sortParam = searchParams.get("sort") || "";
  const pageParam = searchParams.get("page") || "";

  const getExploreCatalogCache = useFilterStore(
    (state) => state.getExploreCatalogCache
  );
  const setExploreCatalogCache = useFilterStore(
    (state) => state.setExploreCatalogCache
  );

  // State Filter Diterapkan (sumber request katalog & URL)
  const [selectedType, setSelectedType] = useState(() => {
    if (typeParam === "anime" || typeParam === "manga") return typeParam;
    return "all";
  });
  const [selectedGenres, setSelectedGenres] = useState(() =>
    parseGenreParam(genreParam)
  );
  const [selectedFormat, setSelectedFormat] = useState(() =>
    parseFormatParam(formatParam)
  );
  const [selectedSource, setSelectedSource] = useState(() =>
    String(sourceParam || "").trim()
  );

  // State Draft Filter Sidebar (tidak memicu request sebelum tombol "Terapkan Filter" ditekan)
  const [draftType, setDraftType] = useState(() => {
    if (typeParam === "anime" || typeParam === "manga") return typeParam;
    return "all";
  });
  const [draftGenres, setDraftGenres] = useState(() =>
    parseGenreParam(genreParam)
  );
  const [draftFormat, setDraftFormat] = useState(() =>
    parseFormatParam(formatParam)
  );

  // State Pencarian (searchInput = ketikan lokal, searchQuery = pencarian yang sudah dikirim)
  const [searchInput, setSearchInput] = useState(qParam);
  const [searchQuery, setSearchQuery] = useState(qParam);
  const [sortBy, setSortBy] = useState(() => parseSortParam(sortParam));

  // State Data & Loading dari Tenrai API
  const [catalogItems, setCatalogItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedCacheKey, setLoadedCacheKey] = useState("");
  const [currentPage, setCurrentPage] = useState(() =>
    parsePageParam(pageParam)
  );

  // State Mobile Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Referensi area pagination bawah & pengendali animasi scroll perlahan ke atas
  const paginationRef = useRef(null);
  const pendingPopScrollRef = useRef(false);
  const pendingBottomScrollPageRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const scrollRafRef = useRef(null);
  const cancelScrollCleanupRef = useRef(null);

  const activeCacheKey = useMemo(
    () =>
      buildExploreCacheKey({
        type: selectedType,
        query: searchQuery.trim(),
        genres: selectedGenres,
        format: selectedFormat,
        source: selectedSource,
        sortBy,
        page: currentPage,
      }),
    [selectedType, searchQuery, selectedGenres, selectedFormat, selectedSource, sortBy, currentPage]
  );

  const cancelPaginationScroll = useCallback(() => {
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
    if (scrollRafRef.current !== null) {
      window.cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = null;
    }
    if (cancelScrollCleanupRef.current) {
      cancelScrollCleanupRef.current();
      cancelScrollCleanupRef.current = null;
    }
  }, []);

  const startSlowScrollToTop = useCallback(() => {
    if (typeof window === "undefined") return;
    cancelPaginationScroll();

    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;
    const startY = window.scrollY;
    if (prefersReducedMotion || startY <= 2) {
      window.scrollTo(0, 0);
      return;
    }

    const handleUserInterrupt = () => {
      cancelPaginationScroll();
    };
    const handleKeyInterrupt = (e) => {
      if (
        ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(
          e.key
        )
      ) {
        cancelPaginationScroll();
      }
    };

    window.addEventListener("wheel", handleUserInterrupt, { passive: true });
    window.addEventListener("touchstart", handleUserInterrupt, { passive: true });
    window.addEventListener("keydown", handleKeyInterrupt);
    cancelScrollCleanupRef.current = () => {
      window.removeEventListener("wheel", handleUserInterrupt);
      window.removeEventListener("touchstart", handleUserInterrupt);
      window.removeEventListener("keydown", handleKeyInterrupt);
    };

    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / PAGINATION_SCROLL_DURATION_MS);
      const nextY = startY * (1 - easeInOutCubic(progress));
      window.scrollTo(0, Math.round(nextY));
      if (progress < 1) {
        scrollRafRef.current = window.requestAnimationFrame(step);
      } else {
        cancelPaginationScroll();
      }
    };
    scrollRafRef.current = window.requestAnimationFrame(step);
  }, [cancelPaginationScroll]);

  useEffect(() => {
    return () => cancelPaginationScroll();
  }, [cancelPaginationScroll]);

  // Kendalikan scrollRestoration selama berada di Jelajah agar restorasi bawaan browser tidak bentrok saat Back
  useEffect(() => {
    if (typeof window === "undefined" || !("scrollRestoration" in window.history)) {
      return undefined;
    }
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  // Tandai navigasi browser Back/Forward agar pagination tetap di bawah sejenak lalu scroll perlahan ke atas
  useEffect(() => {
    const handlePopState = () => {
      pendingPopScrollRef.current = true;
    };
    window.addEventListener("popstate", handlePopState, { capture: true });
    return () =>
      window.removeEventListener("popstate", handlePopState, { capture: true });
  }, []);

  // Sinkronisasi terpadu seluruh query URL (termasuk saat Back/Forward pagination)
  const prevUrlParamsRef = useRef({
    searchParamsKey,
    qParam,
    typeParam,
    genreParam,
    formatParam,
    sourceParam,
    sortParam,
    pageParam,
  });
  useEffect(() => {
    const prev = prevUrlParamsRef.current;
    if (prev.searchParamsKey === searchParamsKey) return;
    prevUrlParamsRef.current = {
      searchParamsKey,
      qParam,
      typeParam,
      genreParam,
      formatParam,
      sourceParam,
      sortParam,
      pageParam,
    };

    if (prev.qParam !== qParam) {
      setSearchInput(qParam);
      setSearchQuery(qParam);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("mojiji:explore-query-sync", { detail: { q: qParam } })
        );
      }
    }
    if (prev.typeParam !== typeParam) {
      const nextType =
        typeParam === "anime" || typeParam === "manga" ? typeParam : "all";
      setSelectedType(nextType);
      setDraftType(nextType);
    }
    if (prev.genreParam !== genreParam) {
      const nextGenres = parseGenreParam(genreParam);
      setSelectedGenres((curr) =>
        sameStringArray(curr, nextGenres) ? curr : nextGenres
      );
      setDraftGenres((curr) =>
        sameStringArray(curr, nextGenres) ? curr : nextGenres
      );
    }
    if (prev.formatParam !== formatParam) {
      const nextFmt = parseFormatParam(formatParam);
      setSelectedFormat(nextFmt);
      setDraftFormat(nextFmt);
    }
    if (prev.sourceParam !== sourceParam) {
      setSelectedSource(String(sourceParam || "").trim());
    }
    if (prev.sortParam !== sortParam) {
      setSortBy(parseSortParam(sortParam));
    }

    const prevPage = parsePageParam(prev.pageParam);
    const nextPage = parsePageParam(pageParam);
    setCurrentPage(nextPage);

    if (pendingPopScrollRef.current) {
      pendingPopScrollRef.current = false;
      if (prevPage !== nextPage) {
        pendingBottomScrollPageRef.current = nextPage;
      }
    }
  }, [
    searchParamsKey,
    qParam,
    typeParam,
    genreParam,
    formatParam,
    sourceParam,
    sortParam,
    pageParam,
  ]);

  // Ambil data katalog dengan cache store TTL 5 menit sebelum memanggil Tenrai API
  useEffect(() => {
    let isMounted = true;
    const trimmedQuery = searchQuery.trim();
    const cacheKey = activeCacheKey;

    const cached = getExploreCatalogCache(cacheKey);
    if (cached) {
      setCatalogItems(Array.isArray(cached.items) ? cached.items : []);
      setTotalPages(Math.max(1, Number(cached.pagination?.totalPages) || 1));
      setLoadedCacheKey(cacheKey);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    const loadCatalogData = async () => {
      try {
        const res = await fetchExploreCatalog({
          type: selectedType,
          query: trimmedQuery,
          genres: selectedGenres,
          format: selectedFormat,
          source: selectedSource,
          sortBy,
          page: currentPage,
          limit: 30,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const nextItems = Array.isArray(res) ? res : res?.items || [];
        const nextPagination = Array.isArray(res)
          ? { currentPage, totalPages: 1, hasNextPage: false }
          : res?.pagination || { currentPage, totalPages: 1, hasNextPage: false };

        setExploreCatalogCache(cacheKey, {
          items: nextItems,
          pagination: nextPagination,
        });

        if (isMounted) {
          setCatalogItems(nextItems);
          setTotalPages(Math.max(1, Number(nextPagination.totalPages) || 1));
          setLoadedCacheKey(cacheKey);
        }
      } catch (err) {
        if (isCanceledRequest(err, controller.signal)) {
          return;
        }
        if (isMounted) {
          setCatalogItems([]);
          setTotalPages(1);
          setLoadedCacheKey(cacheKey);
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadCatalogData();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [
    activeCacheKey,
    searchQuery,
    selectedType,
    selectedGenres,
    selectedFormat,
    selectedSource,
    sortBy,
    currentPage,
    getExploreCatalogCache,
    setExploreCatalogCache,
  ]);

  // Saat Back/Forward berpindah halaman pagination, tunggu data halaman target siap di DOM,
  // posisikan browser ke area pagination bawah, lalu perlahan scroll ke atas
  useEffect(() => {
    if (
      pendingBottomScrollPageRef.current !== currentPage ||
      isLoading ||
      loadedCacheKey !== activeCacheKey
    ) {
      return undefined;
    }

    const rafId = window.requestAnimationFrame(() => {
      if (pendingBottomScrollPageRef.current !== currentPage) return;
      pendingBottomScrollPageRef.current = null;
      cancelPaginationScroll();

      const el = paginationRef.current;
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (el) {
        const rect = el.getBoundingClientRect();
        const targetY = Math.min(
          maxScrollY,
          Math.max(0, window.scrollY + rect.bottom - window.innerHeight + 80)
        );
        window.scrollTo(0, targetY);
      } else {
        window.scrollTo(0, maxScrollY);
      }

      scrollTimerRef.current = window.setTimeout(() => {
        scrollTimerRef.current = null;
        startSlowScrollToTop();
      }, PAGINATION_PAUSE_BACK_MS);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [
    currentPage,
    isLoading,
    loadedCacheKey,
    activeCacheKey,
    cancelPaginationScroll,
    startSlowScrollToTop,
  ]);

  const handleClearSearch = useCallback(() => {
    pendingPopScrollRef.current = false;
    setSearchInput("");
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("mojiji:explore-query-sync", { detail: { q: "" } })
      );
    }
    if (!searchQuery.trim() && !qParam) return;
    setSearchQuery("");
    setCurrentPage(1);
    router.push(
      buildExploreUrl({
        q: "",
        type: selectedType,
        genres: selectedGenres,
        format: selectedFormat,
        source: selectedSource,
        sort: sortBy,
        page: 1,
      })
    );
  }, [
    router,
    searchQuery,
    qParam,
    selectedType,
    selectedGenres,
    selectedFormat,
    selectedSource,
    sortBy,
  ]);

  const handleClearSource = useCallback(() => {
    pendingPopScrollRef.current = false;
    setSelectedSource("");
    setCurrentPage(1);
    router.push(
      buildExploreUrl({
        q: searchQuery.trim(),
        type: selectedType,
        genres: selectedGenres,
        format: selectedFormat,
        source: "",
        sort: sortBy,
        page: 1,
      })
    );
  }, [router, searchQuery, selectedType, selectedGenres, selectedFormat, sortBy]);

  // Ketikan pada searchbar Jelajah hanya memperbarui input lokal (tanpa request per huruf)
  const handleSearchChange = (value) => {
    setSearchInput(value);
  };

  // Request pencarian baru dikirim saat Enter ditekan atau tombol Cari diklik
  const handleSearchSubmit = () => {
    pendingPopScrollRef.current = false;
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery.trim() && trimmed === qParam.trim()) return;
    setSearchQuery(trimmed);
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("mojiji:explore-query-sync", { detail: { q: trimmed } })
      );
    }
    router.push(
      buildExploreUrl({
        q: trimmed,
        type: selectedType,
        genres: selectedGenres,
        format: selectedFormat,
        source: selectedSource,
        sort: sortBy,
        page: 1,
      })
    );
  };

  // Toggle genre hanya memperbarui draft lokal sidebar (tanpa request)
  const handleDraftToggleGenre = (genre) => {
    setDraftGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  // Hapus 1 chip genre aktif langsung dari toolbar atas
  const handleRemoveAppliedGenre = (genre) => {
    pendingPopScrollRef.current = false;
    const nextGenres = selectedGenres.filter((g) => g !== genre);
    setSelectedGenres(nextGenres);
    setDraftGenres(nextGenres);
    setCurrentPage(1);
    router.replace(
      buildExploreUrl({
        q: searchQuery.trim(),
        type: selectedType,
        genres: nextGenres,
        format: selectedFormat,
        source: selectedSource,
        sort: sortBy,
        page: 1,
      }),
      { scroll: false }
    );
  };

  // Format yang tersedia sesuai draft Tipe yang sedang dipilih di sidebar
  const availableFormats = useMemo(() => {
    if (draftType === "anime") return FORMAT_OPTIONS_ANIME;
    if (draftType === "manga") return FORMAT_OPTIONS_MANGA;
    return FORMAT_OPTIONS_ALL;
  }, [draftType]);

  // Ganti draft Tipe di sidebar (tanpa langsung request; auto-sesuaikan draftFormat)
  const handleDraftTypeChange = (newType) => {
    setDraftType(newType);
    if (draftFormat !== "Semua") {
      const allowed =
        newType === "anime"
          ? FORMAT_OPTIONS_ANIME
          : newType === "manga"
            ? FORMAT_OPTIONS_MANGA
            : FORMAT_OPTIONS_ALL;
      if (!allowed.includes(draftFormat)) {
        setDraftFormat("Semua");
      }
    }
  };

  // Pilih draft Format di sidebar (tanpa langsung request)
  const handleDraftSelectFormat = (fmt) => {
    setDraftFormat((prev) => (prev === fmt ? "Semua" : fmt));
  };

  // Hapus chip Format aktif langsung dari toolbar atas
  const handleClearAppliedFormat = () => {
    pendingPopScrollRef.current = false;
    setSelectedFormat("Semua");
    setDraftFormat("Semua");
    setCurrentPage(1);
    router.replace(
      buildExploreUrl({
        q: searchQuery.trim(),
        type: selectedType,
        genres: selectedGenres,
        format: "Semua",
        source: selectedSource,
        sort: sortBy,
        page: 1,
      }),
      { scroll: false }
    );
  };

  // Terapkan seluruh filter draft dalam 1 kali request tunggal
  const handleApplyFilters = () => {
    pendingPopScrollRef.current = false;
    setSelectedType(draftType);
    setSelectedGenres(draftGenres);
    setSelectedFormat(draftFormat);
    setCurrentPage(1);
    router.replace(
      buildExploreUrl({
        q: searchQuery.trim(),
        type: draftType,
        genres: draftGenres,
        format: draftFormat,
        source: selectedSource,
        sort: sortBy,
        page: 1,
      }),
      { scroll: false }
    );
  };

  const resetAll = () => {
    pendingPopScrollRef.current = false;
    setSelectedType("all");
    setSelectedGenres([]);
    setSelectedFormat("Semua");
    setSelectedSource("");
    setDraftType("all");
    setDraftGenres([]);
    setDraftFormat("Semua");
    setSortBy("popularity");
    setSearchInput("");
    setSearchQuery("");
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("mojiji:explore-query-sync", { detail: { q: "" } })
      );
    }
    router.push("/explore/");
  };

  const sortedItems = useMemo(() => {
    const filtered = catalogItems.filter((item) => {
      const matchType = selectedType === "all" || item.type === selectedType;
      const matchGenre =
        selectedGenres.length === 0 ||
        selectedGenres.every((g) =>
          item.genres?.some(
            (ig) =>
              ig.toLowerCase() === g.toLowerCase() ||
              (g === "Thriller" && ig.toLowerCase() === "suspense")
          )
        );
      const matchFormat = matchesSelectedFormat(item.format, selectedFormat);
      const matchSource = matchesSelectedSource(item.source, selectedSource);
      return matchType && matchGenre && matchFormat && matchSource;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "best") return (b.score || 0) - (a.score || 0);
      if (sortBy === "newest") {
        const yearDiff = (Number(b.year) || 0) - (Number(a.year) || 0);
        return yearDiff !== 0 ? yearDiff : (b.id || 0) - (a.id || 0);
      }
      return 0;
    });
  }, [catalogItems, selectedType, selectedGenres, selectedFormat, selectedSource, sortBy]);

  const activeFilterCount =
    (selectedType !== "all" ? 1 : 0) +
    selectedGenres.length +
    (selectedFormat !== "Semua" ? 1 : 0) +
    (selectedSource ? 1 : 0);

  const draftFilterCount =
    (draftType !== "all" ? 1 : 0) +
    draftGenres.length +
    (draftFormat !== "Semua" ? 1 : 0) +
    (selectedSource ? 1 : 0);

  const hasPendingFilterChanges =
    draftType !== selectedType ||
    draftFormat !== selectedFormat ||
    !sameStringArray([...draftGenres].sort(), [...selectedGenres].sort());

  return (
    <div className="flex-1 min-w-0 bg-bg text-text min-h-[calc(100dvh-4rem)] selection:bg-accent/30 selection:text-text pb-24 md:pb-80 lg:pb-96">
      <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:flex lg:items-start lg:gap-7 xl:gap-8">
        {/* Sidebar Filter Kiri (Mode Staged dengan Tombol Terapkan Filter) */}
        <ExploreFilterSidebar
          selectedType={draftType}
          onTypeChange={handleDraftTypeChange}
          genres={ALL_GENRES}
          selectedGenres={draftGenres}
          onToggleGenre={handleDraftToggleGenre}
          formats={availableFormats}
          selectedFormat={draftFormat}
          onSelectFormat={handleDraftSelectFormat}
          activeFilterCount={activeFilterCount}
          draftFilterCount={draftFilterCount}
          hasPendingChanges={hasPendingFilterChanges}
          onApply={handleApplyFilters}
          onReset={resetAll}
          mobileOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        {/* Area Konten Utama */}
        <div className="flex-1 min-w-0">
          <div className="space-y-3 sm:space-y-5">
            <ExploreToolbar
              headerContent={
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-text tracking-tight leading-tight font-heading select-none">
                  Jelajah Katalog
                </h1>
              }
              leftMeta={
                <span className="text-[11px] sm:text-xs font-semibold text-text truncate">
                  Menampilkan {sortedItems.length} judul
                </span>
              }
              searchInput={searchInput}
              appliedSearchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              onSearchSubmit={handleSearchSubmit}
              onClearSearch={handleClearSearch}
              sourceFilter={selectedSource}
              onClearSource={handleClearSource}
              selectedGenres={selectedGenres}
              onRemoveGenre={handleRemoveAppliedGenre}
              selectedFormat={selectedFormat}
              onClearFormat={handleClearAppliedFormat}
              onResetFilters={resetAll}
              sortBy={sortBy}
              sortOptions={SORT_OPTIONS}
              onSortChange={(nextSort) => {
                pendingPopScrollRef.current = false;
                setSortBy(nextSort);
                setCurrentPage(1);
                router.replace(
                  buildExploreUrl({
                    q: searchQuery.trim(),
                    type: selectedType,
                    genres: selectedGenres,
                    format: selectedFormat,
                    source: selectedSource,
                    sort: nextSort,
                    page: 1,
                  }),
                  { scroll: false }
                );
              }}
              activeFilterCount={activeFilterCount}
              onOpenMobileSidebar={() => setSidebarOpen(true)}
              isLoading={isLoading}
            />

            {/* Grid Katalog */}
            {isLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(156px,1fr))] sm:gap-3.5">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex flex-col overflow-hidden rounded-lg sm:rounded-xl bg-surface border border-border shadow-sm animate-pulse"
                  >
                    <div className="aspect-[3/4] w-full bg-surface-2" />
                    <div className="p-1.5 sm:p-3 space-y-1.5 sm:space-y-2 border-t border-border">
                      <div className="h-3.5 bg-surface-2 rounded w-4/5" />
                      <div className="flex justify-between">
                        <div className="h-2.5 sm:h-3 bg-surface-2 rounded w-1/3" />
                        <div className="h-2.5 sm:h-3 bg-surface-2 rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 py-16 text-center shadow-sm">
                <h3 className="text-base font-black text-text tracking-tight font-heading">
                  Tidak Ada Judul yang ditemukan
                </h3>
                {searchQuery.trim() && (
                  <p className="mt-1 max-w-sm text-xs text-text-2 leading-relaxed">
                    Tidak ada judul yang cocok dengan &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
                <button
                  type="button"
                  onClick={resetAll}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset Semua Filter</span>
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(156px,1fr))] sm:gap-3.5">
                  {sortedItems.map((item) => (
                    <CatalogCard
                      key={`${item.type}-${item.id}`}
                      item={item}
                      compactMobile
                    />
                  ))}
                </div>

                <div ref={paginationRef} className="pt-6 pb-2 sm:pt-8 sm:pb-4 space-y-3 sm:space-y-4">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    activeColor="primary"
                    onPageChange={(newPage) => {
                      const safeNextPage = Math.max(1, Number(newPage) || 1);
                      if (safeNextPage === currentPage) return;
                      pendingPopScrollRef.current = false;
                      pendingBottomScrollPageRef.current = null;
                      cancelPaginationScroll();
                      setCurrentPage(safeNextPage);
                      router.push(
                        buildExploreUrl({
                          q: searchQuery.trim(),
                          type: selectedType,
                          genres: selectedGenres,
                          format: selectedFormat,
                          source: selectedSource,
                          sort: sortBy,
                          page: safeNextPage,
                        }),
                        { scroll: false }
                      );
                      scrollTimerRef.current = window.setTimeout(() => {
                        scrollTimerRef.current = null;
                        startSlowScrollToTop();
                      }, PAGINATION_PAUSE_CLICK_MS);
                    }}
                    className="pt-0 pb-0"
                  />
                  {totalPages > 1 && (
                    <p className="text-center text-xs font-medium text-text-2 tabular-nums">
                      Halaman {currentPage} dari {totalPages}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg flex items-center justify-center">
          <Loader2 size={28} className="animate-spin text-primary" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
