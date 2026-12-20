const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { extractRequestToken, revokeToken } = require("../services/tokenBlacklist");

function formatUserProfile(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.display_name || null,
    bio: user.bio || null,
    avatarUrl: user.avatar_url || null,
    bannerUrl: user.banner_url || null,
    createdAt: user.created_at || null,
  };
}

/**
 * 1. POST /api/auth/register (Tiket MJ-043)
 * Mendaftarkan akun baru dan menyimpan password dalam bentuk hash bcrypt
 */
async function register(req, res) {
  try {
    const { username, email, password } = req.validatedData || req.body;

    // Periksa apakah email (case-insensitive) atau username sudah terdaftar
    const existingCheckQuery = `
      SELECT id, username, email 
      FROM user_service.users 
      WHERE LOWER(email) = LOWER($1) OR username = $2
      LIMIT 1;
    `;
    const existingResult = await pool.query(existingCheckQuery, [email, username]);

    if (existingResult.rows.length > 0) {
      const existingUser = existingResult.rows[0];
      const conflictDetails = [];

      if (existingUser.email.toLowerCase() === email.toLowerCase()) {
        conflictDetails.push("Email sudah digunakan");
      }
      if (existingUser.username.toLowerCase() === username.toLowerCase()) {
        conflictDetails.push("Username sudah digunakan");
      }

      return res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Email atau username sudah digunakan",
          details: conflictDetails,
        },
      });
    }

    // Hash password menggunakan bcryptjs (salt cost = 10)
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Simpan ke database
    const insertUserQuery = `
      INSERT INTO user_service.users (username, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, username, email, created_at;
    `;
    const insertResult = await pool.query(insertUserQuery, [username, email, passwordHash]);
    const newUser = insertResult.rows[0];

    return res.status(201).json({
      success: true,
      data: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        createdAt: newUser.created_at,
      },
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Email atau username sudah digunakan",
          details: ["Data akun dengan username atau email tersebut sudah terdaftar."],
        },
      });
    }

    console.error("Error pada register:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat memproses registrasi",
        details: [],
      },
    });
  }
}

/**
 * 2. POST /api/auth/login (Tiket MJ-044)
 * Memverifikasi kredensial dan menerbitkan cookie sesi JWT
 */
async function login(req, res) {
  try {
    const { email, password } = req.validatedData || req.body;

    // Cari user berdasarkan email (case-insensitive) beserta field profil jika sudah termigrasi
    let userResult;
    try {
      const findUserQuery = `
        SELECT id, username, email, password_hash, display_name, bio, avatar_url, banner_url, created_at
        FROM user_service.users
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1;
      `;
      userResult = await pool.query(findUserQuery, [email]);
    } catch (dbErr) {
      if (dbErr && dbErr.code === "42703") {
        const legacyQuery = `
          SELECT id, username, email, password_hash, created_at
          FROM user_service.users
          WHERE LOWER(email) = LOWER($1)
          LIMIT 1;
        `;
        userResult = await pool.query(legacyQuery, [email]);
      } else {
        throw dbErr;
      }
    }

    // Jika user tidak ditemukan
    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Email atau password salah",
          details: [],
        },
      });
    }

    const user = userResult.rows[0];

    // Bandingkan password plaintext dengan hash di database
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Email atau password salah",
          details: [],
        },
      });
    }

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

    // Buat token JWT berlaku selama 7 hari dengan klaim jti unik untuk pencabutan sesi saat logout (MJ-189)
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      jwtSecret,
      { expiresIn: "7d", jwtid: crypto.randomUUID() }
    );

    // Konfigurasi cookie sesi httpOnly sesuai panduan keamanan tim di PRD
    const cookieName = process.env.COOKIE_NAME || "mojiji_session";
    const isProduction =
      process.env.APP_ENV === "production" ||
      process.env.APP_ENV === "staging" ||
      process.env.NODE_ENV === "production";

    res.cookie(cookieName, token, {
      httpOnly: true, // Mencegah akses via JavaScript di browser (proteksi XSS)
      secure: isProduction, // Aktif hanya pada HTTPS (di staging & prod)
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari dalam milidetik
      path: "/",
    });

    // Kembalikan data user non-sensitif (tanpa token di JSON dan tanpa password)
    return res.status(200).json({
      success: true,
      data: formatUserProfile(user),
    });
  } catch (error) {
    console.error("Error pada login:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat memproses login",
        details: [],
      },
    });
  }
}

/**
 * 3. POST /api/auth/logout (Tiket MJ-044 & MJ-189)
 * Mengakhiri sesi pengguna dengan menghapus cookie sesi dan mencabut token JWT aktif di Redis
 */
async function logout(req, res) {
  try {
    const cookieName = process.env.COOKIE_NAME || "mojiji_session";
    const isProduction =
      process.env.APP_ENV === "production" ||
      process.env.APP_ENV === "staging" ||
      process.env.NODE_ENV === "production";

    const token = extractRequestToken(req);
    const jwtSecret = process.env.JWT_SECRET;
    if (token && jwtSecret) {
      try {
        const decoded = jwt.verify(token, jwtSecret);
        await revokeToken(token, decoded);
      } catch (_) {
        // Token sudah kedaluwarsa atau tidak valid; tetap lanjutkan penghapusan cookie
      }
    }

    // Hapus cookie sesi
    res.clearCookie(cookieName, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      data: {
        message: "Logout berhasil",
      },
    });
  } catch (error) {
    console.error("Error pada logout:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat memproses logout",
        details: [],
      },
    });
  }
}

