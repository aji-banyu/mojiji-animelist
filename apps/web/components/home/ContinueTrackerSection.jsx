"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import TrackerEditModal from "@/components/TrackerEditModal";
import HomeSectionHeader from "@/components/home/HomeSectionHeader";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import { saveHomeReturnState } from "@/lib/homeScrollState";
import {
  calculateProgressPercent,
  getTrackerStatusTheme,
  resolveTrackerTimestamp,
  resolveTrackerTotal,
} from "@/lib/trackerHelper";
import useAuthStore from "@/store/authStore";
import useTrackerStore, {
  getTrackerCompositeKey,
  normalizeTrackerMediaType,
} from "@/store/trackerStore";
import useTrackerUiStore from "@/store/trackerUiStore";

const MAX_CONTINUE_ITEMS = 12;

function getTitleInitials(title = "") {
  if (!title) return "MJ";
  const words = String(title)
    .replace(/[^\w\s]/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return (words[0] || title).slice(0, 2).toUpperCase();
}

function ContinueTrackerCard({ item, onManage }) {
  const [imgError, setImgError] = useState(false);

  const mediaType = normalizeTrackerMediaType(item.mediaType || item.media_type);
  const malId = item.malId ?? item.mal_id ?? item.id;
  const isManga = mediaType === "manga";
  const unitLabel = isManga ? "Ch" : "Eps";
  const title = item.title || "Untitled";
  const normalizedStatus = String(
    item.status || (isManga ? "reading" : "watching")
  ).toLowerCase();
  const statusLabel = getStatusLabel(normalizedStatus, mediaType);
  const statusTheme = getTrackerStatusTheme(normalizedStatus);

  const progress = Math.max(0, Number(item.progress) || 0);
  const resolvedTotal = resolveTrackerTotal(item);
  const percent = calculateProgressPercent(progress, resolvedTotal, item.status);

  const poster = item.imageUrl || item.image_url || item.image || "";
  const canShowCompactTotal =
    resolvedTotal > 0 &&
    String(progress).length + String(resolvedTotal).length <= 5;
  const mobileLabel = canShowCompactTotal
    ? `${unitLabel} ${progress}/${resolvedTotal}`
    : `${unitLabel} ${progress}`;
  const desktopLabel =
    resolvedTotal > 0 ? `${unitLabel} ${progress}/${resolvedTotal}` : `${unitLabel} ${progress}`;

  const focusKey = getTrackerCompositeKey(mediaType, malId);
  const trackerFocusHref = `/tracker/?focus=${encodeURIComponent(focusKey)}`;

  return (
    <article className="group flex flex-col shrink-0 snap-start w-[calc((100%-16px)/2.72)] min-w-[112px] sm:w-[168px] md:w-[184px] select-none">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-border/80 bg-surface-2 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-border-hover group-hover:shadow-md">
        <Link
          href={trackerFocusHref}
          scroll={true}
          onClick={() =>
            saveHomeReturnState({
              sectionId: "lanjut-tracker",
              scrollY: window.scrollY,
            })
          }
          className="block h-full w-full cursor-pointer"
        >
          {!imgError && poster ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={poster}
                alt={title}
                onError={() => setImgError(true)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105 select-none"
                loading="lazy"
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface">
              <span className="text-xl sm:text-2xl font-black text-text/80 font-heading">
                {getTitleInitials(title)}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 top-0 h-11 sm:h-14 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        </Link>

        {/* Badge Atas: Kiri Tipe Media (ANIME/MANGA), Kanan Status (Watching/Reading) */}
        <div className="pointer-events-none absolute top-2 inset-x-2 z-10 flex items-center justify-between gap-1.5">
          <span className="inline-flex h-[16px] sm:h-[21px] items-center rounded-[4px] border border-border/80 bg-surface/95 dark:bg-bg/95 px-1.5 text-[8px] sm:text-[10px] leading-none font-bold uppercase tracking-wide sm:tracking-wider text-text shadow-sm backdrop-blur-sm shrink-0">
            {mediaType}
          </span>

          <span
            className={`inline-flex h-[16px] sm:h-[21px] max-w-[65%] items-center rounded-[4px] border px-1.5 text-[8px] sm:text-[10px] leading-none font-semibold shadow-sm shrink-0 ${statusTheme.badgeColor}`}
          >
            <span className="truncate">{statusLabel}</span>
          </span>
        </div>

        {/* Teks Progres di Pojok Kiri Bawah */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 group-hover:right-10 group-focus-within:right-10 z-10 min-w-0 transition-[right] duration-150">
          <span className="block truncate text-[10.5px] sm:text-xs font-bold leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] tabular-nums">
            <span className="sm:hidden">{mobileLabel}</span>
            <span className="hidden sm:inline">{desktopLabel}</span>
          </span>
        </div>

        {/* Tombol Kelola Berbentuk Kotak Rounded (Muncul saat Hover/Fokus Card) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onManage(item);
          }}
          aria-label={`Kelola status dan progres ${title}`}
          title="Kelola status & progres"
          className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-2.5 z-20 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md sm:rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground shadow-md ring-1 ring-white/25 transition-all duration-150 cursor-pointer active:scale-95 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:pointer-events-auto focus-visible:opacity-100 focus-visible:scale-100 focus-visible:pointer-events-auto"
        >
          <SlidersHorizontal size={12} className="sm:h-[13px] sm:w-[13px]" />
        </button>

        {/* Progress Bar di Tepi Bawah Poster */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[3px] sm:h-1 bg-white/25">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <Link
        href={trackerFocusHref}
        scroll={true}
        onClick={() =>
          saveHomeReturnState({
            sectionId: "lanjut-tracker",
            scrollY: window.scrollY,
          })
        }
        className="mt-2 block px-0.5 text-xs sm:text-[13.5px] font-semibold text-text group-hover:text-primary transition-colors line-clamp-1 leading-snug"
      >
        {title}
      </Link>
    </article>
  );
}

/**
 * ContinueTrackerSection — Section "Lanjut Tracker" khusus user terautentikasi di Beranda
 * untuk melihat koleksi aktif (watching/reading), menuju card di halaman Tracker, atau kelola cepat.
 */
export default function ContinueTrackerSection({ onNotify }) {
  const [mounted, setMounted] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const scrollRef = useRef(null);
  const pinnedOrderRef = useRef([]);

  const user = useAuthStore((s) => s.user);
  const trackerItems = useTrackerStore((s) => s.items);
  const hasFetched = useTrackerStore((s) => s.hasFetched);
  const fetchTrackerList = useTrackerStore((s) => s.fetchTrackerList);
  const updateTrackerItem = useTrackerStore((s) => s.updateTrackerItem);
  const deleteTrackerItem = useTrackerStore((s) => s.deleteTrackerItem);
  const showUiToast = useTrackerUiStore((s) => s.showToast);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !user) return;
    if (!hasFetched) {
      fetchTrackerList().catch(() => { });
    }
  }, [mounted, user, hasFetched, fetchTrackerList]);

  useEffect(() => {
    if (!user) {
      pinnedOrderRef.current = [];
      setEditingItem(null);
    }
  }, [user]);

  const activeItems = useMemo(() => {
    if (!mounted || !user || !Array.isArray(trackerItems)) return [];

    const filtered = trackerItems.filter((it) => {
      const status = String(it?.status || "").toLowerCase();
      return status === "watching" || status === "reading";
    });

    if (filtered.length === 0) {
      pinnedOrderRef.current = [];
      return [];
    }

    const sortedByLatest = [...filtered].sort((a, b) => {
      const aMs = new Date(resolveTrackerTimestamp(a) || 0).getTime();
      const bMs = new Date(resolveTrackerTimestamp(b) || 0).getTime();
      return bMs - aMs;
    });

    if (pinnedOrderRef.current.length === 0) {
      pinnedOrderRef.current = sortedByLatest.map((it) => String(it.id));
      return sortedByLatest.slice(0, MAX_CONTINUE_ITEMS);
    }

    // Pertahankan urutan kartu selama di Beranda saat item dikelola, namun item aktif baru tampil di awal.
    const orderMap = new Map(
      pinnedOrderRef.current.map((id, index) => [id, index])
    );
    const mergedOrder = [...sortedByLatest].sort((a, b) => {
      const idxA = orderMap.get(String(a.id));
      const idxB = orderMap.get(String(b.id));
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA === undefined && idxB !== undefined) return -1;
      if (idxA !== undefined && idxB === undefined) return 1;
      return 0;
    });

    pinnedOrderRef.current = mergedOrder.map((it) => String(it.id));
    return mergedOrder.slice(0, MAX_CONTINUE_ITEMS);
  }, [mounted, user, trackerItems]);

  const activeModalItem = useMemo(() => {
    if (!editingItem) return null;
    return trackerItems.find((it) => it.id === editingItem.id) || editingItem;
  }, [trackerItems, editingItem]);

  const notify = (message, type = "success") => {
    if (typeof onNotify === "function") {
      onNotify(message, type);
    } else {
      showUiToast(message, type);
    }
  };

  const handleSaveTracker = async (item, newStatus, newProgress) => {
    const statusChanged = item.status !== newStatus;
    const progressChanged = Number(item.progress) !== Number(newProgress);
    if (!statusChanged && !progressChanged) return;

    const nextProgress = Number(newProgress) || 0;
    const mediaType = normalizeTrackerMediaType(item.mediaType || item.media_type);
    const resolvedTotal = item.total || resolveTrackerTotal(item);

    setActionLoadingId(item.id);
    try {
      await updateTrackerItem(
        item.id,
        newStatus,
        nextProgress,
        resolvedTotal > 0 ? resolvedTotal : null
      );
      const unit = mediaType === "manga" ? "Chapter" : "Episode";
      notify(
        `Perubahan "${item.title || "Item"}" berhasil disimpan (${getStatusLabel(
          newStatus,
          mediaType
        )}, ${unit} ${nextProgress})!`,
        "success"
      );
    } catch (err) {
      const errorMsg =
        err?.isOffline || err?.status === 503 || err?.error?.code === "SERVER_OFFLINE"
          ? "Koneksi terputus. Perubahan dibatalkan."
          : err?.error?.message || "Gagal menyimpan perubahan status & progres.";
      notify(errorMsg, "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteTracker = async (id, title) => {
    setActionLoadingId(id);
    try {
      await deleteTrackerItem(id);
      setEditingItem(null);
      notify(`"${title || "Item"}" berhasil dihapus dari tracker.`, "success");
    } catch (err) {
      notify(
        err?.error?.message || "Gagal menghapus item dari tracker.",
        "error"
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleScroll = (direction) => {
    if (!scrollRef.current) return;
    const distance = 540;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  if (!mounted || !user || (activeItems.length === 0 && !activeModalItem)) {
    return null;
  }

  return (
    <>
      {activeItems.length > 0 && (
        <section
          data-home-section="lanjut-tracker"
          className="space-y-3 sm:space-y-4"
        >
          <HomeSectionHeader
            title="Lanjut Tracker"
            href="/tracker/"
            actionLabel="Lihat lainnya"
            sectionId="lanjut-tracker"
          />

          <div className="relative group/slider">
            {activeItems.length > 3 && (
              <>
                <button
                  type="button"
                  onClick={() => handleScroll("left")}
                  aria-label="Geser Lanjut Tracker ke kiri"
                  className="hidden sm:flex absolute left-1 sm:-left-4 lg:-left-5 top-[43%] -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text hover:text-primary-foreground hover:bg-primary hover:border-primary shadow-xl backdrop-blur-md transition-all cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => handleScroll("right")}
                  aria-label="Geser Lanjut Tracker ke kanan"
                  className="hidden sm:flex absolute right-1 sm:-right-4 lg:-right-5 top-[43%] -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-border bg-surface/95 text-text hover:text-primary-foreground hover:bg-primary hover:border-primary shadow-xl backdrop-blur-md transition-all cursor-pointer opacity-80 hover:opacity-100 hover:scale-105 active:scale-95"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            <div
              ref={scrollRef}
              className="flex gap-2.5 sm:gap-4 overflow-x-auto scroll-smooth pb-2 pt-1 scrollbar-none snap-x snap-mandatory -mx-3 px-3 sm:mx-0 sm:px-1 scroll-pl-3 sm:scroll-pl-1"
            >
              {activeItems.map((item) => {
                const mediaType = normalizeTrackerMediaType(item.mediaType || item.media_type);
                const malId = item.malId ?? item.mal_id ?? item.id;
                const key = getTrackerCompositeKey(mediaType, malId);
                return (
                  <ContinueTrackerCard
                    key={item.id || key}
                    item={item}
                    onManage={setEditingItem}
                  />
                );
              })}
            </div>
          </div>
        </section>
      )}

      {activeModalItem && (
        <TrackerEditModal
          item={activeModalItem}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveTracker}
          onDelete={handleDeleteTracker}
          isLoading={actionLoadingId === activeModalItem.id}
        />
      )}
    </>
  );
}
