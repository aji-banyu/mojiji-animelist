const pool = require("../config/db");
const { validateSubscription } = require("../validators/notificationValidator");

/**
 * GET /api/notifications/public-key
 * Mengembalikan VAPID Public Key bagi klien browser untuk mendaftarkan PushSubscription (US-006 / MJ-134)
 */
function getPublicKey(req, res) {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || "").trim();

  if (!publicKey) {
    return res.status(503).json({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Konfigurasi VAPID Public Key belum tersedia pada server.",
        details: [],
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      publicKey,
    },
  });
}

/**
 * POST /api/notifications/subscriptions
 * Mendaftarkan atau memperbarui token langganan Web Push perangkat pengguna (US-006 / MJ-135)
 */
async function upsertSubscription(req, res) {
  try {
    const userId = req.user.id;

    // 1. Validasi payload W3C PushSubscription
    const validation = validateSubscription(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Data langganan notifikasi tidak valid",
          details: validation.errors,
        },
      });
    }

    const { endpoint, p256dh, auth } = validation.data;

    // 2. UPSERT ke notification_service.push_subscriptions (unik berdasarkan endpoint perangkat)
    const upsertQuery = `
      INSERT INTO notification_service.push_subscriptions (user_id, endpoint, p256dh, auth)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (endpoint)
      DO UPDATE SET
        user_id = EXCLUDED.user_id,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth
      RETURNING
        id,
        user_id AS "userId",
        endpoint,
        created_at AS "createdAt";
    `;

    const { rows } = await pool.query(upsertQuery, [userId, endpoint, p256dh, auth]);
    const saved = rows[0];

    return res.status(201).json({
      success: true,
      data: {
        id: saved.id,
        endpoint: saved.endpoint,
        createdAt: saved.createdAt,
        message: "Langganan notifikasi berhasil didaftarkan",
      },
    });
  } catch (error) {
    console.error("[Upsert Subscription Error]", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat mendaftarkan langganan notifikasi",
        details: [],
      },
    });
  }
}

module.exports = {
  getPublicKey,
  upsertSubscription,
};
