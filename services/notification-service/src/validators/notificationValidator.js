const { z } = require("zod");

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

module.exports = {
  subscriptionSchema,
  validateSubscription,
};
