"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  LayoutGrid,
  List,
} from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import SearchInput from "@/components/ui/SearchInput";
import SegmentedSwitch from "@/components/ui/SegmentedSwitch";
import Tag from "@/components/ui/Tag";
import { Button } from "@/components/ui/button";
import TrackerEditModal from "@/components/TrackerEditModal";
import TrackerDeleteDialog from "@/components/tracker/TrackerDeleteDialog";
import {
  TrackerGridCard,
  TrackerListRow,
  getStatusLabel,
} from "@/components/tracker/TrackerCards";
import {
  resolveTrackerTotal,
  calculateProgressPercent,
} from "@/lib/trackerHelper";
import useFilterStore from "@/store/filterStore";
import useTrackerStore, { getTrackerCompositeKey } from "@/store/trackerStore";

// Status filter tabs dalam Bahasa Inggris (Urutan: All - Plan - Watching - Reading - On-Hold - Dropped - Completed)
const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "plan", label: "Plan" },
  { key: "watching", label: "Watching" },
  { key: "reading", label: "Reading" },
  { key: "on_hold", label: "On-Hold" },
  { key: "dropped", label: "Dropped" },
  { key: "completed", label: "Completed" },
];

const TYPE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "anime", label: "Anime" },
  { id: "manga", label: "Manga" },
];

const VIEW_MODES = [
  { id: "grid", label: <LayoutGrid size={16} />, ariaLabel: "Tampilan Grid", title: "Tampilan Grid" },
  { id: "list", label: <List size={16} />, ariaLabel: "Tampilan List", title: "Tampilan List" },
];

const ITEMS_PER_PAGE = 24;

