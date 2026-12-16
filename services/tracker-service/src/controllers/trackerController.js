const pool = require("../config/db");
const {
  validateCreateTracker,
  validateGetTrackerQuery,
  validateUpdateStatus,
  validateTrackerId,
} = require("../validators/trackerValidator");
const { fetchCatalogMetadata } = require("../services/catalogClient");

/**
 * Normalisasi status ke nilai canonical lowercase Database PostgreSQL (Evaluasi Sprint 2 Opsi 1 & Migrasi 005)
 * Database constraint: 'plan', 'watching', 'reading', 'completed', 'on_hold', 'dropped' (+ toleransi 'plan_to_watch')
 */
function toDbStatus(apiStatus, mediaType = "anime") {
  if (!apiStatus) return "plan";
  const normalized = String(apiStatus).toLowerCase().trim();
  switch (normalized) {
    case "plan":
    case "planned":
    case "plan_to_watch":
      return "plan";
    case "watching":
    case "in_progress":
      return mediaType === "manga" ? "reading" : "watching";
    case "reading":
      return "reading";
    case "completed":
      return "completed";
    case "on_hold":
    case "paused":
      return "on_hold";
    case "dropped":
      return "dropped";
    default:
      return normalized;
  }
}

/**
 * Mapping status dari Database PostgreSQL ke format API Contract
 * Mendukung nilai canonical lowercase baru serta fallback aman nilai legacy uppercase
 */
function toApiStatus(dbStatus, mediaType = "anime") {
  if (!dbStatus) return "plan";
  const normalized = String(dbStatus).toLowerCase().trim();
  switch (normalized) {
    case "plan_to_watch":
    case "plan":
    case "planned":
      return "plan";
    case "watching":
      return mediaType === "manga" ? "reading" : "watching";
    case "reading":
      return "reading";
    case "completed":
      return "completed";
    case "paused":
    case "on_hold":
      return "on_hold";
    case "dropped":
      return "dropped";
    default:
      return normalized;
  }
}

/**
 * Format baris data dari database ke format respons JSON API
 */
