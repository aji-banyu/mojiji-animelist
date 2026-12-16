/**
 * api.js — Pintu sentral pemanggilan API untuk aplikasi Mojiji AnimeList.
 *
 * Mengatur saklar antara mode Mock API (data tiruan lokal) dan API riil (API Gateway):
 * - Jika NEXT_PUBLIC_USE_MOCK="true"  ➔ Mengembalikan data tiruan dari lib/mock/ dengan jeda buatan.
 * - Jika NEXT_PUBLIC_USE_MOCK="false" ➔ Melakukan request via Axios ke API Gateway (Port 4000) dengan withCredentials: true.
 *
 * Sesuai konvensi teknis: docs/architecture/frontend-technical-notes.md dan tiket MJ-058.
 */

import axios from "axios";

import {
  mockRegisterSuccess,
  mockLoginSuccess,
  mockLogoutSuccess,
  mockMeSuccess,
  mockLoginUnauthorized,
} from "@/lib/mock/authMock";

import {
  mockSearchAnime,
  mockSearchManga,
  mockAnimeDetail,
  mockMangaDetail,
  mockCatalogNotFound,
} from "@/lib/mock/catalogMock";

import {
  mockTrackerList,
  mockTrackerAddSuccess,
  mockTrackerUpdateStatus,
  mockTrackerIncrement,
  mockTrackerDeleteSuccess,
} from "@/lib/mock/trackerMock";

// Konfigurasi Environment (Default MOCK aktif selama fase MVP, kecuali dimatikan dengan nilai "false")
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Helper jeda waktu simulasi jaringan (400ms)
const simulateNetworkDelay = (ms = 400) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ============================================================
// AXIOS CLIENT CONFIGURATION (MJ-058)
// ============================================================

/**
 * Instance Axios terpusat menuju API Gateway (Port 4000).
 * Mengirim dan menerima cookie sesi httpOnly secara otomatis lewat withCredentials: true.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Wajib: agar cookie sesi httpOnly dikirim otomatis
  timeout: 10000,        // 10 detik batas waktu jaringan
});

/**
 * Interceptor Response:
 * - Menangani respon sukses (langsung mengembalikan body data).
 * - Menangkap respon error dari API Gateway/Backend dan memformatnya sesuai kontrak Mojiji.
 */
apiClient.interceptors.response.use(
  (response) => {
    return response.data ?? { success: true };
  },
  (error) => {
    if (
      axios.isCancel(error) ||
      error?.code === "ERR_CANCELED" ||
      error?.name === "CanceledError" ||
      error?.name === "AbortError"
    ) {
      return Promise.reject({
        success: false,
        isCanceled: true,
        name: "AbortError",
        code: "ERR_CANCELED",
      });
    }

    const isOffline =
      !error.response ||
      error.code === "ERR_NETWORK" ||
      error.code === "ECONNREFUSED" ||
      error.message === "Network Error";

    const status = error.response?.status || (isOffline ? 503 : 500);

    const defaultMessage = isOffline
      ? "Tidak dapat terhubung ke server. Periksa koneksi internet Anda atau coba beberapa saat lagi."
      : status === 429
      ? "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali."
      : "Terjadi kendala pada server. Silakan coba beberapa saat lagi.";

    const errorData = error.response?.data || {
      success: false,
      error: {
        code: isOffline
          ? "SERVER_OFFLINE"
          : status === 429
          ? "RATE_LIMIT_EXCEEDED"
          : "NETWORK_ERROR",
        message: defaultMessage,
        details: [],
      },
    };

    // Pastikan status HTTP dan flag offline selalu tercantum untuk penanganan kondisi spesifik
    errorData.status = status;
    errorData.isOffline = isOffline;

    if (isOffline && !error.response) {
      if (!errorData.error) errorData.error = {};
      errorData.error.code = "SERVER_OFFLINE";
      errorData.error.message =
        "Tidak dapat terhubung ke server. Periksa koneksi internet Anda atau coba beberapa saat lagi.";
    } else if (status === 429) {
      if (!errorData.error) errorData.error = {};
      errorData.error.message =
        errorData.error.message ||
        "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali.";
    }

    return Promise.reject(errorData);
  }
);

