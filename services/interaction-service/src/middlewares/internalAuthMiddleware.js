/**
 * Middleware untuk memvalidasi akses internal antar-layanan (microservices)
 * Memastikan request terautentikasi ke Interaction Service berasal dari API Gateway
 * yang membawa header x-internal-key yang sah (Audit DevOps - MJ-117 Fix).
 */
function verifyInternalAccess(req, res, next) {
  const internalKey = req.headers["x-internal-key"];
  const expectedKey = process.env.INTERNAL_KEY;

  // Jika INTERNAL_KEY diset di environment, wajibkan header x-internal-key cocok
  if (expectedKey && internalKey !== expectedKey) {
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