function formatTrackerItem(row) {
  return {
    id: row.id,
    userId: row.user_id,
    mediaType: row.media_type,
    malId: row.mal_id,
    title: row.title,
    imageUrl: row.image_url,
    total: row.total,
    status: toApiStatus(row.status, row.media_type),
    progress: row.progress,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Format baris log aktivitas tracker dari PostgreSQL ke format respons API
 */
function formatTrackerActivity(row) {
  return {
    id: row.id,
    userId: row.user_id,
    trackerId: row.tracker_id || null,
    mediaType: row.media_type,
    malId: row.mal_id,
    title: row.title,
    imageUrl: row.image_url || null,
    actionType: row.action_type,
    status: toApiStatus(row.status, row.media_type),
    previousStatus: row.previous_status
      ? toApiStatus(row.previous_status, row.media_type)
      : null,
    progress: Number(row.progress) || 0,
    previousProgress:
      row.previous_progress !== null && row.previous_progress !== undefined
        ? Number(row.previous_progress)
        : null,
    total: Number(row.total) || 0,
    createdAt: row.created_at,
  };
}

/**
 * Catat log historis aktivitas tracking ke tracker_service.tracker_activities (best-effort)
 */
async function recordTrackerActivity({
  userId,
  trackerId = null,
  mediaType,
  malId,
  title,
  imageUrl = null,
  actionType,
  status,
  previousStatus = null,
  progress = 0,
  previousProgress = null,
  total = 0,
}) {
  try {
    const insertActivityQuery = `
      INSERT INTO tracker_service.tracker_activities
        (user_id, tracker_id, media_type, mal_id, title, image_url, action_type, status, previous_status, progress, previous_progress, total, created_at)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW());
    `;
    await pool.query(insertActivityQuery, [
      userId,
      trackerId,
      mediaType,
      malId,
      title || "Untitled",
      imageUrl,
      actionType,
      status,
      previousStatus,
      Number(progress) || 0,
      previousProgress !== null && previousProgress !== undefined ? Number(previousProgress) : null,
      Number(total) || 0,
    ]);
  } catch (err) {
    // Jangan gagalkan mutasi utama jika tabel tracker_activities belum dimigrasi di env lokal
    if (err && err.code !== "42P01") {
      console.warn("[Tracker Service] Gagal mencatat log aktivitas tracker:", err.message);
    }
  }
}

/**
 * POST /api/tracker
 * Menambahkan anime/manga ke daftar pelacakan pengguna
 */
async function createTracker(req, res) {
  try {
    // 1. Ekstrak identitas pengguna dari header Gateway (Tiket MJ-064 & MJ-097)
    // Keamanan: user_id HANYA diambil dari header x-user-id yang telah disanitasi dan disuntikkan oleh Gateway
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    // 2. Validasi input request body (parameter userId dari body selalu diabaikan)
    const parseResult = validateCreateTracker(req.body);
    if (!parseResult.success) {
      const issues = parseResult.error.issues || parseResult.error.errors || [];
      const details = issues.map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Data tracker tidak valid",
          details: details,
        },
      });
    }

    const { mediaType, malId, status, progress } = parseResult.data;

    // 3. Verifikasi ketersediaan item & ambil metadata dari Catalog Service internal
    let catalogItem;
    try {
      catalogItem = await fetchCatalogMetadata(mediaType, malId);
    } catch (catalogErr) {
      if (catalogErr.code === "NOT_FOUND") {
        return res.status(404).json({
          success: false,
          error: {
            code: "NOT_FOUND",
            message: `Item ${mediaType} dengan ID ${malId} tidak ditemukan di katalog.`,
            details: [],
          },
        });
      }
      if (catalogErr.code === "GATEWAY_TIMEOUT") {
        return res.status(504).json({
          success: false,
          error: {
            code: "GATEWAY_TIMEOUT",
            message: "Catalog Service mengalami timeout saat memvalidasi metadata.",
            details: [],
          },
        });
      }
      return res.status(502).json({
        success: false,
        error: {
          code: "BAD_GATEWAY",
          message: "Gagal menghubungi Catalog Service untuk memverifikasi item.",
          details: [],
        },
      });
    }

    // 4. Validasi konsistensi progres terhadap total episode/chapter
    let adjustedProgress = progress;
    const totalCount = catalogItem.total || 0;
    if (totalCount > 0 && adjustedProgress > totalCount) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: `Progres (${adjustedProgress}) tidak boleh melebihi total yang diketahui (${totalCount}).`,
          details: [`Progres (${adjustedProgress}) tidak boleh melebihi total episode/chapter (${totalCount})`],
        },
      });
    }

    // Jika status completed tapi progress masih 0, otomatis samakan dengan total
    if (status === "completed" && totalCount > 0 && adjustedProgress === 0) {
      adjustedProgress = totalCount;
    }

    // Normalisasi status ke format canonical lowercase database PostgreSQL
    const dbStatus = toDbStatus(status, mediaType);

    // 5. Simpan ke database PostgreSQL schema tracker_service
    const insertQuery = `
      INSERT INTO tracker_service.trackers 
        (user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at)
      VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
      RETURNING id, user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at;
    `;

    const values = [
      userId,
      mediaType,
      malId,
      catalogItem.title,
      catalogItem.image,
      totalCount,
      dbStatus,
      adjustedProgress,
    ];

    const result = await pool.query(insertQuery, values);
    const createdRow = result.rows[0];
    const createdItem = formatTrackerItem(createdRow);

    await recordTrackerActivity({
      userId,
      trackerId: createdRow.id,
      mediaType: createdRow.media_type,
      malId: createdRow.mal_id,
      title: createdRow.title,
      imageUrl: createdRow.image_url,
      actionType: dbStatus === "completed" ? "completed" : "added",
      status: dbStatus,
      progress: createdRow.progress,
      total: createdRow.total,
    });

    return res.status(201).json({
      success: true,
      data: createdItem,
    });
  } catch (error) {
    // Penanganan error duplikasi (Unique Constraint Violation: unique_user_media_mal)
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "Item ini sudah ada di daftar pelacakan kamu.",
          details: ["Item dengan mediaType dan malId tersebut sudah tersimpan di daftar pelacakan Anda."],
        },
      });
    }

    console.error("[Tracker Service] Error createTracker:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat menambahkan item tracker.",
        details: [],
      },
    });
  }
}