// ============================================================
// 1. AUTHENTICATION & USER PROFILE (AXIOS TERINTEGRASI - MJ-058)
// ============================================================

/**
 * Registrasi pengguna baru
 * POST /api/auth/register
 */
export async function registerApi({ username, email, password }) {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    return {
      ...mockRegisterSuccess,
      data: {
        ...mockRegisterSuccess.data,
        username,
        email,
      },
    };
  }

  return await apiClient.post("/api/auth/register", {
    username,
    email,
    password,
  });
}

/**
 * Login pengguna
 * POST /api/auth/login
 */
export async function loginApi({ email, password }) {
  if (USE_MOCK) {
    await simulateNetworkDelay();

    // Smart Mock: Validasi kredensial khusus dika@mojiji.com & andika123
    const isMatch =
      email?.trim() === mockLoginSuccess.data.email &&
      password === mockLoginSuccess.data.password;

    if (!isMatch) {
      throw {
        success: false,
        error: mockLoginUnauthorized.error,
        status: 401,
      };
    }

    return {
      success: true,
      data: {
        id: mockLoginSuccess.data.id,
        username: mockLoginSuccess.data.username,
        email: mockLoginSuccess.data.email,
      },
    };
  }

  return await apiClient.post("/api/auth/login", {
    email,
    password,
  });
}

/**
 * Logout pengguna
 * POST /api/auth/logout
 */
export async function logoutApi() {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    return mockLogoutSuccess;
  }

  return await apiClient.post("/api/auth/logout");
}

/**
 * Ambil data sesi pengguna yang sedang login
 * GET /api/users/me
 */
export async function getMeApi() {
  if (USE_MOCK) {
    await simulateNetworkDelay(200);
    return mockMeSuccess;
  }

  return await apiClient.get("/api/users/me");
}

/**
 * Unggah berkas gambar profil (avatar/banner) biner langsung ke server (maks 2MB)
 * POST /api/users/me/media?kind=avatar|banner
 */
export async function uploadProfileMediaApi(fileBlob, kind = "avatar") {
  const safeKind = kind === "banner" ? "banner" : "avatar";
  if (USE_MOCK) {
    await simulateNetworkDelay(250);
    return {
      success: true,
      data: {
        id: `mock_${safeKind}_${Date.now()}`,
        kind: safeKind,
        mimeType: fileBlob?.type || "image/jpeg",
        url: `/api/users/media/00000000-0000-4000-8000-000000000001`,
        user: mockMeSuccess.data,
      },
    };
  }

  return await apiClient.post(
    `/api/users/me/media?kind=${encodeURIComponent(safeKind)}`,
    fileBlob,
    {
      headers: {
        "Content-Type": fileBlob?.type || "image/jpeg",
      },
      timeout: 20000,
    }
  );
}

/**
 * Perbarui profil pengguna yang sedang login di backend (tanpa localStorage)
 * PATCH /api/users/me
 */
export async function updateUserProfileApi({
  displayName = null,
  bio = null,
  avatarUrl = null,
  bannerUrl = null,
}) {
  if (USE_MOCK) {
    await simulateNetworkDelay(250);
    return {
      success: true,
      data: {
        ...mockMeSuccess.data,
        displayName,
        bio,
        avatarUrl,
        bannerUrl,
      },
    };
  }

  return await apiClient.patch("/api/users/me", {
    displayName,
    bio,
    avatarUrl,
    bannerUrl,
  });
}

// ============================================================
// 2. CATALOG (SEARCH & DETAIL ANIME/MANGA)
// ============================================================

/**
 * Pencarian anime atau manga
 * GET /api/catalog/search?q=...&type=...
 */
