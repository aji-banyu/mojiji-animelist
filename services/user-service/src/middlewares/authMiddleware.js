const jwt = require("jsonwebtoken");
const { extractRequestToken, isTokenRevoked } = require("../services/tokenBlacklist");

/**
 * Middleware untuk memproteksi endpoint privat (seperti GET /api/users/me)
 * Mendukung autentikasi via Cookie sesi httpOnly / Bearer JWT maupun header yang diteruskan oleh Gateway
 */
async function requireAuth(req, res, next) {
  const token = extractRequestToken(req);

  // 1. Metode Utama: Verifikasi Token JWT (Cookie atau Bearer)
  if (token) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error("JWT_SECRET belum dikonfigurasi di environment variables!");
      return res.status(500).json({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Konfigurasi keamanan server belum lengkap.",
          details: [],
        },
      });
    }

    try {
      const decoded = jwt.verify(token, jwtSecret);
      if (await isTokenRevoked(token, decoded)) {
        return res.status(401).json({
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Sesi telah diakhiri. Silakan login kembali.",
            details: [],
          },
        });
      }
      req.user = decoded; // { id, username, email, jti, iat, exp }
      return next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak valid atau telah kedaluwarsa. Silakan login kembali.",
          details: [],
        },
      });
    }
  }

  // 2. Metode Sekunder: Header dari Gateway (Tiket MJ-064)
  const gatewayUserId = req.headers["x-user-id"];
  const internalKey = req.headers["x-internal-key"];
  const expectedKey = process.env.INTERNAL_KEY;

  // Hanya izinkan header gateway jika internal key cocok (fail-closed wajib ada di production)
  const isProd = process.env.APP_ENV === "production";
  if (gatewayUserId && ((!expectedKey && !isProd) || (expectedKey && internalKey === expectedKey))) {
    req.user = {
      id: gatewayUserId,
      username: req.headers["x-user-name"] || null,
      email: req.headers["x-user-email"] || null,
    };
    return next();
  }

  // 3. Jika tidak ada kredensial sesi yang valid
  return res.status(401).json({
    success: false,
    error: {
      code: "UNAUTHORIZED",
      message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
      details: [],
    },
  });
}

module.exports = {
  requireAuth,
};
