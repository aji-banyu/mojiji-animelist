const express = require("express");
const {
  getComments,
  getMyComments,
  createComment,
  deleteComment,
  streamComments,
} = require("../controllers/commentController");
const { verifyInternalAccess } = require("../middlewares/internalAuthMiddleware");
const { requireAuth } = require("../middlewares/authMiddleware");
const { commentRateLimiter } = require("../middlewares/rateLimiter");

const router = express.Router();

/**
 * Endpoint Privat (Wajib Login + Internal Key): Riwayat Komentar Pengguna (Halaman Profil)
 * Diletakkan sebelum /:mediaType/:malId agar tidak tertangkap sebagai parameter dinamis.
 */
router.get("/me", verifyInternalAccess, requireAuth, getMyComments);
router.get("/comments/me", verifyInternalAccess, requireAuth, getMyComments);

/**
 * Endpoint Publik SSE Realtime Stream per judul anime/manga
 */
router.get("/:mediaType/:malId/stream", streamComments);
router.get("/comments/:mediaType/:malId/stream", streamComments);

/**
 * Endpoint Publik: Membaca Komentar (US-005)
 * Mendukung path /:mediaType/:malId atau query string (?type=&malId= / ?mediaType=&malId=)
 */
router.get("/:mediaType/:malId", getComments);
router.get("/comments/:mediaType/:malId", getComments);
router.get("/", getComments);
router.get("/comments", getComments);

/**
 * Endpoint Privat (Wajib Login + Internal Key): Menulis Komentar (US-005)
 * Mendukung path POST /api/comments/:mediaType/:malId maupun POST /api/interaction/comments (body: mediaType, malId, content)
 */
router.post("/:mediaType/:malId", verifyInternalAccess, requireAuth, commentRateLimiter, createComment);
router.post("/comments/:mediaType/:malId", verifyInternalAccess, requireAuth, commentRateLimiter, createComment);
router.post("/", verifyInternalAccess, requireAuth, commentRateLimiter, createComment);
router.post("/comments", verifyInternalAccess, requireAuth, commentRateLimiter, createComment);

/**
 * Endpoint Privat (Wajib Login + Internal Key + Ownership): Menghapus Komentar (US-005)
 * Mendukung path DELETE /api/comments/:id dan alias DELETE /api/interaction/comments/:id
 */
router.delete("/comments/:id", verifyInternalAccess, requireAuth, deleteComment);
router.delete("/:id", verifyInternalAccess, requireAuth, deleteComment);

module.exports = router;