/**
 * GET /api/tracker?status=watching
 * Mengambil daftar item tracker milik pengguna yang sedang login
 */
async function getTrackers(req, res) {
  try {
    // 1. Ekstrak identitas pengguna dari header Gateway
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    // 2. Validasi query parameter filter status
    const parseResult = validateGetTrackerQuery(req.query);
    if (!parseResult.success) {
      const issues = parseResult.error.issues || parseResult.error.errors || [];
      const details = issues.map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter filter tidak valid",
          details: details,
        },
      });
    }

    const { status } = parseResult.data;

    // 3. Query data: WAJIB WHERE user_id = $1 agar isolasi data pengguna terjaga 100%
    const queryValues = [userId];
    let queryText = `
      SELECT id, user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at
      FROM tracker_service.trackers
      WHERE user_id = $1
    `;

    if (status) {
      const normalizedFilter = status.toLowerCase();
      if (normalizedFilter === "reading") {
        queryValues.push("reading", "WATCHING");
        queryText += ` AND (status = $2 OR (status = $3 AND media_type = 'manga'))`;
      } else if (normalizedFilter === "watching") {
        queryValues.push("watching", "WATCHING");
        queryText += ` AND status IN ($2, $3) AND media_type = 'anime'`;
      } else if (normalizedFilter === "plan") {
        queryValues.push("plan", "plan_to_watch", "PLAN_TO_WATCH");
        queryText += ` AND status IN ($2, $3, $4)`;
      } else if (normalizedFilter === "on_hold") {
        queryValues.push("on_hold", "paused", "PAUSED");
        queryText += ` AND status IN ($2, $3, $4)`;
      } else {
        queryValues.push(normalizedFilter, normalizedFilter.toUpperCase());
        queryText += ` AND status IN ($2, $3)`;
      }
    }

    queryText += ` ORDER BY updated_at DESC`;

    const result = await pool.query(queryText, queryValues);
    const formattedData = result.rows.map(formatTrackerItem);

    return res.status(200).json({
      success: true,
      data: formattedData,
    });
  } catch (error) {
    console.error("[Tracker Service] Error getTrackers:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat mengambil daftar tracker.",
        details: [],
      },
    });
  }
}

/**
 * PATCH /api/tracker/:id dan PATCH /api/tracker/:id/status
 * Mengubah status item pelacakan milik pengguna
 */
