import { create } from "zustand";
import {
  addTrackerApi,
  deleteTrackerApi,
  getTrackerItemApi,
  getTrackerListApi,
  incrementProgressApi,
  updateTrackerStatusApi,
} from "@/lib/api";

const CACHE_TTL_MS = 2 * 60 * 1000;
let inflightListPromise = null;

export function normalizeTrackerMediaType(type) {
  return String(type || "anime").toLowerCase() === "manga" ? "manga" : "anime";
}

export function getTrackerCompositeKey(type, malId) {
  return `${normalizeTrackerMediaType(type)}:${String(malId)}`;
}

function getItemMediaType(item) {
  return normalizeTrackerMediaType(item?.mediaType || item?.media_type);
}

function getItemMalId(item) {
  return String(item?.malId ?? item?.mal_id ?? "");
}

function formatTrackerFetchError(err) {
  if (
    err?.isOffline ||
    err?.status === 503 ||
    err?.error?.code === "SERVER_OFFLINE" ||
    err?.code === "ERR_NETWORK"
  ) {
    return "Gagal memuat tracker. Periksa koneksi internet Anda.";
  }
  return err?.error?.message || "Gagal memuat daftar tracker. Silakan coba lagi.";
}

function upsertItemInList(items, nextItem) {
  if (!nextItem) return items;
  const targetKey = getTrackerCompositeKey(getItemMediaType(nextItem), getItemMalId(nextItem));
  const idx = items.findIndex(
    (it) =>
      (it.id != null && nextItem.id != null && String(it.id) === String(nextItem.id)) ||
      getTrackerCompositeKey(getItemMediaType(it), getItemMalId(it)) === targetKey
  );

  if (idx >= 0) {
    const copy = [...items];
    copy[idx] = { ...copy[idx], ...nextItem };
    return copy;
  }
  return [nextItem, ...items];
}

