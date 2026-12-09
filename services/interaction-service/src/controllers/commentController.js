const crypto = require("crypto");
const pool = require("../config/db");
const { validateCreateComment, validateGetComments, validateCommentId } = require("../validators/commentValidator");

/**
 * Penyimpanan in-memory cadangan HANYA untuk dev lokal tanpa PostgreSQL.
 * Dinonaktifkan di staging/production agar gangguan DB tidak diam-diam menulis ke RAM.
 */
const inMemoryComments = [];

function isLocalDevFallbackAllowed() {
  const appEnv = (process.env.APP_ENV || "local").toLowerCase();
  const nodeEnv = (process.env.NODE_ENV || "").toLowerCase();
  return appEnv !== "production" && appEnv !== "staging" && nodeEnv !== "production";
}

/**
 * Sanitasi string sederhana untuk mencegah XSS (Cross-Site Scripting)
 */
function sanitizeContent(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * GET /api/comments/:mediaType/:malId
 * Mengambil daftar komentar publik per judul anime/manga (Tiket MJ-118 - US-005)
 */
async function getComments(req, res) {
  try {
    const validation = validateGetComments(req.params, req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter permintaan tidak valid",
          details: validation.errors,
        },
      });
    }

    const { mediaType, malId, page, limit } = validation.data;
    const offset = (page - 1) * limit;

    try {
      // Hitung total komentar untuk judul terkait (skema & tabel dikelola DBA via dbmate)
      const countQuery = `
        SELECT COUNT(*) AS total 
        FROM interaction_service.comments 
        WHERE media_type = $1 AND mal_id = $2;
      `;
      const countRes = await pool.query(countQuery, [mediaType, malId]);
      const total = parseInt(countRes.rows[0].total, 10) || 0;
      const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

      // Ambil komentar berpaginasi diurutkan dari terbaru (descending)
      const selectQuery = `
        SELECT 
          id, 
          user_id AS "userId", 
          username, 
          media_type AS "mediaType", 
          mal_id AS "malId", 
          content, 
          created_at AS "createdAt", 
          updated_at AS "updatedAt"
        FROM interaction_service.comments 
        WHERE media_type = $1 AND mal_id = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4;
      `;
      const { rows } = await pool.query(selectQuery, [mediaType, malId, limit, offset]);

      return res.status(200).json({
        success: true,
        data: {
          comments: rows,
          pagination: {
            page,
            limit,
            total,
            totalPages,
          },
        },
      });
    } catch (dbError) {
      const isConnectionError =
        dbError.code === "ECONNREFUSED" ||
        dbError.code === "ENOTFOUND" ||
        (dbError.errors && dbError.errors.some((e) => e.code === "ECONNREFUSED")) ||
        String(dbError.message).includes("ECONNREFUSED");

      if (isConnectionError && isLocalDevFallbackAllowed()) {
        // Fallback in-memory khusus dev lokal
        const filtered = inMemoryComments
          .filter((c) => c.mediaType === mediaType && c.malId === malId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const total = filtered.length;
        const totalPages = total > 0 ? Math.ceil(total / limit) : 0;
        const pagedComments = filtered.slice(offset, offset + limit);

        return res.status(200).json({
          success: true,
          data: {
            comments: pagedComments,
            pagination: {
              page,
              limit,
              total,
              totalPages,
            },
          },
        });
      }

      throw dbError;
    }
  } catch (error) {
    console.error("[Get Comments Error]", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat mengambil komentar",
        details: [],
      },
    });
  }
}

/**
 * POST /api/comments/:mediaType/:malId
 * Menambahkan komentar baru pada judul anime atau manga (Tiket MJ-118 - US-005)
 */
