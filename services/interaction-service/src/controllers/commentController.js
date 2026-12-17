const crypto = require("crypto");
const { EventEmitter } = require("events");
const pool = require("../config/db");
const { fetchPublicProfilesMap } = require("../services/userClient");
const {
  validateCreateComment,
  validateGetComments,
  validateGetMyComments,
  validateCommentId,
} = require("../validators/commentValidator");

const commentEvents = new EventEmitter();
commentEvents.setMaxListeners(0);

function getThreadChannel(mediaType, malId) {
  return `${String(mediaType || "").toLowerCase()}:${Number(malId)}`;
}

function broadcastCommentEvent(mediaType, malId, eventType, payload = {}) {
  const channel = getThreadChannel(mediaType, malId);
  commentEvents.emit(channel, {
    eventType,
    mediaType: String(mediaType || "").toLowerCase(),
    malId: Number(malId),
    ...payload,
  });
}

async function enrichCommentsWithProfiles(comments = []) {
  if (!Array.isArray(comments) || comments.length === 0) return comments;

  const userIds = [];
  for (const comment of comments) {
    if (comment && comment.userId) userIds.push(comment.userId);
    if (comment && Array.isArray(comment.replies)) {
      for (const reply of comment.replies) {
        if (reply && reply.userId) userIds.push(reply.userId);
      }
    }
  }

  const profileMap = await fetchPublicProfilesMap(userIds);
  const attachProfile = (item) => {
    const profile = item?.userId ? profileMap[item.userId] : null;
    const enrichedReplies = Array.isArray(item?.replies)
      ? item.replies.map(attachProfile)
      : undefined;
    return {
      ...item,
      displayName: profile?.displayName || null,
      avatarUrl: profile?.avatarUrl || null,
      ...(enrichedReplies !== undefined ? { replies: enrichedReplies } : {}),
    };
  };

  return comments.map(attachProfile);
}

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
      // Hitung total seluruh komentar (induk + balasan) untuk header jumlah diskusi
      const countQuery = `
        SELECT COUNT(*) AS total 
        FROM interaction_service.comments 
        WHERE media_type = $1 AND mal_id = $2;
      `;
      const countRes = await pool.query(countQuery, [mediaType, malId]);
      const total = parseInt(countRes.rows[0].total, 10) || 0;

      try {
        // Hitung total komentar induk untuk paginasi thread
        const rootCountRes = await pool.query(
          `
          SELECT COUNT(*) AS total
          FROM interaction_service.comments
          WHERE media_type = $1 AND mal_id = $2 AND parent_id IS NULL;
          `,
          [mediaType, malId]
        );
        const totalRoots = parseInt(rootCountRes.rows[0].total, 10) || 0;
        const totalPages = totalRoots > 0 ? Math.ceil(totalRoots / limit) : 0;

        // Ambil komentar induk berpaginasi diurutkan dari terbaru
        const selectQuery = `
          SELECT 
            id, 
            user_id AS "userId", 
            username, 
            media_type AS "mediaType", 
            mal_id AS "malId",
            parent_id AS "parentId",
            content, 
            created_at AS "createdAt", 
            updated_at AS "updatedAt"
          FROM interaction_service.comments 
          WHERE media_type = $1 AND mal_id = $2 AND parent_id IS NULL
          ORDER BY created_at DESC
          LIMIT $3 OFFSET $4;
        `;
        const { rows: rootRows } = await pool.query(selectQuery, [mediaType, malId, limit, offset]);

        let repliesByParent = new Map();
        if (rootRows.length > 0) {
          const parentIds = rootRows.map((r) => r.id);
          const repliesRes = await pool.query(
            `
            SELECT
              id,
              user_id AS "userId",
              username,
              media_type AS "mediaType",
              mal_id AS "malId",
              parent_id AS "parentId",
              content,
              created_at AS "createdAt",
              updated_at AS "updatedAt"
            FROM interaction_service.comments
            WHERE parent_id = ANY($1::uuid[])
            ORDER BY created_at ASC;
            `,
            [parentIds]
          );

          for (const reply of repliesRes.rows) {
            const key = String(reply.parentId);
            if (!repliesByParent.has(key)) repliesByParent.set(key, []);
            repliesByParent.get(key).push(reply);
          }
        }

        const threadedComments = rootRows.map((row) => ({
          ...row,
          replies: repliesByParent.get(String(row.id)) || [],
        }));
        const enrichedComments = await enrichCommentsWithProfiles(threadedComments);

        return res.status(200).json({
          success: true,
          data: {
            comments: enrichedComments,
            pagination: {
              page,
              limit,
              total,
              totalRoots,
              totalPages,
            },
          },
        });
      } catch (colErr) {
        if (colErr && colErr.code === "42703") {
          const totalPages = total > 0 ? Math.ceil(total / limit) : 0;
          const legacySelectQuery = `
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
          const { rows } = await pool.query(legacySelectQuery, [mediaType, malId, limit, offset]);
          const enrichedLegacy = await enrichCommentsWithProfiles(
            rows.map((row) => ({ ...row, parentId: null, replies: [] }))
          );
          return res.status(200).json({
            success: true,
            data: {
              comments: enrichedLegacy,
              pagination: { page, limit, total, totalPages },
            },
          });
        }
        throw colErr;
      }
    } catch (dbError) {
      const isConnectionError =
        dbError.code === "ECONNREFUSED" ||
        dbError.code === "ENOTFOUND" ||
        (dbError.errors && dbError.errors.some((e) => e.code === "ECONNREFUSED")) ||
        String(dbError.message).includes("ECONNREFUSED");

      if (isConnectionError && isLocalDevFallbackAllowed()) {
        // Fallback in-memory khusus dev lokal
        const allForTarget = inMemoryComments.filter(
          (c) => c.mediaType === mediaType && c.malId === malId
        );
        const roots = allForTarget
          .filter((c) => !c.parentId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const total = allForTarget.length;
        const totalRoots = roots.length;
        const totalPages = totalRoots > 0 ? Math.ceil(totalRoots / limit) : 0;
        const pagedRoots = roots.slice(offset, offset + limit).map((root) => ({
          ...root,
          replies: allForTarget
            .filter((r) => r.parentId === root.id)
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
        }));

        return res.status(200).json({
          success: true,
          data: {
            comments: pagedRoots,
            pagination: {
              page,
              limit,
              total,
              totalRoots,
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

    const { mediaType, malId, content, parentId } = validation.data;

    // 3. Sanitasi konten komentar dari potensi serangan injeksi XSS
    const sanitizedContent = sanitizeContent(content);

    // 4. Simpan ke PostgreSQL (mendukung balasan komentar via parent_id)
    try {
      let resolvedParentId = null;
      if (parentId) {
        const parentCheck = await pool.query(
          `
          SELECT id, media_type AS "mediaType", mal_id AS "malId", parent_id AS "parentId"
          FROM interaction_service.comments
          WHERE id = $1
          LIMIT 1;
          `,
          [parentId]
        );
        const parentRow = parentCheck.rows && parentCheck.rows[0];
        if (
          !parentRow ||
          parentRow.mediaType !== mediaType ||
          Number(parentRow.malId) !== Number(malId)
        ) {
          return res.status(404).json({
            success: false,
            error: {
              code: "NOT_FOUND",
              message: "Komentar yang ingin dibalas tidak ditemukan.",
              details: [],
            },
          });
        }
        // Ratakan balasan bertingkat ke thread induk 1 level agar rapi di desktop & mobile
        resolvedParentId = parentRow.parentId || parentRow.id;
      }

      const insertQuery = `
        INSERT INTO interaction_service.comments (user_id, username, media_type, mal_id, parent_id, content)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING 
          id, 
          user_id AS "userId", 
          username, 
          media_type AS "mediaType", 
          mal_id AS "malId",
          parent_id AS "parentId",
          content, 
          created_at AS "createdAt", 
          updated_at AS "updatedAt"
      `;

      const values = [userId, username, mediaType, malId, resolvedParentId, sanitizedContent];
      const { rows } = await pool.query(insertQuery, values);
      const [enrichedCreated] = await enrichCommentsWithProfiles([rows[0]]);

      broadcastCommentEvent(mediaType, malId, "comment_created", {
        commentId: enrichedCreated.id,
        parentId: enrichedCreated.parentId || null,
      });

      return res.status(201).json({
        success: true,
        data: enrichedCreated,
      });
    } catch (dbError) {
      // Jika database offline / ECONNREFUSED di lingkungan lokal, gunakan in-memory fallback
      const isConnectionError =
        dbError.code === "ECONNREFUSED" ||
        dbError.code === "ENOTFOUND" ||
        (dbError.errors && dbError.errors.some((e) => e.code === "ECONNREFUSED")) ||
        String(dbError.message).includes("ECONNREFUSED");

      if (isConnectionError && isLocalDevFallbackAllowed()) {
        let resolvedParentId = null;
        if (parentId) {
          const parentRow = inMemoryComments.find(
            (c) => c.id === parentId && c.mediaType === mediaType && c.malId === malId
          );
          if (!parentRow) {
            return res.status(404).json({
              success: false,
              error: {
                code: "NOT_FOUND",
                message: "Komentar yang ingin dibalas tidak ditemukan.",
                details: [],
              },
            });
          }
          resolvedParentId = parentRow.parentId || parentRow.id;
        }

        const fallbackComment = {
          id: crypto.randomUUID(),
          userId: userId,
          username: username,
          mediaType: mediaType,
          malId: malId,
          parentId: resolvedParentId,
          content: sanitizedContent,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        inMemoryComments.push(fallbackComment);

        broadcastCommentEvent(mediaType, malId, "comment_created", {
          commentId: fallbackComment.id,
          parentId: fallbackComment.parentId || null,
        });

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
        RETURNING id, media_type AS "mediaType", mal_id AS "malId";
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

      const deletedRow = result.rows && result.rows[0];
      if (deletedRow && deletedRow.mediaType && deletedRow.malId) {
        broadcastCommentEvent(deletedRow.mediaType, deletedRow.malId, "comment_deleted", {
          commentId: deletedRow.id,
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
        const [deletedInMemory] = inMemoryComments.splice(idx, 1);
        if (deletedInMemory) {
          broadcastCommentEvent(
            deletedInMemory.mediaType,
            deletedInMemory.malId,
            "comment_deleted",
            { commentId: deletedInMemory.id }
          );
        }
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

/**
 * GET /api/comments/me
 * Mengambil seluruh riwayat komentar milik pengguna yang sedang login (Halaman Profil)
 */
async function getMyComments(req, res) {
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

    const validation = validateGetMyComments(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter paginasi tidak valid",
          details: validation.errors,
        },
      });
    }

    const { page, limit } = validation.data;
    const offset = (page - 1) * limit;

    try {
      const countQuery = `
        SELECT COUNT(*) AS total
        FROM interaction_service.comments
        WHERE user_id = $1;
      `;
      const countRes = await pool.query(countQuery, [userId]);
      const total = parseInt(countRes.rows[0].total, 10) || 0;
      const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

      let rows;
      try {
        const selectQuery = `
          SELECT
            id,
            user_id AS "userId",
            username,
            media_type AS "mediaType",
            mal_id AS "malId",
            parent_id AS "parentId",
            content,
            created_at AS "createdAt",
            updated_at AS "updatedAt"
          FROM interaction_service.comments
          WHERE user_id = $1
          ORDER BY created_at DESC
          LIMIT $2 OFFSET $3;
        `;
        const selectRes = await pool.query(selectQuery, [userId, limit, offset]);
        rows = selectRes.rows;
      } catch (colErr) {
        if (colErr && colErr.code === "42703") {
          const legacyRes = await pool.query(
            `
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
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2 OFFSET $3;
            `,
            [userId, limit, offset]
          );
          rows = legacyRes.rows.map((r) => ({ ...r, parentId: null }));
        } else {
          throw colErr;
        }
      }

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
        const filtered = inMemoryComments
          .filter((c) => c.userId === userId)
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
    console.error("[Get My Comments Error]", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan pada server saat mengambil riwayat komentar Anda",
        details: [],
      },
    });
  }
}

/**
 * GET /api/comments/:mediaType/:malId/stream
 * Server-Sent Events (SSE) agar komentar & balasan baru dari akun lain tampil realtime
 */
function streamComments(req, res) {
  const validation = validateGetComments(req.params, req.query);
  if (!validation.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Parameter stream komentar tidak valid",
        details: validation.errors,
      },
    });
  }

  const { mediaType, malId } = validation.data;
  const channel = getThreadChannel(mediaType, malId);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  res.write(`event: connected\ndata: ${JSON.stringify({ channel })}\n\n`);

  const onCommentUpdate = (payload) => {
    try {
      res.write(`event: comment_update\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch {
      // Koneksi sudah tertutup
    }
  };

  commentEvents.on(channel, onCommentUpdate);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);
  if (typeof heartbeat.unref === "function") {
    heartbeat.unref();
  }

  req.on("close", () => {
    clearInterval(heartbeat);
    commentEvents.off(channel, onCommentUpdate);
  });
}

module.exports = {
  getComments,
  getMyComments,
  createComment,
  deleteComment,
  streamComments,
};