export async function searchCatalogApi({ q = "", type = "anime", page = 1, limit = 20 }, signal = null) {
  if (USE_MOCK) {
    await simulateNetworkDelay(300);
    const source = type === "manga" ? mockSearchManga.data : mockSearchAnime.data;
    const trimmed = (q || "").trim().toLowerCase();

    // Smart Mock: Saring data berdasarkan kata kunci pencarian
    const filtered = trimmed
      ? source.filter((item) => item.title && item.title.toLowerCase().includes(trimmed))
      : source;

    return {
      success: true,
      data: filtered,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total: filtered.length,
      },
    };
  }

  // Pemanggilan riil ke API Gateway dengan dukungan AbortController signal
  return await apiClient.get("/api/catalog/search", {
    params: {
      q: (q || "").trim(),
      type,
      page,
      limit,
    },
    signal: signal || undefined,
  });
}

/**
 * Detail anime atau manga berdasarkan MAL ID
 * GET /api/catalog/:type/:malId
 */
export async function getCatalogDetailApi(type, malId, signal = null) {
  if (USE_MOCK) {
    await simulateNetworkDelay(300);
    if (type === "manga") return mockMangaDetail;
    return mockAnimeDetail;
  }

  return await apiClient.get(`/api/catalog/${type}/${malId}`, {
    signal: signal || undefined,
  });
}

// ============================================================
// 3. PROGRESS TRACKER (WATCHLIST & ACTIVITY)
// ============================================================

/**
 * Ambil daftar tracker milik user
 * GET /api/tracker?status=...
 */
export async function getTrackerListApi(status = "") {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    if (!status) return mockTrackerList;

    // Filter status jika parameter diberikan
    const filtered = mockTrackerList.data.filter((item) => item.status === status);
    return {
      success: true,
      data: filtered,
    };
  }

  const endpoint = status ? `/api/tracker?status=${encodeURIComponent(status)}` : "/api/tracker";
  return await apiClient.get(endpoint);
}

/**
 * Cek apakah item katalog (type, malId) sudah ada di tracker user
 */
export async function getTrackerItemApi(type, malId) {
  try {
    const res = await getTrackerListApi();
    if (res && res.success && Array.isArray(res.data)) {
      const numericId = Number(malId);
      const targetType = String(type || "anime").toLowerCase();
      const found = res.data.find((item) => {
        const itemMalId = Number(item.malId ?? item.mal_id);
        const itemType = String(item.mediaType || item.media_type || "").toLowerCase();
        return itemMalId === numericId && (!itemType || itemType === targetType);
      });
      return {
        success: true,
        data: found || null,
        items: res.data,
      };
    }
  } catch {
    return {
      success: false,
      data: null,
    };
  }
  return {
    success: false,
    data: null,
  };
}

/**
 * Tambah judul ke tracker
 * POST /api/tracker
 */
export async function addTrackerApi({ type, malId, status = "plan", progress = 0 }) {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    return {
      ...mockTrackerAddSuccess,
      data: {
        ...mockTrackerAddSuccess.data,
        media_type: type,
        mal_id: Number(malId),
        status,
        progress: Number(progress) || 0,
      },
    };
  }

  return await apiClient.post("/api/tracker", {
    mediaType: type,
    malId: Number(malId),
    status,
    progress: Number(progress) || 0,
  });
}

/**
 * Ubah status tracker
 * PATCH /api/tracker/:id/status
 */
export async function updateTrackerStatusApi(id, status, progress = undefined) {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    return {
      ...mockTrackerUpdateStatus,
      data: {
        ...mockTrackerUpdateStatus.data,
        id,
        status,
        ...(typeof progress === "number" ? { progress } : {}),
      },
    };
  }

  const payload = { status };
  if (typeof progress === "number") {
    payload.progress = progress;
  }

  return await apiClient.patch(`/api/tracker/${id}/status`, payload);
}

/**
 * Tambah progres +1
 * POST /api/tracker/:id/increment
 */
export async function incrementProgressApi(id) {
  if (USE_MOCK) {
    await simulateNetworkDelay(200);
    return {
      ...mockTrackerIncrement,
      data: {
        ...mockTrackerIncrement.data,
        id,
      },
    };
  }

  return await apiClient.post(`/api/tracker/${id}/increment`);
}

