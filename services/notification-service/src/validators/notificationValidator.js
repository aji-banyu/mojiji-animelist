const { z } = require("zod");

const MIN_REMINDER_LEAD_MS = 60 * 1000; // Minimal +1 menit dari waktu server (AC-006-05 / Q-124-08)
const ALLOWED_REMINDER_STATUS_FILTERS = ["pending", "sent", "cancelled", "failed", "all", "active"];

/**
 * Skema validasi PushSubscription sesuai standar W3C Web Push API (Tiket MJ-135)
 * Menerima { endpoint, keys: { p256dh, auth } } (serta fallback flat { endpoint, p256dh, auth })
 */
const subscriptionSchema = z.object({
  endpoint: z
    .string({
      required_error: "Field 'endpoint' wajib diisi",
      invalid_type_error: "Field 'endpoint' harus berupa teks URL",
    })
    .trim()
    .url("Format URL 'endpoint' tidak valid")
    .refine((val) => val.startsWith("https://") || val.startsWith("http://"), {
      message: "URL 'endpoint' harus menggunakan protokol http atau https",
    }),
  p256dh: z
    .string({
      required_error: "Kunci 'p256dh' wajib diisi",
      invalid_type_error: "Kunci 'p256dh' harus berupa teks string",
    })
    .trim()
    .min(1, "Kunci 'p256dh' tidak boleh kosong"),
  auth: z
    .string({
      required_error: "Kunci 'auth' wajib diisi",
      invalid_type_error: "Kunci 'auth' harus berupa teks string",
    })
    .trim()
    .min(1, "Kunci 'auth' tidak boleh kosong"),
});

/**
 * Skema validasi pembuatan pengingat baru (Tiket MJ-136 - US-006)
 */
const createReminderSchema = z.object({
  mediaType: z
    .string({
      required_error: "Parameter 'mediaType' wajib diisi",
      invalid_type_error: "Parameter 'mediaType' harus berupa string",
    })
    .refine((val) => val === "anime" || val === "manga", {
      message: "mediaType harus bernilai 'anime' atau 'manga'",
    }),
  malId: z
    .any()
    .transform((val) => Number(val))
    .refine((val) => !isNaN(val) && Number.isInteger(val) && val > 0, {
      message: "malId harus berupa bilangan bulat positif",
    }),
  title: z
    .string({
      required_error: "Judul 'title' wajib diisi",
      invalid_type_error: "Judul 'title' harus berupa teks string",
    })
    .trim()
    .min(1, "Judul 'title' tidak boleh kosong")
    .max(200, "Judul 'title' maksimal 200 karakter"),
  remindAt: z
    .string({
      required_error: "Waktu pengingat 'remindAt' wajib diisi",
      invalid_type_error: "Waktu pengingat 'remindAt' harus berupa string ISO 8601",
    })
    .trim()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Format waktu 'remindAt' tidak valid (harus berupa string tanggal ISO 8601)",
    }),
  message: z
    .string({ invalid_type_error: "Catatan 'message' harus berupa teks string" })
    .trim()
    .max(250, "Catatan 'message' maksimal 250 karakter")
    .nullable()
    .optional(),
});

const reminderQuerySchema = z.object({
  status: z
    .string()
    .trim()
    .toLowerCase()
    .refine((val) => ALLOWED_REMINDER_STATUS_FILTERS.includes(val), {
      message: "Filter status tidak valid. Pilihan: pending, sent, cancelled, failed, atau all",
    })
    .optional()
    .default("pending"),
});

const reminderIdSchema = z
  .string({
    required_error: "ID pengingat wajib diisi",
    invalid_type_error: "ID pengingat harus berupa string UUID",
  })
  .uuid("Format ID pengingat tidak valid (harus berupa UUID)");

/**
 * Validasi payload pendaftaran Web Push Subscription (POST /api/notifications/subscriptions)
 */
function validateSubscription(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      success: false,
      errors: ["Request body wajib berupa JSON object dan tidak boleh kosong"],
    };
  }

  const keys = body.keys && typeof body.keys === "object" ? body.keys : {};
  const normalizedInput = {
    endpoint: body.endpoint,
    p256dh: keys.p256dh !== undefined ? keys.p256dh : body.p256dh,
    auth: keys.auth !== undefined ? keys.auth : body.auth,
  };

  const result = subscriptionSchema.safeParse(normalizedInput);
  if (!result.success) {
    const issues = result.error.issues || [];
    return {
      success: false,
      errors: issues.map((issue) => issue.message),
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

/**
 * Validasi payload pembuatan pengingat (POST /api/notifications/reminders)
 * Menerima alias scheduledAt/remind_at dan note/message sesuai kontrak MJ-124
 */
function validateCreateReminder(body, nowMs = Date.now()) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      success: false,
      message: "Data pengingat tidak valid",
      errors: ["Request body wajib berupa JSON object dan tidak boleh kosong"],
    };
  }

  const rawMessage = body.message !== undefined ? body.message : body.note;
  const normalizedInput = {
    mediaType: body.mediaType !== undefined ? body.mediaType : body.type,
    malId: body.malId !== undefined ? body.malId : body.mal_id,
    title: body.title,
    remindAt:
      body.remindAt !== undefined
        ? body.remindAt
        : body.scheduledAt !== undefined
          ? body.scheduledAt
          : body.remind_at,
    message: rawMessage === undefined ? null : rawMessage,
  };

  const result = createReminderSchema.safeParse(normalizedInput);
  if (!result.success) {
    const issues = result.error.issues || [];
    return {
      success: false,
      message: "Validasi pengingat gagal",
      errors: issues.map((issue) => issue.message),
    };
  }

  const parsedRemindAtMs = Date.parse(result.data.remindAt);
  if (parsedRemindAtMs < nowMs + MIN_REMINDER_LEAD_MS) {
    return {
      success: false,
      message: "Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)",
      errors: ["remindAt harus minimal 1 menit lebih maju dari waktu server saat ini"],
    };
  }

  const cleanedMessage =
    typeof result.data.message === "string" && result.data.message.length > 0
      ? result.data.message
      : null;

  return {
    success: true,
    data: {
      mediaType: result.data.mediaType,
      malId: result.data.malId,
      title: result.data.title,
      remindAt: new Date(parsedRemindAtMs).toISOString(),
      message: cleanedMessage,
    },
  };
}

/**
 * Validasi query string untuk GET /api/notifications/reminders?status=...
 */
function validateGetRemindersQuery(query = {}) {
  const result = reminderQuerySchema.safeParse(query);
  if (!result.success) {
    const issues = result.error.issues || [];
    return {
      success: false,
      errors: issues.map((issue) => issue.message),
    };
  }

  // Normalisasi alias 'active' -> 'pending'
  const normalizedStatus = result.data.status === "active" ? "pending" : result.data.status;

  return {
    success: true,
    data: {
      status: normalizedStatus,
    },
  };
}

/**
 * Validasi parameter UUID :id untuk DELETE /api/notifications/reminders/:id
 */
function validateReminderId(id) {
  const result = reminderIdSchema.safeParse(id);
  if (!result.success) {
    const issues = result.error.issues || [];
    return {
      success: false,
      errors: issues.map((issue) => issue.message),
    };
  }

  return {
    success: true,
    data: result.data,
  };
}

module.exports = {
  MIN_REMINDER_LEAD_MS,
  subscriptionSchema,
  createReminderSchema,
  reminderQuerySchema,
  reminderIdSchema,
  validateSubscription,
  validateCreateReminder,
  validateGetRemindersQuery,
  validateReminderId,
};