async function updateTrackerStatus(req, res) {
  try {
    // 1. Verifikasi autentikasi dari header Gateway
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    // 2. Validasi parameter ID tracker (UUID)
    const idResult = validateTrackerId(req.params.id);
    if (!idResult.success) {
      const details = (idResult.error.issues || []).map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter ID tracker tidak valid",
          details: details,
        },
      });
    }
    const trackerId = idResult.data;

    // 3. Validasi body status
    const bodyResult = validateUpdateStatus(req.body);
    if (!bodyResult.success) {
      const details = (bodyResult.error.issues || []).map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Data status tidak valid",
          details: details,
        },
      });
    }
    const newStatus = bodyResult.data.status;
    const reqProgress = bodyResult.data.progress;

    // 4. Verifikasi keberadaan dan kepemilikan data (Owner Verification)
    const checkQuery = `
      SELECT id, user_id, media_type, total, status, progress 
      FROM tracker_service.trackers 
      WHERE id = $1
    `;
    const checkResult = await pool.query(checkQuery, [trackerId]);
    if (checkResult.rows.length === 0 || checkResult.rows[0].user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Item tracker tidak ditemukan atau bukan milik Anda.",
          details: [],
        },
      });
    }

    const currentTracker = checkResult.rows[0];
    let newProgress = typeof reqProgress === "number" ? reqProgress : currentTracker.progress;

    // Jika status diubah menjadi 'completed' dan total diketahui (> 0) serta progress masih 0 dan tidak diberikan progres eksplisit,
    // otomatis samakan progres ke total
    if (newStatus === "completed" && currentTracker.total > 0 && currentTracker.progress === 0 && typeof reqProgress !== "number") {
      newProgress = currentTracker.total;
    }

    const dbStatus = toDbStatus(newStatus, currentTracker.media_type);

    // 5. Update status di database (wajib WHERE id = $3 AND user_id = $4)
    const updateQuery = `
      UPDATE tracker_service.trackers
      SET status = $1, progress = $2, updated_at = NOW()
      WHERE id = $3 AND user_id = $4
      RETURNING id, user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at;
    `;
    const updateResult = await pool.query(updateQuery, [dbStatus, newProgress, trackerId, userId]);
    const updatedRow = updateResult.rows[0];

    const prevDbStatus = toDbStatus(currentTracker.status, currentTracker.media_type);
    const prevProgress = Number(currentTracker.progress) || 0;
    const statusChanged = prevDbStatus !== dbStatus;
    const progressChanged = prevProgress !== Number(updatedRow.progress);

    if (statusChanged || progressChanged) {
      let actionType = "progress_updated";
      if (dbStatus === "completed" && prevDbStatus !== "completed") {
        actionType = "completed";
      } else if (statusChanged) {
        actionType = "status_changed";
      }

      await recordTrackerActivity({
        userId,
        trackerId: updatedRow.id,
        mediaType: updatedRow.media_type,
        malId: updatedRow.mal_id,
        title: updatedRow.title,
        imageUrl: updatedRow.image_url,
        actionType,
        status: dbStatus,
        previousStatus: prevDbStatus,
        progress: updatedRow.progress,
        previousProgress: prevProgress,
        total: updatedRow.total,
      });
    }

    return res.status(200).json({
      success: true,
      data: formatTrackerItem(updatedRow),
    });
  } catch (error) {
    console.error("[Tracker Service] Error updateTrackerStatus:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat memperbarui status tracker.",
        details: [],
      },
    });
  }
}

/**
 * POST /api/tracker/:id/increment
 * Menambah progres tontonan/bacaan sebesar +1
 */
async function incrementTrackerProgress(req, res) {
  try {
    // 1. Verifikasi autentikasi dari header Gateway
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    // 2. Validasi parameter ID tracker (UUID)
    const idResult = validateTrackerId(req.params.id);
    if (!idResult.success) {
      const details = (idResult.error.issues || []).map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter ID tracker tidak valid",
          details: details,
        },
      });
    }
    const trackerId = idResult.data;

    // 3. Verifikasi keberadaan dan kepemilikan data (Owner Verification)
    const checkQuery = `
      SELECT id, user_id, media_type, total, status, progress 
      FROM tracker_service.trackers 
      WHERE id = $1
    `;
    const checkResult = await pool.query(checkQuery, [trackerId]);
    if (checkResult.rows.length === 0 || checkResult.rows[0].user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Item tracker tidak ditemukan atau bukan milik Anda.",
          details: [],
        },
      });
    }

    const currentTracker = checkResult.rows[0];
    const total = currentTracker.total || 0;

    // 4. Validasi batas progres jika total diketahui (> 0)
    if (total > 0 && currentTracker.progress >= total) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: `Progres sudah mencapai batas maksimal total ${currentTracker.media_type === "manga" ? "chapter" : "episode"} (${total}).`,
          details: [`Progres tidak dapat ditambah karena sudah mencapai batas maksimal (${total})`],
        },
      });
    }

    const nextProgress = currentTracker.progress + 1;
    let nextDbStatus = toDbStatus(currentTracker.status, currentTracker.media_type);
    const currentStatusLower = String(currentTracker.status || "").toLowerCase();

    // Jika progres mencapai total episode/chapter, otomatis ubah status ke 'completed'
    if (total > 0 && nextProgress >= total) {
      nextDbStatus = "completed";
    } else if (
      currentStatusLower === "plan" ||
      currentStatusLower === "plan_to_watch" ||
      currentStatusLower === "planned"
    ) {
      // Jika sebelumnya plan dan progres mulai diisi, ubah ke watching (anime) atau reading (manga)
      nextDbStatus = currentTracker.media_type === "manga" ? "reading" : "watching";
    }

    // 5. Update progres ke database (wajib WHERE id = $3 AND user_id = $4)
    const updateQuery = `
      UPDATE tracker_service.trackers
      SET progress = $1, status = $2, updated_at = NOW()
      WHERE id = $3 AND user_id = $4
      RETURNING id, user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at;
    `;
    const updateResult = await pool.query(updateQuery, [nextProgress, nextDbStatus, trackerId, userId]);
    const updatedRow = updateResult.rows[0];

    const prevDbStatus = toDbStatus(currentTracker.status, currentTracker.media_type);
    const actionType =
      nextDbStatus === "completed" && prevDbStatus !== "completed"
        ? "completed"
        : "progress_incremented";

    await recordTrackerActivity({
      userId,
      trackerId: updatedRow.id,
      mediaType: updatedRow.media_type,
      malId: updatedRow.mal_id,
      title: updatedRow.title,
      imageUrl: updatedRow.image_url,
      actionType,
      status: nextDbStatus,
      previousStatus: prevDbStatus,
      progress: updatedRow.progress,
      previousProgress: Number(currentTracker.progress) || 0,
      total: updatedRow.total,
    });

    return res.status(200).json({
      success: true,
      data: formatTrackerItem(updatedRow),
    });
  } catch (error) {
    console.error("[Tracker Service] Error incrementTrackerProgress:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat menambah progres tracker.",
        details: [],
      },
    });
  }
}

