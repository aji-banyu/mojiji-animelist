const jwt = require("jsonwebtoken");
const { extractRequestToken, isTokenRevoked } = require("../services/tokenBlacklist");

/**
 * Middleware untuk membersihkan header identitas dari request klien eksternal.
 * Mencegah serangan spoofing (pemalsuan) identitas seperti menyuntikkan x-user-id palsu dari luar.
 */
function sanitizeHeaders(req, res, next) {
  delete req.headers["x-user-id"];
  delete req.headers["x-user-name"];
  delete req.headers["x-user-email"];
  delete req.headers["x-internal-key"];
  next();
}

/**
 * Middleware untuk mengekstrak dan memverifikasi sesi login (JWT) pengguna.
 * Memeriksa cookie sesi (mojiji_session) atau header Authorization: Bearer <token>,
 * serta memastikan token belum dicabut melalui logout (OBS-PROD-01 / MJ-189).
 */
async function extractSession(req, res, next) {
  const token = extractRequestToken(req);

  if (!token) {
    req.user = null;
    return next();
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    console.error("[API Gateway] JWT_SECRET belum dikonfigurasi di environment!");
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (await isTokenRevoked(token, decoded)) {
      req.user = null;
      req.authError = "TokenRevokedError";
      return next();
    }
    req.user = decoded; // { id, username, email, jti, iat, exp }
  } catch (err) {
    // Sesi kedaluwarsa atau token tidak valid
    req.user = null;
    req.authError = err.name; // e.g. 'TokenExpiredError', 'JsonWebTokenError'
  }

  return next();
}

/**
 * Middleware untuk memproteksi endpoint privat/terlindungi (AC Tiket MJ-064).
 * Menolak permintaan tanpa login atau dengan sesi kedaluwarsa dengan HTTP 401 Unauthorized.
 */
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
        details: [],
      },
    });
  }
  next();
}

/**
 * Middleware proteksi rute campuran (GET publik, mutasi POST/PUT/PATCH/DELETE wajib login).
 * Memastikan tamu yang memanggil endpoint mutasi ditolak 401 UNAUTHORIZED di Gateway
 * sebelum diteruskan ke downstream service yang mewajibkan x-internal-key (MJ-172).
 */
function requireAuthForMutations(req, res, next) {
  const method = String(req.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return next();
  }
  return requireAuth(req, res, next);
}

module.exports = {
  sanitizeHeaders,
  extractSession,
  requireAuth,
  requireAuthForMutations,
};

