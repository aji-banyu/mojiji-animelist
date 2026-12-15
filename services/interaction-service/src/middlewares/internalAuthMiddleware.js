let hasWarnedMissingKey = false;

/**
 * Middleware untuk memvalidasi akses internal antar-layanan (microservices)
 * Memastikan request terautentikasi ke Interaction Service berasal dari API Gateway
 * yang membawa header x-internal-key yang sah (Audit DevOps MJ-117 & Hardening MJ-173).
 */
function verifyInternalAccess(req, res, next) {
  const internalKey = req.headers["x-internal-key"];
  const expectedKey = (process.env.INTERNAL_KEY || "").trim();
  const appEnv = (process.env.APP_ENV || "").toLowerCase();

  if (!expectedKey) {
    if (appEnv === "production") {
      console.error("[Interaction Service] INTERNAL_KEY wajib dikonfigurasi di environment production!");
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
      console.warn("[Interaction Service] Peringatan: INTERNAL_KEY kosong pada lingkungan staging.");
    }
    return next();
  }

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
  verifyInternalAccess,
};