/**
 * DELETE /api/tracker/:id
 * Menghapus item pelacakan milik pengguna
 */
async function deleteTracker(req, res) {
  try {
    // 1. Verifikasi autentikasi dari header Gateway
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    // 2. Validasi parameter ID tracker (UUID)
    const idResult = validateTrackerId(req.params.id);
    if (!idResult.success) {
      const details = (idResult.error.issues || []).map((i) => i.message);
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Parameter ID tracker tidak valid",
          details: details,
        },
      });
    }
    const trackerId = idResult.data;

    // 3. Eksekusi DELETE hanya jika id dan user_id cocok (Owner Enforcement)
    const deleteQuery = `
      DELETE FROM tracker_service.trackers
      WHERE id = $1 AND user_id = $2
      RETURNING id, user_id, media_type, mal_id, title, image_url, total, status, progress;
    `;
    const result = await pool.query(deleteQuery, [trackerId, userId]);

    // Jika tidak ada baris yang terhapus (ID tidak ada atau milik user lain)
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Item tracker tidak ditemukan atau bukan milik Anda.",
          details: [],
        },
      });
    }

    const deletedRow = result.rows && result.rows[0];
    if (deletedRow && deletedRow.media_type && deletedRow.mal_id) {
      await recordTrackerActivity({
        userId,
        trackerId: deletedRow.id,
        mediaType: deletedRow.media_type,
        malId: deletedRow.mal_id,
        title: deletedRow.title,
        imageUrl: deletedRow.image_url,
        actionType: "deleted",
        status: toDbStatus(deletedRow.status, deletedRow.media_type),
        progress: deletedRow.progress,
        total: deletedRow.total,
      });
    }

    // 4. Sesuai API Contract: 204 No Content saat sukses menghapus
    return res.status(204).send();
  } catch (error) {
    console.error("[Tracker Service] Error deleteTracker:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat menghapus item tracker.",
        details: [],
      },
    });
  }
}

/**
 * GET /api/tracker/activities?page=1&limit=30&order=desc
 * Mengambil riwayat aktivitas pelacakan lengkap milik pengguna yang sedang login
 */
