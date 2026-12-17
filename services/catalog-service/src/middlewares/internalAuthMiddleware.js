let hasWarnedMissingKey = false;

/**
 * Middleware untuk memvalidasi akses internal antar-layanan (microservices)
 * Melindungi rute internal seperti /internal/catalog/* dari pemanggilan tidak sah.
 */
function verifyInternalKey(req, res, next) {
  const internalKey = req.headers["x-internal-key"];
  const expectedKey = (process.env.INTERNAL_KEY || "").trim();
  const appEnv = (process.env.APP_ENV || "").toLowerCase();

  if (!expectedKey) {
    if (appEnv === "production") {
      console.error("[Catalog Service] INTERNAL_KEY wajib dikonfigurasi di environment production!");
      return res.status(500).json({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Konfigurasi keamanan internal server belum lengkap.",
          details: [],
        },
      });
    }
    if (appEnv === "staging" && !hasWarnedMissingKey) {
      hasWarnedMissingKey = true;
      console.warn("[Catalog Service] Peringatan: INTERNAL_KEY kosong pada lingkungan staging.");
    }
    return next();
  }

  // Jika INTERNAL_KEY diset di environment, wajibkan header x-internal-key yang cocok
  if (internalKey !== expectedKey) {
    return res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Akses internal ditolak. Kunci internal tidak valid atau tidak disertakan.",
        details: [],
      },
    });
  }

  next();
}

module.exports = {
  verifyInternalKey,
};

