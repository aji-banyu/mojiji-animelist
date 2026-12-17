const pool = require("../config/db");

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Validasi tipe gambar berdasarkan magic bytes biner (anti-spoofing ekstensi/MIME)
 */
function detectImageMimeFromMagicBytes(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * POST /api/users/me/media?kind=avatar|banner
 * Mengunggah berkas gambar lokal (JPEG/PNG/WebP, maks 2MB) langsung ke server PostgreSQL
 */
async function uploadProfileMedia(req, res) {
  try {
    const userId = req.user && req.user.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau tidak valid.",
          details: [],
        },
      });
    }

    const kind = String((req.query && req.query.kind) || "").trim().toLowerCase();
    if (kind !== "avatar" && kind !== "banner") {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter kind harus bernilai 'avatar' atau 'banner'.",
          details: [],
        },
      });
    }

    const rawBody = req.body;
    if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Berkas gambar tidak ditemukan atau kosong.",
          details: [],
        },
      });
    }

    if (rawBody.length > MAX_MEDIA_BYTES) {
      return res.status(413).json({
        success: false,
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Ukuran gambar maksimal 2 MB.",
          details: [],
        },
      });
    }

    const detectedMime = detectImageMimeFromMagicBytes(rawBody);
    if (!detectedMime) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Format berkas tidak valid. Hanya gambar JPEG, PNG, atau WebP yang diizinkan.",
          details: [],
        },
      });
    }

    const insertRes = await pool.query(
      `
      INSERT INTO user_service.user_media (user_id, kind, mime_type, data)
      VALUES ($1, $2, $3, $4)
      RETURNING id, kind, mime_type, created_at;
      `,
      [userId, kind, detectedMime, rawBody]
    );

    const savedMedia = insertRes.rows[0];
    const mediaUrl = `/api/users/media/${savedMedia.id}`;
    const columnName = kind === "avatar" ? "avatar_url" : "banner_url";

    // Hapus media lama milik user dengan jenis yang sama agar database tidak menumpuk file yatim
    await pool.query(
      `
      DELETE FROM user_service.user_media
      WHERE user_id = $1 AND kind = $2 AND id <> $3;
      `,
      [userId, kind, savedMedia.id]
    );

    const updateRes = await pool.query(
      `
      UPDATE user_service.users
      SET ${columnName} = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, username, email, display_name, bio, avatar_url, banner_url, created_at;
      `,
      [mediaUrl, userId]
    );

    const updatedUser = updateRes.rows[0];
    return res.status(201).json({
      success: true,
      data: {
        id: savedMedia.id,
        kind: savedMedia.kind,
        mimeType: savedMedia.mime_type,
        url: mediaUrl,
        user: updatedUser
          ? {
              id: updatedUser.id,
              username: updatedUser.username,
              email: updatedUser.email,
              displayName: updatedUser.display_name || null,
              bio: updatedUser.bio || null,
              avatarUrl: updatedUser.avatar_url || null,
              bannerUrl: updatedUser.banner_url || null,
              createdAt: updatedUser.created_at || null,
            }
          : null,
      },
    });
  } catch (error) {
    if (error && (error.code === "42P01" || error.code === "42703")) {
      console.error("[User Service] Skema media profil belum dimigrasi (migrasi 008):", error.message);
      return res.status(503).json({
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Layanan unggah gambar sedang diperbarui. Silakan coba beberapa saat lagi.",
          details: [],
        },
      });
    }

    console.error("[User Service] Error uploadProfileMedia:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan saat mengunggah gambar profil.",
        details: [],
      },
    });
  }
}

/**
 * GET /api/users/media/:id
 * Menyajikan berkas gambar profil biner dengan header cache immutable & nosniff
 */
async function getProfileMedia(req, res) {
  try {
    const mediaId = String((req.params && req.params.id) || "").trim();
    if (!UUID_REGEX.test(mediaId)) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "ID media tidak valid.",
          details: [],
        },
      });
    }

    const result = await pool.query(
      `
      SELECT mime_type, data
      FROM user_service.user_media
      WHERE id = $1
      LIMIT 1;
      `,
      [mediaId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Gambar profil tidak ditemukan.",
          details: [],
        },
      });
    }

    const media = result.rows[0];
    res.setHeader("Content-Type", media.mime_type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return res.status(200).send(media.data);
  } catch (error) {
    if (error && error.code === "42P01") {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Gambar profil tidak ditemukan.",
          details: [],
        },
      });
    }
    console.error("[User Service] Error getProfileMedia:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Gagal memuat gambar profil.",
        details: [],
      },
    });
  }
}

module.exports = {
  detectImageMimeFromMagicBytes,
  uploadProfileMedia,
  getProfileMedia,
};