async function getTrackerActivities(req, res) {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    const rawPage = Number(req.query && req.query.page) || 1;
    const rawLimit = Number(req.query && req.query.limit) || 30;
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 30;
    const orderDirection =
      String((req.query && req.query.order) || "desc").toLowerCase() === "asc"
        ? "ASC"
        : "DESC";
    const offset = (page - 1) * limit;

    try {
      const countRes = await pool.query(
        `SELECT COUNT(*) AS total FROM tracker_service.tracker_activities WHERE user_id = $1;`,
        [userId]
      );
      const total = parseInt(countRes.rows[0]?.total, 10) || 0;

      if (total > 0) {
        const selectRes = await pool.query(
          `
          SELECT
            id, user_id, tracker_id, media_type, mal_id, title, image_url,
            action_type, status, previous_status, progress, previous_progress, total, created_at
          FROM tracker_service.tracker_activities
          WHERE user_id = $1
          ORDER BY created_at ${orderDirection}
          LIMIT $2 OFFSET $3;
          `,
          [userId, limit, offset]
        );

        return res.status(200).json({
          success: true,
          data: {
            activities: selectRes.rows.map(formatTrackerActivity),
            pagination: {
              page,
              limit,
              total,
              totalPages: Math.ceil(total / limit),
            },
            source: "activity_log",
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          activities: [],
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
          source: "activity_log",
        },
      });
    } catch (dbErr) {
      // Fallback aman apabila tabel tracker_activities belum dimigrasi (kode 42P01)
      if (dbErr && dbErr.code === "42P01") {
        const legacyRes = await pool.query(
          `
          SELECT id, user_id, media_type, mal_id, title, image_url, total, status, progress, created_at, updated_at
          FROM tracker_service.trackers
          WHERE user_id = $1
          ORDER BY updated_at ${orderDirection}
          LIMIT $2 OFFSET $3;
          `,
          [userId, limit, offset]
        );
        const synthesized = legacyRes.rows.map((row) =>
          formatTrackerActivity({
            id: `legacy_${row.id}`,
            user_id: row.user_id,
            tracker_id: row.id,
            media_type: row.media_type,
            mal_id: row.mal_id,
            title: row.title,
            image_url: row.image_url,
            action_type:
              toApiStatus(row.status, row.media_type) === "completed"
                ? "completed"
                : Number(row.progress) > 0
                  ? "progress_updated"
                  : "added",
            status: row.status,
            previous_status: null,
            progress: row.progress,
            previous_progress: null,
            total: row.total,
            created_at: row.updated_at || row.created_at,
          })
        );
        return res.status(200).json({
          success: true,
          data: {
            activities: synthesized,
            pagination: {
              page,
              limit,
              total: synthesized.length,
              totalPages: synthesized.length > 0 ? 1 : 0,
            },
            source: "tracker_snapshot",
          },
        });
      }
      throw dbErr;
    }
  } catch (error) {
    console.error("[Tracker Service] Error getTrackerActivities:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat mengambil riwayat aktivitas tracker.",
        details: [],
      },
    });
  }
}

/**
 * DELETE /api/tracker/activities
 * Menghapus log aktivitas tracking milik pengguna tanpa menghapus daftar koleksi tracker
 */
async function clearTrackerActivities(req, res) {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
          details: [],
        },
      });
    }

    try {
      const delRes = await pool.query(
        `DELETE FROM tracker_service.tracker_activities WHERE user_id = $1 RETURNING id;`,
        [userId]
      );
      return res.status(200).json({
        success: true,
        data: {
          deletedCount: delRes.rowCount || 0,
        },
      });
    } catch (dbErr) {
      if (dbErr && dbErr.code === "42P01") {
        return res.status(200).json({
          success: true,
          data: {
            deletedCount: 0,
          },
        });
      }
      throw dbErr;
    }
  } catch (error) {
    console.error("[Tracker Service] Error clearTrackerActivities:", error);
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal saat menghapus riwayat aktivitas tracker.",
        details: [],
      },
    });
  }
}

module.exports = {
  createTracker,
  getTrackers,
  updateTrackerStatus,
  incrementTrackerProgress,
  deleteTracker,
  getTrackerActivities,
  clearTrackerActivities,
  toDbStatus,
  toApiStatus,
};
