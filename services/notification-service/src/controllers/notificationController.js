/**
 * GET /api/notifications/public-key
 * Mengembalikan VAPID Public Key bagi klien browser untuk mendaftarkan PushSubscription (US-006)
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

module.exports = {
  getPublicKey,
};