/**
 * Hapus judul dari tracker
 * DELETE /api/tracker/:id
 */
export async function deleteTrackerApi(id) {
  if (USE_MOCK) {
    await simulateNetworkDelay();
    return mockTrackerDeleteSuccess;
  }

  return await apiClient.delete(`/api/tracker/${id}`);
}

/**
 * Ambil log aktivitas tracking lengkap milik pengguna
 * GET /api/tracker/activities?page=1&limit=50&order=desc
 */
export async function getTrackerActivitiesApi(
  { page = 1, limit = 50, order = "desc" } = {},
  signal = null
) {
  if (USE_MOCK) {
    await simulateNetworkDelay(200);
    return {
      success: true,
      data: {
        activities: [],
        pagination: { page: 1, limit, total: 0, totalPages: 0 },
        source: "activity_log",
      },
    };
  }

  return await apiClient.get("/api/tracker/activities", {
    params: { page, limit, order },
    signal: signal || undefined,
  });
}

/**
 * Hapus log aktivitas tracking pengguna di backend (tanpa menghapus koleksi tracker)
 * DELETE /api/tracker/activities
 */
export async function clearTrackerActivitiesApi() {
  if (USE_MOCK) {
    await simulateNetworkDelay(200);
    return { success: true, data: { deletedCount: 0 } };
  }

  return await apiClient.delete("/api/tracker/activities");
}

// ============================================================
// 4. INTERACTION / COMMENTS (MJ-131 - US-005)
// ============================================================

function createClientValidationError(message) {
  return {
    success: false,
    status: 400,
    error: {
      code: "VALIDATION_ERROR",
      message,
      details: [],
    },
  };
}

function normalizeMediaTarget(type, malId, label = "katalog") {
  const mediaType = String(type || "anime").trim().toLowerCase();
  const numericId = Number(malId);
  if (mediaType !== "anime" && mediaType !== "manga") {
    throw createClientValidationError(`Tipe media ${label} harus anime atau manga.`);
  }
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw createClientValidationError(`ID ${label} tidak valid.`);
  }
  return { mediaType, numericId };
}

async function deleteResourceById(basePath, resourceId, emptyIdMessage) {
  const id = String(resourceId || "").trim();
  if (!id) {
    throw createClientValidationError(emptyIdMessage);
  }
  const res = await apiClient.delete(`${basePath}/${encodeURIComponent(id)}`);
  return res && typeof res === "object" ? res : { success: true };
}

export function getCommentStreamUrl(type = "anime", malId) {
  const { mediaType, numericId } = normalizeMediaTarget(type, malId, "komentar");
  const base = API_BASE_URL.replace(/\/+$/, "");
  return `${base}/api/comments/${encodeURIComponent(mediaType)}/${numericId}/stream`;
}

/**
 * Ambil seluruh riwayat komentar milik pengguna yang sedang login (Halaman Profil)
 * GET /api/comments/me?page=1&limit=50
 */
export async function getMyCommentsApi(
  { page = 1, limit = 50 } = {},
  signal = null
) {
  if (USE_MOCK) {
    await simulateNetworkDelay(200);
    return {
      success: true,
      data: {
        comments: [],
        pagination: { page: 1, limit, total: 0, totalPages: 0 },
      },
    };
  }

  return await apiClient.get("/api/comments/me", {
    params: { page, limit },
    signal: signal || undefined,
  });
}

/**
 * Ambil daftar komentar publik per judul anime/manga
 * GET /api/comments/:mediaType/:malId?page=1&limit=20
 */
export async function getCommentsApi(
  { type = "anime", malId, page = 1, limit = 20 },
  signal = null
) {
  const { mediaType, numericId } = normalizeMediaTarget(type, malId, "komentar");

  return await apiClient.get(
    `/api/comments/${encodeURIComponent(mediaType)}/${numericId}`,
    {
      params: { page, limit },
      signal: signal || undefined,
    }
  );
}

