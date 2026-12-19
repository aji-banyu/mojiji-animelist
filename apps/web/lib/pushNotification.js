import { getVapidPublicKeyApi, subscribePushApi } from "@/lib/api";

const SERVICE_WORKER_PATH = "/sw.js";
const PERMISSION_PROMPT_TIMEOUT_MS = 8000;
const SW_READY_TIMEOUT_MS = 8000;
const PUSH_SUBSCRIBE_TIMEOUT_MS = 10000;

/**
 * Membungkus promise API peramban dengan batas waktu agar UI tidak tertahan saat dialog izin/SW macet.
 */
function withTimeout(promise, ms, timeoutMessage) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);
  });

  return Promise.race([Promise.resolve(promise), timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
}

/**
 * Mengecek apakah browser mendukung Service Worker, Notification API, dan PushManager.
 */
export function isWebPushSupported() {
  return Boolean(
    typeof window !== "undefined" &&
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window
  );
}

/**
 * Web Push & Service Worker hanya diizinkan di HTTPS atau localhost/127.0.0.1.
 */
export function isSecurePushContext() {
  if (typeof window === "undefined") return false;
  if (window.isSecureContext) return true;
  const host = window.location?.hostname || "";
  return host === "localhost" || host === "127.0.0.1";
}

export function getBrowserNotificationPermission() {
  if (!isWebPushSupported()) return "unsupported";
  return window.Notification.permission || "default";
}

/**
 * Mengonversi VAPID Public Key format Base64URL menjadi Uint8Array
 * untuk parameter applicationServerKey pada pushManager.subscribe().
 */
export function urlBase64ToUint8Array(base64UrlString) {
  const clean = String(base64UrlString || "").trim();
  if (!clean) {
    throw new Error("Kunci publik VAPID kosong.");
  }

  const padding = "=".repeat((4 - (clean.length % 4)) % 4);
  const base64 = (clean + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData =
    typeof window !== "undefined" && typeof window.atob === "function"
      ? window.atob(base64)
      : Buffer.from(base64, "base64").toString("binary");

  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function uint8ArraysEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Mendaftarkan Service Worker /sw.js dan menunggu sampai siap/aktif.
 */
export async function registerReminderServiceWorker() {
  if (!isWebPushSupported()) {
    throw new Error("Peramban tidak mendukung Service Worker atau Web Push.");
  }
  await navigator.serviceWorker.register(SERVICE_WORKER_PATH, { scope: "/" });
  return await withTimeout(
    navigator.serviceWorker.ready,
    SW_READY_TIMEOUT_MS,
    "Service Worker belum aktif tepat waktu. Muat ulang halaman atau buka lewat peramban reguler."
  );
}

function extractSubscriptionPayload(subscription) {
  const json =
    subscription && typeof subscription.toJSON === "function"
      ? subscription.toJSON()
      : subscription;

  const endpoint = json?.endpoint;
  const p256dh = json?.keys?.p256dh;
  const auth = json?.keys?.auth;
  if (!endpoint || !p256dh || !auth) return null;

  return {
    endpoint,
    keys: { p256dh, auth },
  };
}

/**
 * Mengambil status dukungan browser, izin, Service Worker, dan subscription Push saat ini,
 * serta menyinkronkannya ke server bila izin sudah 'granted'.
 */
export async function syncPushSubscription({ requestPermissionIfDefault = false } = {}) {
  if (!isWebPushSupported()) {
    return {
      ok: false,
      status: "unsupported",
      permission: "unsupported",
      subscribed: false,
      message:
        "Peramban atau mode saat ini belum mendukung Web Push Notification.",
    };
  }

  if (!isSecurePushContext()) {
    return {
      ok: false,
      status: "insecure",
      permission: getBrowserNotificationPermission(),
      subscribed: false,
      message:
        "Notifikasi push hanya berjalan pada koneksi HTTPS atau localhost.",
    };
  }

  let permission = getBrowserNotificationPermission();

  if (permission === "default") {
    if (!requestPermissionIfDefault) {
      return {
        ok: false,
        status: "default",
        permission,
        subscribed: false,
        message: null,
      };
    }

    try {
      permission = await withTimeout(
        window.Notification.requestPermission(),
        PERMISSION_PROMPT_TIMEOUT_MS,
        "PERMISSION_TIMEOUT"
      );
    } catch (err) {
      const currentPermission = getBrowserNotificationPermission();
      if (err?.message === "PERMISSION_TIMEOUT") {
        return {
          ok: false,
          status: "permission_timeout",
          permission: currentPermission,
          subscribed: false,
          message:
            "Dialog izin notifikasi tidak merespons pada peramban atau mode saat ini. Pastikan tidak memakai mode penyamaran, atau izinkan notifikasi lewat ikon gembok di bilah alamat.",
        };
      }
      return {
        ok: false,
        status: "error",
        permission: currentPermission,
        subscribed: false,
        message:
          err?.message || "Gagal meminta izin notifikasi dari peramban.",
      };
    }
  }

  if (permission === "denied") {
    return {
      ok: false,
      status: "denied",
      permission,
      subscribed: false,
      message:
        "Izin notifikasi diblokir oleh browser. Silakan aktifkan izin notifikasi pada setelan situs browser Anda untuk menerima pengingat.",
    };
  }

  if (permission !== "granted") {
    return {
      ok: false,
      status: "default",
      permission,
      subscribed: false,
      message:
        "Permintaan izin notifikasi ditutup sebelum disetujui. Klik Aktifkan Notifikasi bila ingin menerima pop-up pengingat.",
    };
  }

  // Izin 'granted': pastikan Service Worker terdaftar dan subscription tersimpan ke backend
  let registration;
  try {
    registration = await registerReminderServiceWorker();
  } catch (err) {
    return {
      ok: false,
      status: "sw_error",
      permission,
      subscribed: false,
      message:
        err?.message ||
        "Gagal mendaftarkan Service Worker notifikasi di browser.",
    };
  }

  let publicKey = "";
  try {
    const keyRes = await getVapidPublicKeyApi();
    publicKey = String(keyRes?.data?.publicKey || "").trim();
  } catch (err) {
    if (err?.status === 503) {
      return {
        ok: false,
        status: "vapid_unavailable",
        permission,
        subscribed: false,
        message:
          "Izin notifikasi & Service Worker aktif, namun kunci VAPID belum dikonfigurasi pada server ini.",
      };
    }
    return {
      ok: false,
      status: "error",
      permission,
      subscribed: false,
      message:
        err?.error?.message ||
        "Gagal mengambil kunci publik notifikasi dari server.",
    };
  }

  if (!publicKey) {
    return {
      ok: false,
      status: "vapid_unavailable",
      permission,
      subscribed: false,
      message:
        "Kunci publik VAPID server kosong. Langganan notifikasi belum dapat didaftarkan.",
    };
  }

  let applicationServerKey;
  try {
    applicationServerKey = urlBase64ToUint8Array(publicKey);
  } catch (err) {
    return {
      ok: false,
      status: "error",
      permission,
      subscribed: false,
      message: err?.message || "Format kunci publik VAPID tidak valid.",
    };
  }

  let subscription = null;
  try {
    subscription = await withTimeout(
      registration.pushManager.getSubscription(),
      5000,
      "GET_SUBSCRIPTION_TIMEOUT"
    );
  } catch {
    subscription = null;
  }

  // Jika kunci VAPID server berubah/dirotasi, hapus langganan lama lalu buat langganan baru
  if (subscription?.options?.applicationServerKey) {
    const currentKeyBytes = new Uint8Array(
      subscription.options.applicationServerKey
    );
    if (!uint8ArraysEqual(currentKeyBytes, applicationServerKey)) {
      try {
        await subscription.unsubscribe();
      } catch {
        // Abaikan kegagalan unsubscribe lokal sebelum subscribe ulang
      }
      subscription = null;
    }
  }

  if (!subscription) {
    try {
      subscription = await withTimeout(
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        }),
        PUSH_SUBSCRIBE_TIMEOUT_MS,
        "Permintaan langganan Web Push melewati batas waktu. Silakan coba lagi."
      );
    } catch (err) {
      return {
        ok: false,
        status: "subscribe_error",
        permission,
        subscribed: false,
        message:
          err?.message ||
          "Browser gagal membuat langganan Web Push. Pastikan izin notifikasi aktif dan akses lewat HTTPS/localhost.",
      };
    }
  }

  const payload = extractSubscriptionPayload(subscription);
  if (!payload) {
    return {
      ok: false,
      status: "subscribe_error",
      permission,
      subscribed: false,
      message: "Data langganan push dari browser tidak lengkap.",
    };
  }

  try {
    await subscribePushApi(payload);
    return {
      ok: true,
      status: "subscribed",
      permission,
      subscribed: true,
      message:
        "Notifikasi browser aktif dan perangkat Anda siap menerima pengingat.",
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.status === 401 ? "unauthorized" : "api_error",
      permission,
      subscribed: false,
      authExpired: err?.status === 401,
      message:
        err?.error?.message ||
        "Gagal menyimpan langganan notifikasi ke server.",
    };
  }
}
