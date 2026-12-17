const pool = require("../config/db");
const { isWebPushConfigured, sendPushNotification } = require("../services/pushService");

const DEFAULT_POLL_INTERVAL_MS = 60 * 1000; // Interval polling 60 detik (hemat RAM VPS)
const DEFAULT_BATCH_LIMIT = 50;

let hasLoggedMissingVapid = false;

/**
 * Membentuk payload JSON standar notifikasi browser untuk sebuah pengingat
 */
function buildReminderPayload(reminder) {
  const actionVerb = reminder.media_type === "manga" ? "membaca" : "menonton";
  const bodyText =
    reminder.message && String(reminder.message).trim().length > 0
      ? String(reminder.message).trim()
      : `Waktunya ${actionVerb} ${reminder.title}!`;

  return {
    title: `Pengingat MOJIJI: ${reminder.title}`,
    body: bodyText,
    url: `/detail?type=${encodeURIComponent(reminder.media_type)}&id=${encodeURIComponent(reminder.mal_id)}`,
    mediaType: reminder.media_type,
    malId: reminder.mal_id,
    reminderId: reminder.id,
  };
}

/**
 * Memproses batch pengingat yang sudah jatuh tempo (status = 'pending' AND remind_at <= now())
 * Mendukung dependency injection (dbPool, pushSender, isConfigured) untuk unit test terisolasi.
 */
async function processDueReminders(options = {}) {
  const dbPool = options.dbPool || pool;
  const pushSender = options.pushSender || sendPushNotification;
  const checkConfigured =
    typeof options.isConfigured === "function" ? options.isConfigured : isWebPushConfigured;
  const batchLimit = options.batchLimit || DEFAULT_BATCH_LIMIT;

  if (!checkConfigured()) {
    if (!hasLoggedMissingVapid && !options.silent) {
      console.warn(
        "[Reminder Worker] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY belum diset. Pengiriman Web Push dilewati."
      );
      hasLoggedMissingVapid = true;
    }
    return {
      skipped: true,
      reason: "VAPID_NOT_CONFIGURED",
      processed: 0,
      sent: 0,
      failed: 0,
      cleanedSubscriptions: 0,
    };
  }

  hasLoggedMissingVapid = false;

  // 1. Ambil batch pengingat jatuh tempo (memanfaatkan index idx_reminders_status_remind_at)
  const dueQuery = `
    SELECT id, user_id, media_type, mal_id, title, message, remind_at
    FROM notification_service.reminders
    WHERE status = 'pending' AND remind_at <= now()
    ORDER BY remind_at ASC
    LIMIT $1;
  `;
  const { rows: dueReminders } = await dbPool.query(dueQuery, [batchLimit]);

  let sentCount = 0;
  let failedCount = 0;
  let cleanedSubscriptions = 0;

  // 2. Kirim Web Push ke seluruh perangkat terdaftar masing-masing pengguna
  for (const reminder of dueReminders) {
    const subsQuery = `
      SELECT id, endpoint, p256dh, auth
      FROM notification_service.push_subscriptions
      WHERE user_id = $1;
    `;
    const { rows: subscriptions } = await dbPool.query(subsQuery, [reminder.user_id]);

    if (!subscriptions || subscriptions.length === 0) {
      await dbPool.query(
        `UPDATE notification_service.reminders SET status = 'failed' WHERE id = $1;`,
        [reminder.id]
      );
      failedCount += 1;
      continue;
    }

    const payload = buildReminderPayload(reminder);
    let deliveredCount = 0;

    for (const sub of subscriptions) {
      try {
        await pushSender(sub, payload);
        deliveredCount += 1;
      } catch (pushErr) {
        const statusCode = pushErr && (pushErr.statusCode || pushErr.status);
        // 404 Not Found atau 410 Gone berarti endpoint browser sudah kedaluwarsa/unsubscribed -> bersihkan otomatis
        if (statusCode === 404 || statusCode === 410) {
          await dbPool.query(
            `DELETE FROM notification_service.push_subscriptions WHERE id = $1;`,
            [sub.id]
          );
          cleanedSubscriptions += 1;
        } else if (!options.silent) {
          console.error(
            `[Reminder Worker] Gagal mengirim push ke subscription ${sub.id}:`,
            pushErr.message
          );
        }
      }
    }

    if (deliveredCount > 0) {
      await dbPool.query(
        `UPDATE notification_service.reminders SET status = 'sent', sent_at = now() WHERE id = $1;`,
        [reminder.id]
      );
      sentCount += 1;
    } else {
      await dbPool.query(
        `UPDATE notification_service.reminders SET status = 'failed' WHERE id = $1;`,
        [reminder.id]
      );
      failedCount += 1;
    }
  }

  return {
    skipped: false,
    processed: dueReminders.length,
    sent: sentCount,
    failed: failedCount,
    cleanedSubscriptions,
  };
}

/**
 * Menjalankan scheduler polling berkala dengan overlap lock agar tidak menumpuk di memori VPS
 */
function startReminderScheduler(intervalMs = Number(process.env.REMINDER_POLL_INTERVAL_MS) || DEFAULT_POLL_INTERVAL_MS) {
  let isRunning = false;

  const runCycle = async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      await processDueReminders();
    } catch (err) {
      console.error("[Reminder Worker] Error saat memproses pengingat jatuh tempo:", err.message);
    } finally {
      isRunning = false;
    }
  };

  const timer = setInterval(runCycle, intervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  console.log(`[Reminder Worker] Scheduler pengingat aktif (interval ${intervalMs} ms)`);

  return {
    stop() {
      clearInterval(timer);
    },
    runNow: runCycle,
  };
}

module.exports = {
  DEFAULT_POLL_INTERVAL_MS,
  DEFAULT_BATCH_LIMIT,
  buildReminderPayload,
  processDueReminders,
  startReminderScheduler,
};
