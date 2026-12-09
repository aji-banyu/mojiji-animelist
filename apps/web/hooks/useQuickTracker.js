"use client";

import { useState } from "react";
import useAuthStore from "@/store/authStore";
import useTrackerStore, { getTrackerCompositeKey } from "@/store/trackerStore";
import useTrackerUiStore from "@/store/trackerUiStore";

/**
 * Shared quick-add hook for CatalogCard and Beranda leaderboard cards.
 * Subscribes only to a primitive boolean `isTracked` so adding one item
 * never re-renders unrelated cards on the page.
 */
export default function useQuickTracker(item) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAuthenticated = useAuthStore((s) => Boolean(s.user));
  const addTrackerItem = useTrackerStore((s) => s.addTrackerItem);
  const openAuthModal = useTrackerUiStore((s) => s.openAuthModal);
  const showToast = useTrackerUiStore((s) => s.showToast);

  const type = item?.type || "anime";
  const id = item?.malId || item?.id;
  const targetKey = id != null ? getTrackerCompositeKey(type, id) : "";

  const isTracked = useTrackerStore((state) => {
    if (!isAuthenticated || !targetKey) return false;
    return state.items.some(
      (it) =>
        getTrackerCompositeKey(
          it.mediaType || it.media_type || "anime",
          it.malId ?? it.mal_id
        ) === targetKey
    );
  });

  const title = item?.title || item?.title_english || "Untitled";
  const formatBadge =
    item?.typeLabel || item?.format || (type === "anime" ? "TV" : "Manga");

  const triggerGuestAuthModal = () => {
    openAuthModal({
      id,
      type,
      title,
      year: item?.year,
      format: formatBadge,
      score: item?.score,
      synopsis: item?.synopsis || "",
      poster: item?.image || "",
      image: item?.image || "",
      bannerImage: item?.bannerImage || null,
      anilistBanner: item?.anilistBanner || null,
      genres: item?.genres,
    });
  };

  const handleQuickAdd = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();

    if (isSubmitting || !item || id == null) return;

    const currentUser = useAuthStore.getState().user;
    if (!currentUser) {
      triggerGuestAuthModal();
      return;
    }

    if (isTracked) {
      showToast(`"${title}" sudah ada di Tracker kamu.`, "info");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addTrackerItem({
        type,
        malId: id,
        status: "plan",
        progress: 0,
        metadata: {
          title,
          imageUrl: item.image,
        },
      });

      if (result.alreadyExists) {
        showToast(`"${title}" sudah ada di Tracker kamu.`, "info");
      } else {
        showToast(`"${title}" ditambahkan ke Tracker.`, "success");
      }
    } catch (err) {
      if (err?.status === 401 || err?.error?.code === "UNAUTHORIZED") {
        useAuthStore.getState().logout();
        triggerGuestAuthModal();
        showToast("Sesi login berakhir. Silakan masuk kembali.", "info");
        return;
      }

      const msg =
        err?.isOffline || err?.status === 503 || err?.code === "ERR_NETWORK"
          ? "Koneksi terputus. Gagal menambahkan ke Tracker."
          : err?.error?.message || "Gagal menambahkan ke Tracker.";
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    type,
    id,
    title,
    formatBadge,
    isTracked,
    isSubmitting,
    handleQuickAdd,
  };
}
