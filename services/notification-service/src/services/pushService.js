const webpush = require("web-push");

let configuredSignature = null;

/**
 * Memeriksa apakah kredensial VAPID Web Push telah dikonfigurasi di environment
 */
function isWebPushConfigured() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  return Boolean(publicKey && privateKey);
}

/**
 * Menginisialisasi kunci VAPID pada pustaka web-push secara malas (lazy) dan aman
 */
function ensureVapidConfigured() {
  if (!isWebPushConfigured()) {
    return false;
  }

  const subject = (process.env.VAPID_SUBJECT || "mailto:admin@mojiji.web.id").trim();
  const publicKey = process.env.VAPID_PUBLIC_KEY.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY.trim();
  const nextSignature = `${subject}|${publicKey}|${privateKey}`;

  if (configuredSignature !== nextSignature) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredSignature = nextSignature;
  }

  return true;
}

/**
 * Mengirim payload Web Push ke satu objek PushSubscription browser
 * @param {{ endpoint: string, p256dh: string, auth: string }} subscription
 * @param {object} payload
 */
async function sendPushNotification(subscription, payload) {
  if (!ensureVapidConfigured()) {
    const err = new Error("VAPID_PUBLIC_KEY atau VAPID_PRIVATE_KEY belum dikonfigurasi");
    err.code = "VAPID_NOT_CONFIGURED";
    throw err;
  }

  const pushSubscription = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  return webpush.sendNotification(pushSubscription, JSON.stringify(payload), {
    TTL: 60 * 60, // 1 jam
  });
}

module.exports = {
  isWebPushConfigured,
  ensureVapidConfigured,
  sendPushNotification,
};
