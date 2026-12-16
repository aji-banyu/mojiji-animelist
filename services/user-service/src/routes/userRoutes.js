const express = require("express");
const {
  getCurrentUser,
  updateCurrentUser,
  getPublicProfiles,
} = require("../controllers/authController");
const { uploadProfileMedia, getProfileMedia } = require("../controllers/mediaController");
const { requireAuth } = require("../middlewares/authMiddleware");
const { validateUpdateProfile } = require("../validators/authValidator");

const router = express.Router();

// Endpoint Publik Batch Profil Ringkas (tanpa email/data sensitif) untuk avatar & nama komentar
router.get("/public-profiles", getPublicProfiles);

// Endpoint Profil: GET /api/users/me (Wajib login / memiliki cookie sesi)
router.get("/me", requireAuth, getCurrentUser);

// Endpoint Perbarui Profil: PATCH /api/users/me (Wajib login / memiliki cookie sesi)
router.patch("/me", requireAuth, validateUpdateProfile, updateCurrentUser);

// Endpoint Unggah Gambar Profil (Avatar / Banner) biner langsung ke server (maks 2MB)
router.post(
  "/me/media",
  requireAuth,
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "2mb",
  }),
  uploadProfileMedia
);

// Endpoint Publik Pengambilan Media Profil (dengan cache immutable)
router.get("/media/:id", getProfileMedia);

module.exports = router;