/**
 * Kirim komentar baru atau balasan pada judul anime/manga (Wajib login)
 * POST /api/comments/:mediaType/:malId
 */
export async function createCommentApi({
  type = "anime",
  malId,
  content,
  parentId = null,
}) {
  const { mediaType, numericId } = normalizeMediaTarget(type, malId, "komentar");
  const trimmedContent = typeof content === "string" ? content.trim() : "";
  const payload = { content: trimmedContent };
  if (parentId) {
    payload.parentId = String(parentId).trim();
  }

  return await apiClient.post(
    `/api/comments/${encodeURIComponent(mediaType)}/${numericId}`,
    payload
  );
}

/**
 * Hapus komentar milik pengguna sendiri (Wajib login)
 * DELETE /api/comments/:id
 */
export async function deleteCommentApi(commentId) {
  return await deleteResourceById(
    "/api/comments",
    commentId,
    "ID komentar tidak valid."
  );
}

// ============================================================
// 5. NOTIFICATION / REMINDERS (MJ-132 / MJ-150 - US-006)
// ============================================================

/**
 * Ambil daftar pengingat milik pengguna yang sedang login
 * GET /api/notifications/reminders?status=pending|sent|cancelled|failed|all
 */
export async function getRemindersApi(status = "pending", signal = null) {
  const normalizedStatus = String(status || "pending").trim().toLowerCase();
  return await apiClient.get("/api/notifications/reminders", {
    params: { status: normalizedStatus },
    signal: signal || undefined,
  });
}

/**
 * Buat jadwal pengingat baru untuk judul anime/manga (Wajib login)
 * POST /api/notifications/reminders
 */
export async function createReminderApi({
  mediaType = "anime",
  malId,
  title,
  remindAt,
  message = null,
}) {
  const { mediaType: validType, numericId } = normalizeMediaTarget(
    mediaType,
    malId,
    "pengingat"
  );
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (!trimmedTitle) {
    throw createClientValidationError("Judul pengingat wajib diisi.");
  }

  const trimmedMessage =
    typeof message === "string" && message.trim().length > 0
      ? message.trim()
      : null;

  return await apiClient.post("/api/notifications/reminders", {
    mediaType: validType,
    malId: numericId,
    title: trimmedTitle,
    remindAt,
    message: trimmedMessage,
  });
}

/**
 * Hapus / batalkan pengingat milik pengguna sendiri (Wajib login)
 * DELETE /api/notifications/reminders/:id
 */
export async function deleteReminderApi(reminderId) {
  return await deleteResourceById(
    "/api/notifications/reminders",
    reminderId,
    "ID pengingat tidak valid."
  );
}

/**
 * Ambil VAPID Public Key untuk langganan Web Push (MJ-133 / MJ-145).
 * Prioritas build-time NEXT_PUBLIC_VAPID_PUBLIC_KEY, fallback ke GET /api/notifications/public-key.
 */
export async function getVapidPublicKeyApi() {
  const envPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
  if (envPublicKey) {
    return {
      success: true,
      data: { publicKey: envPublicKey },
    };
  }

  return await apiClient.get("/api/notifications/public-key");
}

/**
 * Daftarkan / perbarui Web Push Subscription perangkat browser ke server (MJ-133 / MJ-135)
 * POST /api/notifications/subscriptions
 */
export async function subscribePushApi(subscription) {
  const json =
    subscription && typeof subscription.toJSON === "function"
      ? subscription.toJSON()
      : subscription;

  const endpoint = String(json?.endpoint || "").trim();
  const p256dh = String(json?.keys?.p256dh || json?.p256dh || "").trim();
  const auth = String(json?.keys?.auth || json?.auth || "").trim();

  if (!endpoint || !p256dh || !auth) {
    throw createClientValidationError(
      "Data langganan push (endpoint, p256dh, auth) tidak valid."
    );
  }

  return await apiClient.post("/api/notifications/subscriptions", {
    endpoint,
    keys: {
      p256dh,
      auth,
    },
  });
}