/**
 * 4. GET /api/users/me (Tiket MJ-044 & US-010)
 * Mengambil profil akun pengguna yang sedang login
 */
async function getCurrentUser(req, res) {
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

    let result;
    try {
      const query = `
        SELECT id, username, email, display_name, bio, avatar_url, banner_url, created_at
        FROM user_service.users
        WHERE id = $1
        LIMIT 1;
      `;
      result = await pool.query(query, [userId]);
    } catch (dbErr) {
      if (dbErr && dbErr.code === "42703") {
        const legacyQuery = `
          SELECT id, username, email, created_at
          FROM user_service.users
          WHERE id = $1
          LIMIT 1;
        `;
        result = await pool.query(legacyQuery, [userId]);
      } else {
        throw dbErr;
      }
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Data profil pengguna tidak ditemukan.",
          details: [],
        },
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      data: formatUserProfile(user),
    });
  } catch (error) {
    console.error("Error pada getCurrentUser:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat mengambil data profil pengguna",
        details: [],
      },
    });
  }
}

/**
 * 5. PATCH /api/users/me
 * Memperbarui profil akun pengguna (displayName, bio, avatarUrl, bannerUrl) di PostgreSQL
 */
async function updateCurrentUser(req, res) {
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

    const data = req.validatedData || {};
    const updates = [];
    const values = [];

    if (data.hasDisplayName) {
      values.push(data.displayName);
      updates.push(`display_name = $${values.length}`);
    }
    if (data.hasBio) {
      values.push(data.bio);
      updates.push(`bio = $${values.length}`);
    }
    if (data.hasAvatarUrl) {
      values.push(data.avatarUrl);
      updates.push(`avatar_url = $${values.length}`);
    }
    if (data.hasBannerUrl) {
      values.push(data.bannerUrl);
      updates.push(`banner_url = $${values.length}`);
    }

    if (updates.length === 0) {
      return getCurrentUser(req, res);
    }

    updates.push("updated_at = CURRENT_TIMESTAMP");
    values.push(userId);

    const updateQuery = `
      UPDATE user_service.users
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
      RETURNING id, username, email, display_name, bio, avatar_url, banner_url, created_at;
    `;

    const result = await pool.query(updateQuery, values);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Data profil pengguna tidak ditemukan.",
          details: [],
        },
      });
    }

    // Bersihkan berkas media biner lama jika pengguna menghapus atau mengganti ke URL/preset lain
    const cleanupKinds = [];
    if (data.hasAvatarUrl && (!data.avatarUrl || !data.avatarUrl.startsWith("/api/users/media/"))) {
      cleanupKinds.push("avatar");
    }
    if (data.hasBannerUrl && (!data.bannerUrl || !data.bannerUrl.startsWith("/api/users/media/"))) {
      cleanupKinds.push("banner");
    }
    if (cleanupKinds.length > 0) {
      try {
        await pool.query(
          `DELETE FROM user_service.user_media WHERE user_id = $1 AND kind = ANY($2::varchar[]);`,
          [userId, cleanupKinds]
        );
      } catch {
        // Abaikan jika tabel user_media belum dimigrasi
      }
    }

    return res.status(200).json({
      success: true,
      data: formatUserProfile(result.rows[0]),
    });
  } catch (error) {
    if (error && (error.code === "42703" || error.code === "42P01")) {
      console.error("[User Service] Skema profil belum dimigrasi (migrasi 008):", error.message);
      return res.status(503).json({
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Layanan pembaruan profil sedang diperbarui. Silakan coba beberapa saat lagi.",
          details: [],
        },
      });
    }

    console.error("Error pada updateCurrentUser:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat memperbarui profil pengguna",
        details: [],
      },
    });
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatPublicUserProfile(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name || null,
    avatarUrl: user.avatar_url || null,
  };
}

/**
 * 6. GET /api/users/public-profiles?ids=uuid1,uuid2,...
 * Mengambil profil publik ringkas (tanpa email/password) untuk kebutuhan tampilan komentar & balasan
 */
async function getPublicProfiles(req, res) {
  try {
    const rawIds = String((req.query && req.query.ids) || "");
    const uniqueIds = Array.from(
      new Set(
        rawIds
          .split(",")
          .map((id) => id.trim())
          .filter((id) => UUID_REGEX.test(id))
      )
    ).slice(0, 100);

    if (uniqueIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: { profiles: {} },
      });
    }

    let rows = [];
    try {
      const result = await pool.query(
        `
        SELECT id, username, display_name, avatar_url
        FROM user_service.users
        WHERE id = ANY($1::uuid[]);
        `,
        [uniqueIds]
      );
      rows = result.rows || [];
    } catch (dbErr) {
      if (dbErr && dbErr.code === "42703") {
        const legacyRes = await pool.query(
          `
          SELECT id, username
          FROM user_service.users
          WHERE id = ANY($1::uuid[]);
          `,
          [uniqueIds]
        );
        rows = legacyRes.rows || [];
      } else {
        throw dbErr;
      }
    }

    const profiles = {};
    for (const row of rows) {
      profiles[row.id] = formatPublicUserProfile(row);
    }

    return res.status(200).json({
      success: true,
      data: { profiles },
    });
  } catch (error) {
    console.error("[User Service] Error getPublicProfiles:", error.message);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Gagal mengambil daftar profil publik.",
        details: [],
      },
    });
  }
}

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  updateCurrentUser,
  getPublicProfiles,
};
