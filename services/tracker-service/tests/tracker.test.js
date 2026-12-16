const assert = require("assert");
const pool = require("../src/config/db");
const {
  createTracker,
  getTrackers,
  updateTrackerStatus,
  incrementTrackerProgress,
  deleteTracker,
  getTrackerActivities,
  clearTrackerActivities,
  toDbStatus,
  toApiStatus,
} = require("../src/controllers/trackerController");
const { verifyInternalAccess } = require("../src/middlewares/internalAuthMiddleware");
const { validateCreateTracker, validateUpdateStatus } = require("../src/validators/trackerValidator");

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

async function runTests() {
  console.log("\n[TEST] Memulai pengujian unit Tracker Service (Canonical Lowercase)...");

  const originalQuery = pool.query.bind(pool);
  const originalFetch = global.fetch;
  const originalInternalKey = process.env.INTERNAL_KEY;

  try {
    // 1. Unit Test toDbStatus (Opsi 1 Canonical Lowercase)
    assert.strictEqual(toDbStatus("plan", "anime"), "plan");
    assert.strictEqual(toDbStatus("plan_to_watch", "anime"), "plan");
    assert.strictEqual(toDbStatus("watching", "anime"), "watching");
    assert.strictEqual(toDbStatus("watching", "manga"), "reading");
    assert.strictEqual(toDbStatus("reading", "manga"), "reading");
    assert.strictEqual(toDbStatus("completed", "anime"), "completed");
    assert.strictEqual(toDbStatus("on_hold", "anime"), "on_hold");
    assert.strictEqual(toDbStatus("PAUSED", "anime"), "on_hold");
    assert.strictEqual(toDbStatus("dropped", "manga"), "dropped");
    console.log("  [PASS] 1. toDbStatus() menormalisasi seluruh status ke canonical lowercase");

    // 2. Unit Test toApiStatus (Lowercase & Fallback Legacy Uppercase)
    assert.strictEqual(toApiStatus("plan", "anime"), "plan");
    assert.strictEqual(toApiStatus("PLAN_TO_WATCH", "anime"), "plan");
    assert.strictEqual(toApiStatus("watching", "anime"), "watching");
    assert.strictEqual(toApiStatus("WATCHING", "manga"), "reading");
    assert.strictEqual(toApiStatus("reading", "manga"), "reading");
    assert.strictEqual(toApiStatus("PAUSED", "anime"), "on_hold");
    assert.strictEqual(toApiStatus("COMPLETED", "anime"), "completed");
    console.log("  [PASS] 2. toApiStatus() mendukung format canonical lowercase & legacy uppercase");

    // 3. Unit Test Validator Zod
    const validCreate = validateCreateTracker({ mediaType: "manga", malId: 13, status: "reading", progress: 10 });
    assert.strictEqual(validCreate.success, true);
    const invalidCreate = validateCreateTracker({ mediaType: "manga", malId: 13, status: "PAUSED" });
    assert.strictEqual(invalidCreate.success, false);
    const invalidUpdate = validateUpdateStatus({ status: "watching", progress: -1 });
    assert.strictEqual(invalidUpdate.success, false);
    console.log("  [PASS] 3. trackerValidator memvalidasi status canonical & progres >= 0");

    // 4. Unit Test Middleware x-internal-key
    process.env.INTERNAL_KEY = "test-secret-key";
    let nextCalled = false;
    const resForbidden = createMockRes();
    verifyInternalAccess({ headers: { "x-internal-key": "wrong" } }, resForbidden, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(resForbidden.statusCode, 403);
    assert.strictEqual(resForbidden.body.error.code, "FORBIDDEN");

    const resAllowed = createMockRes();
    verifyInternalAccess({ headers: { "x-internal-key": "test-secret-key" } }, resAllowed, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true);
    console.log("  [PASS] 4. verifyInternalAccess() menolak kunci salah (403) & menerima kunci valid");

    // 5. Controller POST /api/tracker (Manga 'watching' -> DB 'reading')
    let capturedParams = null;
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: { title: "One Piece", image: "https://example.com/op.jpg", totalChapters: 1100 } }),
    });
    pool.query = async (sql, params) => {
      if (sql.includes("tracker_service.tracker_activities")) {
        return { rows: [] };
      }
      capturedParams = params;
      return {
        rows: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            user_id: params[0],
            media_type: params[1],
            mal_id: params[2],
            title: params[3],
            image_url: params[4],
            total: params[5],
            status: params[6],
            progress: params[7],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      };
    };

    const resCreate = createMockRes();
    await createTracker(
      {
        headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" },
        body: { mediaType: "manga", malId: 13, status: "watching", progress: 5 },
      },
      resCreate
    );
    assert.strictEqual(resCreate.statusCode, 201);
    assert.strictEqual(capturedParams[6], "reading", "Status manga yang dikirim ke DB harus lowercase 'reading'");
    assert.strictEqual(resCreate.body.data.status, "reading");
    console.log("  [PASS] 5. createTracker() mengirim status lowercase 'reading' untuk manga ke PostgreSQL");

    // 6. Controller GET /api/tracker?status=on_hold (Parameterized filter query)
    let capturedSql = "";
    let capturedFilterParams = null;
    pool.query = async (sql, params) => {
      capturedSql = sql;
      capturedFilterParams = params;
      return {
        rows: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            user_id: params[0],
            media_type: "anime",
            mal_id: 20,
            title: "Naruto",
            image_url: null,
            total: 220,
            status: "on_hold",
            progress: 12,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      };
    };

    const resGet = createMockRes();
    await getTrackers(
      { headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" }, query: { status: "on_hold" } },
      resGet
    );
    assert.strictEqual(resGet.statusCode, 200);
    assert.ok(capturedSql.includes("status IN ($2, $3, $4)"));
    assert.deepStrictEqual(capturedFilterParams.slice(1), ["on_hold", "paused", "PAUSED"]);
    assert.strictEqual(resGet.body.data[0].status, "on_hold");
    console.log("  [PASS] 6. getTrackers() memfilter status on_hold dengan query berparameter aman");

    // 7. Controller POST /api/tracker/:id/increment (plan -> reading untuk manga & reaching total -> completed)
    let updateParamsList = [];
    pool.query = async (sql, params) => {
      if (sql.includes("tracker_service.tracker_activities")) {
        return { rows: [] };
      }
      if (sql.includes("SELECT id, user_id")) {
        return {
          rows: [
            {
              id: params[0],
              user_id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
              media_type: "manga",
              total: 10,
              status: "plan",
              progress: 0,
            },
          ],
        };
      }
      updateParamsList.push(params);
      return {
        rows: [
          {
            id: params[2],
            user_id: params[3],
            media_type: "manga",
            mal_id: 1,
            title: "Monster",
            image_url: null,
            total: 10,
            status: params[1],
            progress: params[0],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      };
    };

    const resInc1 = createMockRes();
    await incrementTrackerProgress(
      {
        headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" },
        params: { id: "11111111-1111-4111-8111-111111111111" },
      },
      resInc1
    );
    assert.strictEqual(resInc1.statusCode, 200);
    assert.strictEqual(updateParamsList[0][1], "reading", "Auto-transition dari 'plan' pada manga harus menjadi 'reading'");

    pool.query = async (sql, params) => {
      if (sql.includes("tracker_service.tracker_activities")) {
        return { rows: [] };
      }
      if (sql.includes("SELECT id, user_id")) {
        return {
          rows: [
            {
              id: params[0],
              user_id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
              media_type: "anime",
              total: 12,
              status: "watching",
              progress: 11,
            },
          ],
        };
      }
      updateParamsList.push(params);
      return {
        rows: [
          {
            id: params[2],
            user_id: params[3],
            media_type: "anime",
            mal_id: 2,
            title: "Anime Test",
            image_url: null,
            total: 12,
            status: params[1],
            progress: params[0],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ],
      };
    };

    const resInc2 = createMockRes();
    await incrementTrackerProgress(
      {
        headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" },
        params: { id: "11111111-1111-4111-8111-111111111111" },
      },
      resInc2
    );
    assert.strictEqual(resInc2.statusCode, 200);
    assert.strictEqual(updateParamsList[1][1], "completed", "Auto-transition saat mencapai total harus lowercase 'completed'");
    console.log("  [PASS] 7. incrementTrackerProgress() menggunakan status lowercase ('reading' & 'completed')");

    // 8. Controller DELETE /api/tracker/:id (204 No Content & 404 Not Found)
    pool.query = async () => ({ rowCount: 0 });
    const resDel404 = createMockRes();
    await deleteTracker(
      {
        headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" },
        params: { id: "11111111-1111-4111-8111-111111111111" },
      },
      resDel404
    );
    assert.strictEqual(resDel404.statusCode, 404);
    console.log("  [PASS] 8. deleteTracker() menolak penghapusan milik user lain / tidak ditemukan (404)");

    // 9. Controller GET /api/tracker/activities mengembalikan riwayat aktivitas tracking terpaginasi
    pool.query = async (sql) => {
      if (sql.includes("SELECT COUNT(*)")) {
        return { rows: [{ total: "1" }] };
      }
      return {
        rows: [
          {
            id: "22222222-2222-4222-8222-222222222222",
            user_id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
            tracker_id: "11111111-1111-4111-8111-111111111111",
            media_type: "anime",
            mal_id: 20,
            title: "Naruto",
            image_url: null,
            action_type: "progress_incremented",
            status: "watching",
            previous_status: "watching",
            progress: 5,
            previous_progress: 4,
            total: 220,
            created_at: new Date().toISOString(),
          },
        ],
      };
    };
    const resAct = createMockRes();
    await getTrackerActivities(
      { headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" }, query: { page: "1", limit: "20" } },
      resAct
    );
    assert.strictEqual(resAct.statusCode, 200);
    assert.strictEqual(resAct.body.success, true);
    assert.strictEqual(resAct.body.data.activities.length, 1);
    assert.strictEqual(resAct.body.data.activities[0].actionType, "progress_incremented");
    console.log("  [PASS] 9. getTrackerActivities() mengembalikan log aktivitas tracking lengkap");

    // 10. Controller DELETE /api/tracker/activities menghapus log aktivitas pengguna
    pool.query = async () => ({ rowCount: 3, rows: [{ id: "1" }, { id: "2" }, { id: "3" }] });
    const resClearAct = createMockRes();
    await clearTrackerActivities(
      { headers: { "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" } },
      resClearAct
    );
    assert.strictEqual(resClearAct.statusCode, 200);
    assert.strictEqual(resClearAct.body.data.deletedCount, 3);
    console.log("  [PASS] 10. clearTrackerActivities() menghapus log aktivitas tracking milik user");

    console.log("\n[SUCCESS] Semua 10 pengujian unit Tracker Service berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian Tracker Service gagal:", err);
    process.exitCode = 1;
  } finally {
    pool.query = originalQuery;
    global.fetch = originalFetch;
    if (originalInternalKey === undefined) {
      delete process.env.INTERNAL_KEY;
    } else {
      process.env.INTERNAL_KEY = originalInternalKey;
    }
    await pool.end().catch(() => {});
  }
}

runTests();