export default function TrackerList({ onStatsChange, onEmptyExploreClick }) {
  const items = useTrackerStore((state) => state.items);
  const hasFetched = useTrackerStore((state) => state.hasFetched);
  const isLoading = useTrackerStore((state) => state.isLoading);
  const isRefreshing = useTrackerStore((state) => state.isRefreshing);
  const error = useTrackerStore((state) => state.error);
  const fetchTrackerList = useTrackerStore((state) => state.fetchTrackerList);
  const updateTrackerItem = useTrackerStore((state) => state.updateTrackerItem);
  const incrementTrackerItem = useTrackerStore((state) => state.incrementTrackerItem);
  const deleteTrackerItem = useTrackerStore((state) => state.deleteTrackerItem);

  const showLoading = isLoading || (!hasFetched && !error);

  const trackerFilters = useFilterStore((state) => state.trackerFilters);
  const hasHydratedTrackerFilters = useFilterStore(
    (state) => state.hasHydratedTrackerFilters
  );
  const hydrateTrackerFilters = useFilterStore(
    (state) => state.hydrateTrackerFilters
  );
  const setTrackerFilters = useFilterStore((state) => state.setTrackerFilters);
  const { activeStatus, activeType, viewMode, currentPage } = trackerFilters;
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [toast, setToast] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [pendingFocusKey, setPendingFocusKey] = useState(null);
  const [highlightedKey, setHighlightedKey] = useState(null);

  useEffect(() => {
    hydrateTrackerFilters();
  }, [hydrateTrackerFilters]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const rawFocus = params.get("focus")?.trim().toLowerCase();
    if (!rawFocus) return;
    setPendingFocusKey(rawFocus);
    params.delete("focus");
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  // Sinkronkan item modal aktif dengan data terbaru di state items
  const activeModalItem = useMemo(() => {
    if (!editingItem) return null;
    return items.find((it) => it.id === editingItem.id) || editingItem;
  }, [items, editingItem]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Ambil data tracker terpusat dari store (manfaatkan cache jika masih segar)
  const handleRefreshTrackers = useCallback(() => {
    fetchTrackerList({ force: true }).catch(() => { });
  }, [fetchTrackerList]);

  useEffect(() => {
    fetchTrackerList().catch(() => { });
  }, [fetchTrackerList]);

  // Hitung statistik realtime untuk 4 Kartu Metrik Dashboard
  const stats = useMemo(() => {
    const total = items.length;
    const animeCount = items.filter((i) => (i.mediaType || i.media_type || "anime").toLowerCase() === "anime").length;
    const mangaCount = items.filter((i) => (i.mediaType || i.media_type) === "manga").length;
    const watching = items.filter((i) => i.status === "watching").length;
    const reading = items.filter((i) => i.status === "reading").length;
    const activeCount = watching + reading;
    const completed = items.filter((i) => i.status === "completed").length;
    const dropped = items.filter((i) => i.status === "dropped").length;
    const plan = items.filter((i) => ["plan", "plan_to_watch", "planned"].includes(i.status)).length;
    const onHold = items.filter((i) => ["on_hold", "paused"].includes(i.status)).length;
    const queueCount = plan + onHold;
    return {
      total,
      animeCount,
      mangaCount,
      activeCount,
      watching,
      reading,
      completed,
      dropped,
      queueCount,
      plan,
      onHold,
    };
  }, [items]);

  // Kirim statistik ke parent jika disediakan
  useEffect(() => {
    if (onStatsChange) {
      onStatsChange(stats);
    }
  }, [stats, onStatsChange]);

  // Simpan perubahan resmi dari modal TrackerEditModal dalam SATU request tunggal via store
  const handleSaveTracker = async (item, newStatus, newProgress) => {
    const statusChanged = item.status !== newStatus;
    const progressChanged = Number(item.progress) !== Number(newProgress);

    // Jika tidak ada perubahan sama sekali, tidak perlu memanggil API
    if (!statusChanged && !progressChanged) return;

    const nextProgress = Number(newProgress) || 0;
    const mediaType = (item.mediaType || item.media_type || "anime").toLowerCase();
    const resolvedTotal = item.total || resolveTrackerTotal(item);

    setActionLoadingId(item.id);

    try {
      await updateTrackerItem(item.id, newStatus, nextProgress, resolvedTotal);

      const unit = mediaType === "manga" ? "Chapter" : "Episode";
      setToast({
        type: "success",
        message: `Perubahan "${item.title || "Item"}" berhasil disimpan (${getStatusLabel(
          newStatus,
          mediaType
        )}, ${unit} ${nextProgress})!`,
      });
    } catch (err) {
      const errorMessage =
        err?.isOffline || err?.status === 503 || err?.error?.code === "SERVER_OFFLINE"
          ? "Koneksi terputus. Perubahan dibatalkan."
          : err?.error?.message || "Gagal menyimpan perubahan status & progres.";

      setToast({
        type: "error",
        message: errorMessage,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Tambah progres +1 cepat (1 klik, Optimistic UI dengan rollback) via POST /api/tracker/:id/increment
  const handleIncrement = async (item) => {
    if (!item || actionLoadingId === item.id) return;

    const mediaType = (item.mediaType || item.media_type || "anime").toLowerCase();
    const resolvedTotal = resolveTrackerTotal(item);
    const total = resolvedTotal > 0 ? resolvedTotal : Number(item.total) || 0;
    const currentProgress = Number(item.progress) || 0;
    const unit = mediaType === "manga" ? "Chapter" : "Episode";

    if (total > 0 && currentProgress >= total) {
      setToast({
        type: "info",
        message: `"${item.title || "Item"}" sudah mencapai batas maksimal (${unit} ${total}).`,
      });
      return;
    }

    setActionLoadingId(item.id);

    try {
      const result = await incrementTrackerItem(item.id, total);
      const nextProgress =
        typeof result?.data?.progress === "number"
          ? result.data.progress
          : currentProgress + 1;
      const nextStatus = result?.data?.status || result?.nextStatus || item.status;
      const completedNote =
        String(nextStatus).toLowerCase() === "completed" ? " (Completed)" : "";

      setToast({
        type: "success",
        message: `Progres "${item.title || "Item"}" naik ke ${unit} ${nextProgress}${completedNote}.`,
      });
    } catch (err) {
      const errorMessage =
        err?.isOffline || err?.status === 503 || err?.error?.code === "SERVER_OFFLINE"
          ? "Gagal menyimpan progres, silakan coba lagi."
          : err?.error?.message || "Gagal menambah progres. Perubahan dibatalkan.";

      setToast({
        type: "error",
        message: errorMessage,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Hapus memanggil DELETE /api/tracker/:id via store
  const handleDelete = async (id, title) => {
    setActionLoadingId(id);
    try {
      await deleteTrackerItem(id);
      setItemToDelete(null);
      if (editingItem?.id === id) {
        setEditingItem(null);
      }
      setToast({
        type: "success",
        message: `"${title || "Item"}" berhasil dihapus dari tracker.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        message: err?.error?.message || "Gagal menghapus item dari tracker.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Saring berdasarkan status, tipe, dan kata kunci
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Filter Status
      const itemStatus = String(item.status || "").toLowerCase();
      let statusMatch = true;
      if (activeStatus === "all") {
        statusMatch = true;
      } else if (activeStatus === "plan") {
        statusMatch = ["plan", "plan_to_watch", "planned"].includes(itemStatus);
      } else if (activeStatus === "on_hold") {
        statusMatch = ["on_hold", "paused"].includes(itemStatus);
      } else if (activeStatus === "completed") {
        statusMatch = ["completed", "finished"].includes(itemStatus);
      } else {
        statusMatch = itemStatus === activeStatus;
      }

      // Filter Tipe (Anime vs Manga)
      const mediaType = (item.mediaType || item.media_type || "anime").toLowerCase();
      const typeMatch = activeType === "all" ? true : mediaType === activeType;

      // Filter Pencarian Judul
      const q = searchQuery.trim().toLowerCase();
      const titleMatch = q
        ? String(item.title || "").toLowerCase().includes(q)
        : true;

      return statusMatch && typeMatch && titleMatch;
    });
  }, [items, activeStatus, activeType, searchQuery]);

  // Filter status yang relevan dengan tipe yang aktif (Anime -> Watching, Manga -> Reading)
  const availableStatusFilters = useMemo(() => {
    return STATUS_FILTERS.filter((tab) => {
      if (activeType === "anime" && tab.key === "reading") return false;
      if (activeType === "manga" && tab.key === "watching") return false;
      return true;
    });
  }, [activeType]);

  const isSevenStatusTabs = availableStatusFilters.length === 7;

  // Pagination client-side (20 item per halaman agar Grid & List tetap rapi)
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredItems, safeCurrentPage]);

  const handlePageChange = (page) => {
    const bounded = Math.min(Math.max(1, page), totalPages);
    setTrackerFilters({ currentPage: bounded });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cek apakah ada minimal 1 item di tracker untuk tipe yang aktif (Semua/Anime/Manga)
  const hasTypeItems = useMemo(() => {
    if (activeType === "all") return items.length > 0;
    return items.some(
      (item) => (item.mediaType || item.media_type || "anime").toLowerCase() === activeType
    );
  }, [items, activeType]);

  // Jika belum ada item sama sekali di tipe aktif, kunci status ke "all"
  useEffect(() => {
    if (!showLoading && !hasTypeItems && activeStatus !== "all") {
      setTrackerFilters({ activeStatus: "all", currentPage: 1 });
    }
  }, [showLoading, hasTypeItems, activeStatus, setTrackerFilters]);

  // Arahkan filter & halaman ke kartu target saat masuk dari section Lanjut Tracker (?focus=...)
  useEffect(() => {
    if (!pendingFocusKey || !hasHydratedTrackerFilters || showLoading) return;

    const findMatchIndex = (list) =>
      list.findIndex((it) => {
        const mType = (it.mediaType || it.media_type || "anime").toLowerCase();
        const mId = it.malId ?? it.mal_id ?? "";
        return (
          getTrackerCompositeKey(mType, mId) === pendingFocusKey ||
          String(it.id).toLowerCase() === pendingFocusKey
        );
      });

    const idxInAll = findMatchIndex(items);
    if (idxInAll === -1) {
      setPendingFocusKey(null);
      return;
    }

    const targetItem = items[idxInAll];
    const targetFocusKey = getTrackerCompositeKey(
      targetItem.mediaType || targetItem.media_type || "anime",
      targetItem.malId ?? targetItem.mal_id ?? targetItem.id
    );

    const idxInFiltered = findMatchIndex(filteredItems);
    if (idxInFiltered === -1) {
      const targetPage = Math.floor(idxInAll / ITEMS_PER_PAGE) + 1;
      setSearchQuery("");
      setTrackerFilters({
        activeType: "all",
        activeStatus: "all",
        currentPage: targetPage,
      });
      return;
    }

    const targetPage = Math.floor(idxInFiltered / ITEMS_PER_PAGE) + 1;
    if (safeCurrentPage !== targetPage) {
      setTrackerFilters({ currentPage: targetPage });
      return;
    }

    setPendingFocusKey(null);
    setHighlightedKey(targetFocusKey);
  }, [
    pendingFocusKey,
    hasHydratedTrackerFilters,
    showLoading,
    items,
    filteredItems,
    safeCurrentPage,
    setTrackerFilters,
  ]);

  // Scroll halus dan beri sorotan sementara pada kartu yang dituju
  useEffect(() => {
    if (!highlightedKey || typeof window === "undefined") return;

    let rafId = null;
    let scrollTimerId = null;
    rafId = window.requestAnimationFrame(() => {
      scrollTimerId = setTimeout(() => {
        const targetEl = Array.from(
          document.querySelectorAll("[data-tracker-focus]")
        ).find(
          (el) => el.getAttribute("data-tracker-focus") === highlightedKey
        );
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 60);
    });

    const clearTimerId = setTimeout(() => {
      setHighlightedKey(null);
    }, 2600);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (scrollTimerId !== null) clearTimeout(scrollTimerId);
      clearTimeout(clearTimerId);
    };
  }, [highlightedKey]);

  // Tutup konfirmasi hapus modal dengan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && itemToDelete && !actionLoadingId) {
        setItemToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [itemToDelete, actionLoadingId]);

  // Handler ganti tipe (Semua / Anime / Manga): otomatis sesuaikan status menonton/membaca
  const handleTypeChange = (newType) => {
    const patch = { activeType: newType, currentPage: 1 };
    if (newType === "anime" && activeStatus === "reading") {
      patch.activeStatus = "watching";
    } else if (newType === "manga" && activeStatus === "watching") {
      patch.activeStatus = "reading";
    }
    setTrackerFilters(patch);
  };

  // Konten Empty State dinamis: membedakan saat belum ada item vs saat filter status kosong
  const getEmptyStateContent = () => {
    const isManga = activeType === "manga";
    const isAll = activeType === "all";
    const mediaName = isAll ? "anime maupun manga" : isManga ? "manga" : "anime";

    // Kasus 1: Tracker benar-benar masih kosong sama sekali (items.length === 0)
    if (items.length === 0) {
      return {
        title: "Tidak ada item di tracker",
        description: null,
        action: (
          <Link
            href="/explore/"
            onClick={onEmptyExploreClick}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-6 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-xs transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer"
          >
            <span>Jelajahi Katalog</span>
          </Link>
        ),
      };
    }

    // Kasus 2: User sudah punya item di tracker, namun tipe yang dipilih (Anime/Manga) belum ada
    if (!hasTypeItems) {
      return {
        title: `Belum ada ${mediaName} di tracker Anda`,
        description: null,
        action: null,
      };
    }

    const emptyLinkActionClass =
      "bg-transparent border-0 p-0 text-xs sm:text-sm font-semibold text-text-2 underline underline-offset-4 decoration-text-2/50 hover:text-accent hover:decoration-accent focus-visible:text-accent focus-visible:decoration-accent focus-visible:outline-none transition-colors";

    // Kasus 3: Hasil pencarian kata kunci kosong
    if (searchQuery) {
      return {
        title: "Tidak ada hasil pencarian",
        description: null,
        action: (
          <Button
            variant="unstyled"
            size="none"
            onClick={() => {
              setSearchQuery("");
              setTrackerFilters({ currentPage: 1 });
            }}
            className={emptyLinkActionClass}
          >
            <span>Hapus Pencarian</span>
          </Button>
        ),
      };
    }

    // Kasus 4: Filter status aktif tidak memiliki item sama sekali
    const targetSubject = isAll ? "koleksi" : mediaName;
    const statusMap = {
      plan: {
        title: `Belum ada ${targetSubject} di Plan`,
      },
      watching: {
        title: "Belum ada anime yang sedang ditonton",
      },
      reading: {
        title: "Belum ada manga yang sedang dibaca",
      },
      on_hold: {
        title: `Belum ada ${targetSubject} yang ditunda`,
      },
      completed: {
        title: `Belum ada ${targetSubject} yang selesai`,
      },
      dropped: {
        title: `Belum ada ${targetSubject} yang di-drop`,
      },
    };

    const currentStatusInfo = statusMap[activeStatus] || {
      title: `Tidak ada ${targetSubject} di status ini`,
    };

    return {
      title: currentStatusInfo.title,
      description: null,
      action: (
        <Button
          variant="unstyled"
          size="none"
          onClick={() => {
            setTrackerFilters({ activeStatus: "all", currentPage: 1 });
          }}
          className={emptyLinkActionClass}
        >
          <span>Tampilkan Semua {isAll ? "Koleksi" : isManga ? "Manga" : "Anime"}</span>
        </Button>
      ),
    };
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman Selaras dengan Beranda & Jelajah */}
      <header className="flex flex-row items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-text tracking-tight leading-tight font-heading select-none">
          Koleksi Tracker
        </h1>

        <Link
          href="/reminder/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface hover:bg-surface-2 hover:border-border-hover px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-text shadow-xs transition-colors select-none"
        >
          <Bell size={14} className="text-primary-text dark:text-primary shrink-0" />
          <span>Pengingat</span>
        </Link>
      </header>

      {/* Toast Notification Floating Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs font-semibold text-text shadow-md transition-all sm:text-sm"
        >
          {toast.type === "success" ? (
            <CheckCircle2 size={16} className="text-accent" />
          ) : toast.type === "info" ? (
            <AlertCircle size={16} className="text-accent" />
          ) : (
            <AlertCircle size={16} className="text-destructive" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 rounded-lg p-1 text-text-2 hover:bg-surface-2 hover:text-text cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Bar Kontrol Filter Status, Tipe, & Pencarian dengan baris pembatas rapi */}
      {!showLoading && (
        <div className="border-y border-border/70 py-2.5 sm:py-3.5 space-y-2 sm:space-y-3">
          {/* Row 1: Tipe Switcher & ringkasan jumlah hasil */}
          <div className="flex items-center justify-between gap-3">
            <SegmentedSwitch
              options={TYPE_FILTERS}
              value={activeType}
              onChange={handleTypeChange}
              variant="primary"
              size="xxs"
              rounded="md"
              disabled={items.length === 0}
              disabledTitle="Tambahkan setidaknya 1 item ke tracker untuk beralih tipe"
              className="flex-1 sm:flex-none sm:w-48"
              ariaLabel="Filter Tipe Koleksi"
            />
            {items.length > 0 && (
              <span className="shrink-0 text-[11px] sm:text-xs font-medium text-text-2 tabular-nums">
                {filteredItems.length} judul
              </span>
            )}
          </div>

          {/* Row 2: Status Filter Tabs (Grid simetris rata penuh di mobile, inline flex di sm+) */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 sm:gap-3">
            {/* Status Filter Tabs */}
            <div
              className={`grid gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5 min-w-0 lg:shrink-0 ${
                isSevenStatusTabs ? "grid-cols-12" : "grid-cols-3"
              }`}
            >
              {availableStatusFilters.map((tab, idx) => {
                const isActive = activeStatus === tab.key;
                const isAccessible = hasTypeItems;
                const mobileSpanClass = isSevenStatusTabs
                  ? idx < 4
                    ? "col-span-3"
                    : "col-span-4"
                  : "";
                return (
                  <Tag
                    key={tab.key}
                    as="button"
                    type="button"
                    size="box"
                    variant={!isAccessible ? "outline" : isActive ? "primary" : "surface"}
                    disabled={!isAccessible}
                    aria-pressed={isActive}
                    onClick={() => {
                      if (isAccessible) {
                        setTrackerFilters({ activeStatus: tab.key, currentPage: 1 });
                      }
                    }}
                    className={`h-7 sm:h-auto w-full sm:w-auto justify-center rounded-md px-1.5 py-0 text-[10px] sm:px-3 sm:py-1.5 sm:text-xs whitespace-nowrap transition-all ${mobileSpanClass} ${!isAccessible
                      ? "opacity-40 cursor-not-allowed select-none pointer-events-none"
                      : "cursor-pointer active:scale-95"
                      }`}
                    title={
                      !isAccessible
                        ? "Tambahkan setidaknya 1 item ke tracker untuk mengakses filter status"
                        : undefined
                    }
                  >
                    {tab.label}
                  </Tag>
                );
              })}
            </div>

            {/* Kontrol Saring Koleksi Compact & Toggle Grid/List View di Pojok Kanan */}
            <div className="flex items-center gap-2 sm:gap-2.5 w-full lg:w-auto justify-between lg:justify-end shrink-0">
              <SearchInput
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (currentPage !== 1) {
                    setTrackerFilters({ currentPage: 1 });
                  }
                }}
                onClear={() => {
                  setSearchQuery("");
                  if (currentPage !== 1) {
                    setTrackerFilters({ currentPage: 1 });
                  }
                }}
                variant="surface"
                disabled={items.length === 0}
                placeholder="Saring koleksi..."
                clearAriaLabel="Hapus pencarian koleksi"
                className="flex-1 h-8 sm:h-9 sm:flex-none sm:w-52 lg:w-56"
                title={
                  items.length === 0
                    ? "Tambahkan setidaknya 1 item ke tracker untuk menyaring koleksi"
                    : undefined
                }
              />

              <SegmentedSwitch
                options={VIEW_MODES}
                value={viewMode}
                onChange={(nextMode) => setTrackerFilters({ viewMode: nextMode })}
                variant="primary"
                size="xxs"
                rounded="md"
                disabled={items.length === 0}
                disabledTitle="Tambahkan setidaknya 1 item ke tracker untuk mengubah tampilan"
                className="w-[68px] sm:w-20 shrink-0"
                ariaLabel="Mode Tampilan Koleksi"
              />
            </div>
          </div>
        </div>
      )}

      {/* State Error */}
      {error && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-surface p-4 text-xs sm:text-sm text-text shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive border border-destructive/30">
              <AlertCircle size={18} />
            </div>
            <span className="font-medium leading-relaxed">{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRefreshTrackers}
            className="inline-flex items-center gap-1.5 rounded-xl bg-destructive hover:bg-destructive/90 px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <RefreshCw size={12} className={isLoading || isRefreshing ? "animate-spin" : ""} />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* State Memuat (Loading Shimmer Skeleton - Menyesuaikan Mode Grid / List) */}
      {showLoading &&
        (viewMode === "list" ? (
          <div className="overflow-hidden rounded-md border border-border bg-surface shadow-sm divide-y divide-border">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="flex items-stretch md:items-center gap-2.5 sm:gap-3 px-2.5 py-2.5 sm:px-4 sm:py-3 animate-pulse"
              >
                <div className="h-[70px] w-[50px] md:h-15 md:w-11 shrink-0 rounded-md bg-surface-2" />
                <div className="flex-1 flex flex-col justify-between gap-1 md:block md:space-y-2 min-w-0">
                  <div className="h-4 w-3/4 sm:w-1/3 rounded bg-surface-2" />
                  <div className="h-5 w-24 rounded-sm bg-surface-2/60" />
                  <div className="flex items-end justify-between gap-2.5 md:hidden">
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2.5 w-20 rounded bg-surface-2/50" />
                      <div className="h-1 w-full rounded-full bg-surface-2/40" />
                    </div>
                    <div className="flex gap-1">
                      <div className="h-6 w-6 rounded-md bg-surface-2/70" />
                      <div className="h-6 w-6 rounded-md bg-surface-2/50" />
                      <div className="h-6 w-6 rounded-md bg-surface-2/50" />
                    </div>
                  </div>
                </div>
                <div className="hidden md:flex gap-1.5 shrink-0">
                  <div className="h-8 w-20 rounded-md bg-surface-2/70" />
                  <div className="h-8 w-18 rounded-md bg-surface-2/50" />
                  <div className="h-8 w-8 rounded-md bg-surface-2/50" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-3.5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
              <div
                key={i}
                className="flex flex-col overflow-hidden rounded-lg sm:rounded-xl border border-border bg-surface shadow-sm animate-pulse"
              >
                <div className="aspect-[3/4] sm:aspect-[4/5] w-full bg-surface-2" />
                <div className="space-y-1.5 border-t border-border p-1.5 sm:p-2.5">
                  <div className="h-[18px] w-16 rounded-sm bg-surface-2 sm:hidden" />
                  <div className="h-3.5 w-4/5 rounded bg-surface-2" />
                  <div className="h-3 w-1/2 rounded bg-surface-2/60" />
                  <div className="h-1 w-full rounded-full bg-surface-2/50" />
                  <div className="flex gap-1 sm:gap-1.5 pt-1.5 border-t border-border/60">
                    <div className="h-6 sm:h-7 flex-1 rounded-md bg-surface-2/70" />
                    <div className="h-6 sm:h-7 flex-1 sm:flex-none sm:w-7 rounded-md bg-surface-2/50" />
                    <div className="h-6 sm:h-7 flex-1 sm:flex-none sm:w-7 rounded-md bg-surface-2/50" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* State Kosong (Dinamis - Hanya Judul & Tombol Aksi) */}
      {!showLoading && !error && filteredItems.length === 0 && (() => {
        const emptyState = getEmptyStateContent();
        return (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-4 py-14 text-center shadow-sm">
            <h3 className="text-base font-black text-text sm:text-lg tracking-tight font-heading">
              {emptyState.title}
            </h3>
            {emptyState.action && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {emptyState.action}
              </div>
            )}
          </div>
        );
      })()}

      {/* Kartu Tracker: Grid / List Mode & Pagination */}
      {!showLoading && filteredItems.length > 0 && (() => {
        const RowOrCard = viewMode === "list" ? TrackerListRow : TrackerGridCard;
        const itemNodes = paginatedItems.map((item) => {
          const mediaType = (item.mediaType || item.media_type || "anime").toLowerCase();
          const malId = item.malId || item.mal_id;
          const focusKey = getTrackerCompositeKey(mediaType, malId ?? item.id);
          const poster = item.imageUrl || item.image_url;
          const progress = Number(item.progress) || 0;
          const resolvedTotal = resolveTrackerTotal(item);
          const total = resolvedTotal > 0 ? resolvedTotal : Number(item.total) || 0;
          const percent = calculateProgressPercent(progress, total, item.status);

          return (
            <RowOrCard
              key={item.id}
              item={item}
              mediaType={mediaType}
              detailHref={`/detail/?type=${mediaType}&id=${malId}`}
              poster={poster}
              progress={progress}
              total={total}
              percent={percent}
              isActionLoading={actionLoadingId === item.id}
              focusKey={focusKey}
              isHighlighted={highlightedKey === focusKey}
              onIncrement={handleIncrement}
              onEdit={setEditingItem}
              onDelete={setItemToDelete}
            />
          );
        });

        return (
          <div className="space-y-2">
            {viewMode === "list" ? (
              <div className="overflow-hidden rounded-md border border-border bg-surface shadow-sm">
                {/* Header Kolom Tabel untuk Desktop */}
                <div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_124px_170px_244px] items-center gap-4 border-b border-border bg-surface-2/70 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-text">
                  <span>Judul</span>
                  <span>Status</span>
                  <span>Progres</span>
                  <span>Aksi</span>
                </div>

                <div className="divide-y divide-border">{itemNodes}</div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:gap-3.5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {itemNodes}
              </div>
            )}

            <Pagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={filteredItems.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
              activeColor="primary"
              rounded="md"
              ariaLabel="Navigasi Halaman Tracker"
              className="space-y-3 pt-4 pb-2"
            />
          </div>
        );
      })()}

      {/* Pop-up Dialog Modal Konfirmasi Hapus Tracker */}
      <TrackerDeleteDialog
        item={itemToDelete}
        isDeleting={Boolean(itemToDelete && actionLoadingId === itemToDelete.id)}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
      />

      {/* Pop-up Modal Cepat Ubah Status & Kelola Progres */}
      {activeModalItem && (
        <TrackerEditModal
          item={activeModalItem}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveTracker}
          onDelete={handleDelete}
          isLoading={actionLoadingId === activeModalItem.id}
        />
      )}
    </div>
  );
}
