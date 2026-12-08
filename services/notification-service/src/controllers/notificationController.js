const pool = require("../config/db");
const {
  validateSubscription,
  validateCreateReminder,
  validateGetRemindersQuery,
  validateReminderId,
} = require("../validators/notificationValidator");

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

/**
 * GET /api/notifications/reminders
 * Mengambil daftar pengingat milik pengguna yang sedang login (US-006 / MJ-136)
 */
async function getReminders(req, res) {
  try {
    const userId = req.user.id;

    const validation = validateGetRemindersQuery(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter filter pengingat tidak valid",
          details: validation.errors,
        },
      });
    }

    const { status } = validation.data;
    const values = [userId];
    let queryText = `
      SELECT
        id,
        user_id AS "userId",
        media_type AS "mediaType",
        mal_id AS "malId",
        title,
        message,
        remind_at AS "remindAt",
        status,
        sent_at AS "sentAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM notification_service.reminders
      WHERE user_id = $1
    `;

    if (status !== "all") {
      values.push(status);
      queryText += ` AND status = $2`;
    }

    queryText += ` ORDER BY remind_at ASC, created_at DESC;`;

    const { rows } = await pool.query(queryText, values);

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("[Get Reminders Error]", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat mengambil daftar pengingat",
        details: [],
      },
    });
  }
}

/**
 * POST /api/notifications/reminders
 * Menjadwalkan pengingat baru minimal +1 menit di masa depan (US-006 / MJ-136)
 */
async function createReminder(req, res) {
  try {
    const userId = req.user.id;

    const validation = validateCreateReminder(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: validation.message,
          details: validation.errors,
        },
      });
    }

    const { mediaType, malId, title, remindAt, message } = validation.data;

    const insertQuery = `
      INSERT INTO notification_service.reminders (
        user_id,
        media_type,
        mal_id,
        title,
        message,
        remind_at,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'pending')
      RETURNING
        id,
        user_id AS "userId",
        media_type AS "mediaType",
        mal_id AS "malId",
        title,
        message,
        remind_at AS "remindAt",
        status,
        sent_at AS "sentAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt";
    `;

    const { rows } = await pool.query(insertQuery, [
      userId,
      mediaType,
      malId,
      title,
      message,
      remindAt,
    ]);

    return res.status(201).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("[Create Reminder Error]", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat menyimpan pengingat",
        details: [],
      },
    });
  }
}

/**
 * DELETE /api/notifications/reminders/:id
 * Menghapus/membatalkan pengingat milik pengguna sendiri (Strict Ownership - AC-006-07 / MJ-136)
 */
async function deleteReminder(req, res) {
  try {
    const userId = req.user.id;

    const validation = validateReminderId(req.params.id);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter ID pengingat tidak valid",
          details: validation.errors,
        },
      });
    }

    const reminderId = validation.data;
    const deleteQuery = `
      DELETE FROM notification_service.reminders
      WHERE id = $1 AND user_id = $2
      RETURNING id;
    `;

    const result = await pool.query(deleteQuery, [reminderId, userId]);
    if (!result || !result.rowCount) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Pengingat tidak ditemukan",
          details: [],
        },
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error("[Delete Reminder Error]", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat menghapus pengingat",
        details: [],
      },
    });
  }
}

module.exports = {
  getPublicKey,
  upsertSubscription,
  getReminders,
  createReminder,
  deleteReminder,
};
