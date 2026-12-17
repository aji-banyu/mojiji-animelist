import { extractApiErrorMessage } from "@/lib/apiError";

export const MIN_REMINDER_LEAD_MS = 60 * 1000; // 1 menit
export const MAX_REMINDER_MESSAGE_LENGTH = 150;

export const REMINDER_STATUS_FILTERS = [
  { value: "pending", label: "Menunggu" },
  { value: "sent", label: "Terkirim" },
  { value: "failed", label: "Gagal" },
  { value: "all", label: "Semua" },
];

export const REMINDER_MEDIA_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "anime", label: "Anime" },
  { value: "manga", label: "Manga" },
];

export const REMINDER_FORM_MEDIA_FILTERS = [
  { value: "anime", label: "Anime" },
  { value: "manga", label: "Manga" },
];

/**
 * Mengambil nilai YYYY-MM-DD dan HH:mm lokal dari objek Date
 */
export function toLocalDateAndTimeInputs(dateObj) {
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}`,
    time: `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`,
  };
}

/**
 * Menggabungkan input tanggal (YYYY-MM-DD) dan jam (HH:mm) lokal menjadi Date
 */
export function parseLocalDateAndTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const dateParts = String(dateStr).split("-").map(Number);
  const timeParts = String(timeStr).split(":").map(Number);
  if (dateParts.length !== 3 || timeParts.length < 2) return null;

  const [year, month, day] = dateParts;
  const [hour, minute] = timeParts;
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute)
  ) {
    return null;
  }

  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Memvalidasi apakah jadwal minimal +1 menit di masa depan dari waktu sekarang
 */
export function validateScheduleDateTime(dateStr, timeStr, nowMs = Date.now()) {
  const parsed = parseLocalDateAndTime(dateStr, timeStr);
  if (!parsed) {
    return {
      valid: false,
      isoString: null,
      error: "Pilih tanggal dan jam pengingat yang valid.",
    };
  }

  if (parsed.getTime() < nowMs + MIN_REMINDER_LEAD_MS) {
    return {
      valid: false,
      isoString: null,
      error:
        "Waktu pengingat harus minimal 1 menit di masa depan dari waktu sekarang.",
    };
  }

  return {
    valid: true,
    isoString: parsed.toISOString(),
    error: null,
  };
}

export function normalizeReminderItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = raw.id ?? raw._id;
  if (!id) return null;

  return {
    id: String(id),
    userId: raw.userId ?? raw.user_id ?? null,
    mediaType: String(raw.mediaType ?? raw.media_type ?? "anime").toLowerCase(),
    malId: Number(raw.malId ?? raw.mal_id) || 0,
    title: raw.title || "Tanpa Judul",
    message: raw.message ?? null,
    remindAt: raw.remindAt ?? raw.remind_at ?? "",
    status: String(raw.status || "pending").toLowerCase(),
    sentAt: raw.sentAt ?? raw.sent_at ?? null,
    createdAt: raw.createdAt ?? raw.created_at ?? "",
    updatedAt: raw.updatedAt ?? raw.updated_at ?? "",
  };
}

export function formatReminderDateTime(isoString) {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

export function formatReminderCountdown(isoString, status, nowMs) {
  const targetMs = new Date(isoString).getTime();
  if (Number.isNaN(targetMs)) return "";

  if (status === "sent") return "Notifikasi telah diproses";
  if (status === "failed") return "Notifikasi gagal dikirim (perangkat belum terdaftar atau layanan push belum aktif)";
  if (status === "cancelled") return "Dibatalkan";

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return "Jatuh tempo (menunggu worker)";
  }

  const totalMins = Math.ceil(diffMs / 60000);
  if (totalMins < 60) {
    return `Dalam ${totalMins} menit`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours < 24) {
    return mins > 0 ? `Dalam ${hours} jam ${mins} mnt` : `Dalam ${hours} jam`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `Dalam ${days} hari ${remHours} jam` : `Dalam ${days} hari`;
}

export function extractReminderApiError(err, fallbackMessage) {
  return extractApiErrorMessage(err, fallbackMessage, {
    unauthorizedMessage:
      "Sesi Anda telah berakhir. Silakan masuk kembali untuk mengelola pengingat.",
  });
}

export function getStatusBadgeMeta(status) {
  switch (status) {
    case "sent":
      return {
        label: "Terkirim",
        className:
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
      };
    case "failed":
      return {
        label: "Gagal",
        className:
          "bg-destructive/15 text-destructive border-destructive/30",
      };
    case "cancelled":
      return {
        label: "Dibatalkan",
        className: "bg-surface-2 text-text-3 border-border",
      };
    case "pending":
    default:
      return {
        label: "Menunggu",
        className:
          "bg-primary/15 text-primary-text dark:text-primary border-primary/30",
      };
  }
}

/**
 * Mengecek apakah judul dan menit target bentrok dengan pengingat berstatus pending yang sudah ada.
 */
export function findDuplicatePendingReminder(
  pendingReminders = [],
  mediaType,
  malId,
  targetIsoString
) {
  if (!targetIsoString || !malId) return null;
  const targetMinute = Math.floor(new Date(targetIsoString).getTime() / 60000);
  if (!Number.isFinite(targetMinute)) return null;

  const normalizedType = String(mediaType || "anime").toLowerCase();
  const numericId = Number(malId);

  return (
    pendingReminders.find((item) => {
      if (!item || item.status !== "pending") return false;
      if (item.mediaType !== normalizedType || Number(item.malId) !== numericId) {
        return false;
      }
      const itemMs = new Date(item.remindAt).getTime();
      if (!Number.isFinite(itemMs)) return false;
      return Math.floor(itemMs / 60000) === targetMinute;
    }) || null
  );
}
