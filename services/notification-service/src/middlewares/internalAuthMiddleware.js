/**
 * Middleware untuk memvalidasi akses internal antar-layanan (microservices)
 * Memastikan request privat ke Notification Service berasal dari API Gateway
 * yang menyertakan header x-internal-key yang sah.
 */
function verifyInternalAccess(req, res, next) {
  const internalKey = req.headers["x-internal-key"];
  const expectedKey = process.env.INTERNAL_KEY;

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
