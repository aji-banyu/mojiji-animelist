/**
 * Middleware Autentikasi Pengguna untuk Notification Service (US-006)
 * Memverifikasi keberadaan header identitas 'x-user-id' yang disuntikkan
 * secara aman oleh API Gateway setelah verifikasi cookie sesi JWT.
 */
function requireAuth(req, res, next) {
  const userId = req.headers["x-user-id"];
  const username = req.headers["x-user-name"];
  const email = req.headers["x-user-email"];

  if (!userId || String(userId).trim() === "") {
    return res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Anda harus login terlebih dahulu untuk mengakses fitur notifikasi dan pengingat",
        details: [],
      },
    });
  }

  req.user = {
    id: String(userId).trim(),
    username: username ? String(username).trim() : null,
    email: email ? String(email).trim() : null,
  };

  next();
}

module.exports = {
  requireAuth,
};