const useTrackerStore = create((set, get) => ({
  items: [],
  hasFetched: false,
  lastFetchedAt: 0,
  isLoading: false,
  isRefreshing: false,
  error: null,

  findItem: (type, malId) => {
    const key = getTrackerCompositeKey(type, malId);
    return (
      get().items.find(
        (it) => getTrackerCompositeKey(getItemMediaType(it), getItemMalId(it)) === key
      ) || null
    );
  },

  fetchTrackerList: async ({ force = false } = {}) => {
    const state = get();
    const isFresh =
      state.hasFetched && Date.now() - state.lastFetchedAt < CACHE_TTL_MS;

    if (!force && isFresh) {
      return state.items;
    }

    if (inflightListPromise) {
      return inflightListPromise;
    }

    set({
      isLoading: !state.hasFetched,
      isRefreshing: state.hasFetched,
      error: null,
    });

    inflightListPromise = (async () => {
      try {
        const response = await getTrackerListApi();
        const nextItems =
          response && response.success && Array.isArray(response.data)
            ? response.data
            : [];

        set({
          items: nextItems,
          hasFetched: true,
          lastFetchedAt: Date.now(),
          isLoading: false,
          isRefreshing: false,
          error: null,
        });
        return nextItems;
      } catch (err) {
        const current = get();
        set({
          isLoading: false,
          isRefreshing: false,
          error: current.hasFetched ? null : formatTrackerFetchError(err),
        });
        throw err;
      } finally {
        inflightListPromise = null;
      }
    })();

    return inflightListPromise;
  },

  checkTrackerItem: async (type, malId) => {
    const state = get();
    const cached = state.findItem(type, malId);
    const isFresh =
      state.hasFetched && Date.now() - state.lastFetchedAt < CACHE_TTL_MS;
    if (isFresh) {
      return cached;
    }

    try {
      const response = await getTrackerItemApi(type, malId);
      if (response?.success && Array.isArray(response.items)) {
        set({
          items: response.items,
          hasFetched: true,
          lastFetchedAt: Date.now(),
        });
        return response.data || get().findItem(type, malId);
      }
      if (response?.success && response?.data) {
        const normalized = response.data;
        set((prev) => ({
          items: upsertItemInList(prev.items, normalized),
        }));
        return normalized;
      }
    } catch {
      // Abaikan jika 401/404 atau gangguan jaringan saat cek di halaman publik
    }
    return cached;
  },

  addTrackerItem: async ({
    type = "anime",
    malId,
    status = "plan",
    progress = 0,
    metadata = null,
  }) => {
    const normalizedType = normalizeTrackerMediaType(type);
    try {
      const response = await addTrackerApi({
        type: normalizedType,
        malId,
        status,
        progress,
      });

      const createdRaw =
        response?.data && typeof response.data === "object"
          ? response.data
          : {
            id: `trk_${normalizedType}_${malId}`,
            mediaType: normalizedType,
            media_type: normalizedType,
            malId: Number(malId) || malId,
            mal_id: Number(malId) || malId,
            status,
            progress,
            createdAt: new Date().toISOString(),
          };

      const hydrated = {
        ...metadata,
        ...createdRaw,
        mediaType: createdRaw.mediaType || createdRaw.media_type || normalizedType,
        media_type: createdRaw.media_type || createdRaw.mediaType || normalizedType,
        malId: createdRaw.malId ?? createdRaw.mal_id ?? Number(malId) ?? malId,
        mal_id: createdRaw.mal_id ?? createdRaw.malId ?? Number(malId) ?? malId,
      };

      set((state) => ({
        items: upsertItemInList(state.items, hydrated),
        hasFetched: true,
        lastFetchedAt: Date.now(),
      }));

      return { ok: true, alreadyExists: false, item: hydrated };
    } catch (err) {
      if (err?.status === 409 || err?.error?.code === "CONFLICT") {
        await get().fetchTrackerList({ force: true }).catch(() => { });
        const existing = get().findItem(normalizedType, malId);
        return { ok: true, alreadyExists: true, item: existing };
      }
      throw err;
    }
  },

  updateTrackerItem: async (id, newStatus, newProgress, nextTotal = null) => {
    const prevItems = get().items;
    const prevItem = prevItems.find((it) => String(it.id) === String(id));
    const nextProgNum = Number(newProgress) || 0;
    const nowIso = new Date().toISOString();

    // 1. Pembaruan optimistik di state lokal seketika
    set((state) => ({
      items: state.items.map((it) =>
        String(it.id) === String(id)
          ? {
            ...it,
            status: newStatus,
            progress: nextProgNum,
            total: nextTotal || it.total,
            updatedAt: nowIso,
            updated_at: nowIso,
          }
          : it
      ),
    }));

    try {
      const response = await updateTrackerStatusApi(id, newStatus, nextProgNum);
      if (response?.data && typeof response.data === "object") {
        const serverProgress = response.data.progress;
        // Proteksi: jangan biarkan respons backend yang belum menyertakan progress atau progress 0
        // (misalnya container backend belum di-rebuild) menimpa kembali progres baru yang diinput user ke 0.
        const safeProgress =
          typeof serverProgress === "number" && (serverProgress > 0 || nextProgNum === 0)
            ? serverProgress
            : nextProgNum;
        const resolvedUpdatedAt =
          response.data.updatedAt || response.data.updated_at || nowIso;

        set((state) => ({
          items: state.items.map((it) =>
            String(it.id) === String(id)
              ? {
                ...it,
                ...response.data,
                status: response.data.status || newStatus,
                progress: safeProgress,
                total: nextTotal || response.data.total || it.total,
                updatedAt: resolvedUpdatedAt,
                updated_at: resolvedUpdatedAt,
              }
              : it
          ),
        }));
      }
      return response;
    } catch (err) {
      if (prevItem) {
        set((state) => ({
          items: state.items.map((it) => (String(it.id) === String(id) ? prevItem : it)),
        }));
      }
      throw err;
    }
  },

  incrementTrackerItem: async (id, resolvedTotal = null) => {
    const prevItems = get().items;
    const prevItem = prevItems.find((it) => String(it.id) === String(id));
    if (!prevItem) {
      return null;
    }

    const currentProgress = Number(prevItem.progress) || 0;
    const total = Number(resolvedTotal || prevItem.total) || 0;
    if (total > 0 && currentProgress >= total) {
      return { success: true, data: prevItem, reachedLimit: true };
    }

    const mediaType = getItemMediaType(prevItem);
    const currentStatus = String(prevItem.status || "").toLowerCase();
    const nextProgress = currentProgress + 1;
    let nextStatus = currentStatus || (mediaType === "manga" ? "reading" : "watching");

    if (["plan", "plan_to_watch", "plan_to_read", "planned"].includes(currentStatus)) {
      nextStatus = mediaType === "manga" ? "reading" : "watching";
    }
    if (total > 0 && nextProgress >= total) {
      nextStatus = "completed";
    }

    const nowIso = new Date().toISOString();

    // 1. Pembaruan optimistik di state lokal seketika (US-004)
    set((state) => ({
      items: state.items.map((it) =>
        String(it.id) === String(id)
          ? {
            ...it,
            progress: nextProgress,
            status: nextStatus,
            total: total > 0 ? total : it.total,
            updatedAt: nowIso,
            updated_at: nowIso,
          }
          : it
      ),
    }));

    try {
      const response = await incrementProgressApi(id);
      if (response?.data && typeof response.data === "object") {
        const serverData = response.data;
        const safeProgress =
          typeof serverData.progress === "number" ? serverData.progress : nextProgress;
        const resolvedUpdatedAt =
          serverData.updatedAt || serverData.updated_at || nowIso;

        set((state) => ({
          items: state.items.map((it) =>
            String(it.id) === String(id)
              ? {
                ...it,
                ...serverData,
                progress: safeProgress,
                status: serverData.status || nextStatus,
                total: total > 0 ? total : serverData.total || it.total,
                updatedAt: resolvedUpdatedAt,
                updated_at: resolvedUpdatedAt,
              }
              : it
          ),
        }));
      }
      return {
        ...response,
        nextProgress,
        nextStatus,
        reachedLimit: total > 0 && nextProgress >= total,
      };
    } catch (err) {
      set((state) => ({
        items: state.items.map((it) => (String(it.id) === String(id) ? prevItem : it)),
      }));
      throw err;
    }
  },

  deleteTrackerItem: async (id) => {
    await deleteTrackerApi(id);
    set((state) => ({
      items: state.items.filter((it) => String(it.id) !== String(id)),
    }));
  },

  reset: () => {
    inflightListPromise = null;
    set({
      items: [],
      hasFetched: false,
      lastFetchedAt: 0,
      isLoading: false,
      isRefreshing: false,
      error: null,
    });
  },
}));

export default useTrackerStore;

