const express = require("express");
const { getPublicKey, upsertSubscription } = require("../controllers/notificationController");
const { verifyInternalAccess } = require("../middlewares/internalAuthMiddleware");
const { requireAuth } = require("../middlewares/authMiddleware");

const router = express.Router();

/**
 * Endpoint Publik: Ambil VAPID Public Key (US-006 / MJ-134)
 * GET /api/notifications/public-key
 */
router.get("/public-key", getPublicKey);

/**
 * Endpoint Privat: Registrasi / Pembaruan Web Push Subscription (US-006 / MJ-135)
 * POST /api/notifications/subscriptions
 */
router.post("/subscriptions", verifyInternalAccess, requireAuth, upsertSubscription);

module.exports = router;