async function createComment(req, res) {
  try {
    // 1. Ekstrak data user dari middleware autentikasi
    const userId = req.user.id;
    const username = req.user.username;

    // 2. Validasi parameter URL dan request body
    const validation = validateCreateComment(req.params, req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Validasi komentar gagal",
          details: validation.errors,
        },
      });
    }

    const { mediaType, malId, content } = validation.data;

    // 3. Sanitasi konten komentar dari potensi serangan injeksi XSS
    const sanitizedContent = sanitizeContent(content);

    // 4. Simpan ke PostgreSQL (skema & tabel dikelola DBA via dbmate)
    try {
      const insertQuery = `
        INSERT INTO interaction_service.comments (user_id, username, media_type, mal_id, content)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING 
          id, 
          user_id AS "userId", 
          username, 
          media_type AS "mediaType", 
          mal_id AS "malId", 
          content, 
          created_at AS "createdAt", 
          updated_at AS "updatedAt"
      `;

      const values = [userId, username, mediaType, malId, sanitizedContent];
      const { rows } = await pool.query(insertQuery, values);
      const newComment = rows[0];

      return res.status(201).json({
        success: true,
        data: newComment,
      });
    } catch (dbError) {
      // Jika database offline / ECONNREFUSED di lingkungan lokal, gunakan in-memory fallback
      const isConnectionError =
        dbError.code === "ECONNREFUSED" ||
        dbError.code === "ENOTFOUND" ||
        (dbError.errors && dbError.errors.some((e) => e.code === "ECONNREFUSED")) ||
        String(dbError.message).includes("ECONNREFUSED");

      if (isConnectionError && isLocalDevFallbackAllowed()) {
        const fallbackComment = {
          id: crypto.randomUUID(),
          userId: userId,
          username: username,
          mediaType: mediaType,
          malId: malId,
          content: sanitizedContent,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        inMemoryComments.push(fallbackComment);

        return res.status(201).json({
          success: true,
          data: fallbackComment,
        });
      }

      // Jika error SQL constraint / syntax lain, teruskan ke catch luar
      throw dbError;
    }
  } catch (error) {
    console.error("[Create Comment Error]", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat menyimpan komentar",
        details: [],
      },
    });
  }
}

/**
 * DELETE /api/comments/:id
 * Menghapus komentar milik pengguna sendiri (Strict Ownership Deletion - US-005)
 */
async function deleteComment(req, res) {
  try {
    const userId = req.user.id;

    // 1. Validasi format UUID parameter id
    const validation = validateCommentId(req.params.id);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter ID komentar tidak valid",
          details: validation.errors,
        },
      });
    }

    const commentId = validation.data;

    // 2. Eksekusi DELETE dengan verifikasi kepemilikan ketat (WHERE id = $1 AND user_id = $2)
    try {
      const deleteQuery = `
        DELETE FROM interaction_service.comments
        WHERE id = $1 AND user_id = $2
        RETURNING id;
      `;
      const result = await pool.query(deleteQuery, [commentId, userId]);

      if (!result || !result.rowCount) {
        return res.status(404).json({
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Komentar tidak ditemukan",
            details: [],
          },
        });
      }

      return res.status(204).send();
    } catch (dbError) {
      const isConnectionError =
        dbError.code === "ECONNREFUSED" ||
        dbError.code === "ENOTFOUND" ||
        (dbError.errors && dbError.errors.some((e) => e.code === "ECONNREFUSED")) ||
        String(dbError.message).includes("ECONNREFUSED");

      if (isConnectionError && isLocalDevFallbackAllowed()) {
        const idx = inMemoryComments.findIndex(
          (c) => c.id === commentId && c.userId === userId
        );
        if (idx === -1) {
          return res.status(404).json({
            success: false,
            error: {
              code: "NOT_FOUND",
              message: "Komentar tidak ditemukan",
              details: [],
            },
          });
        }
        inMemoryComments.splice(idx, 1);
        return res.status(204).send();
      }

      throw dbError;
    }
  } catch (error) {
    console.error("[Delete Comment Error]", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat menghapus komentar",
        details: [],
      },
    });
  }
}

module.exports = {
  getComments,
  createComment,
  deleteComment,
};
