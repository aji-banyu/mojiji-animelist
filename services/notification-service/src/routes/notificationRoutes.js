const express = require("express");
const {
  getPublicKey,
  upsertSubscription,
  getReminders,
  createReminder,
  deleteReminder,
} = require("../controllers/notificationController");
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

/**
 * Endpoint Privat: Manajemen Pengingat Manual (US-006 / MJ-136)
 * GET    /api/notifications/reminders?status=pending|sent|cancelled|failed|all
 * POST   /api/notifications/reminders
 * DELETE /api/notifications/reminders/:id
 */
router.get("/reminders", verifyInternalAccess, requireAuth, getReminders);
router.post("/reminders", verifyInternalAccess, requireAuth, createReminder);
router.delete("/reminders/:id", verifyInternalAccess, requireAuth, deleteReminder);

module.exports = router;
