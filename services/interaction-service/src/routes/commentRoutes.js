const express = require("express");
const { getComments, createComment } = require("../controllers/commentController");
const { verifyInternalAccess } = require("../middlewares/internalAuthMiddleware");
const { requireAuth } = require("../middlewares/authMiddleware");
const { commentRateLimiter } = require("../middlewares/rateLimiter");

const router = express.Router();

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

module.exports = router;
