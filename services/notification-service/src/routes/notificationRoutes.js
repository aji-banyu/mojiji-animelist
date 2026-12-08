const express = require("express");
const { getPublicKey } = require("../controllers/notificationController");

const router = express.Router();

/**
 * Endpoint Publik: Ambil VAPID Public Key (US-006 / MJ-134)
 * GET /api/notifications/public-key
 */
router.get("/public-key", getPublicKey);

module.exports = router;
