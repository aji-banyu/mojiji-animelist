const http = require("http");
const assert = require("assert");
const app = require("../src/index");
const pool = require("../src/config/db");
const { processDueReminders, buildReminderPayload } = require("../src/workers/reminderWorker");

function doRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on("error", (err) => reject(err));
    if (postData) {
      req.write(typeof postData === "string" ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTests() {
  const TEST_PORT = 4198;
  const originalVapidPublicKey = process.env.VAPID_PUBLIC_KEY;
  const originalInternalKey = process.env.INTERNAL_KEY;
  const originalQuery = pool.query.bind(pool);

  const TEST_INTERNAL_KEY = originalInternalKey || "test-internal-key-notification";
  process.env.INTERNAL_KEY = TEST_INTERNAL_KEY;

  const USER_A = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
  const USER_B = "b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22";

  // Mock database PostgreSQL in-memory agar test terisolasi & memverifikasi SQL ke notification_service
  const mockSubscriptions = new Map();
  const mockReminders = [];
  let seq = 0;

  pool.query = async (sql, params = []) => {
    if (sql.includes("INSERT INTO notification_service.push_subscriptions")) {
      assert.ok(
        sql.includes("ON CONFLICT (endpoint)"),
        "Query subscription harus mendukung UPSERT ON CONFLICT (endpoint)"
      );
      const [userId, endpoint, p256dh, auth] = params;
      const existing = mockSubscriptions.get(endpoint);
      if (existing) {
        existing.userId = userId;
        existing.p256dh = p256dh;
        existing.auth = auth;
        return {
          rows: [
            {
              id: existing.id,
              userId: existing.userId,
              endpoint: existing.endpoint,
              createdAt: existing.createdAt,
            },
          ],
        };
      }

      seq += 1;
      const created = {
        id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
        userId,
        endpoint,
        p256dh,
        auth,
        createdAt: new Date().toISOString(),
      };
      mockSubscriptions.set(endpoint, created);
      return {
        rows: [
          {
            id: created.id,
            userId: created.userId,
            endpoint: created.endpoint,
            createdAt: created.createdAt,
          },
        ],
      };
    }

    if (sql.includes("DELETE FROM notification_service.reminders")) {
      const [reminderId, userId] = params;
      const idx = mockReminders.findIndex((r) => r.id === reminderId && r.userId === userId);
      if (idx === -1) {
        return { rowCount: 0, rows: [] };
      }
      mockReminders.splice(idx, 1);
      return { rowCount: 1, rows: [{ id: reminderId }] };
    }

    if (sql.includes("INSERT INTO notification_service.reminders")) {
      const [userId, mediaType, malId, title, message, remindAt] = params;
      seq += 1;
      const now = new Date().toISOString();
      const row = {
        id: `11111111-1111-4111-8111-${String(seq).padStart(12, "0")}`,
        userId,
        mediaType,
        malId: Number(malId),
        title,
        message,
        remindAt,
        status: "pending",
        sentAt: null,
        createdAt: now,
        updatedAt: now,
      };
      mockReminders.push(row);
      return { rows: [row] };
    }

    if (sql.includes("SELECT") && sql.includes("FROM notification_service.reminders")) {
      const userId = params[0];
      const statusFilter = params[1];
      let filtered = mockReminders.filter((r) => r.userId === userId);
      if (statusFilter) {
        filtered = filtered.filter((r) => r.status === statusFilter);
      }
      filtered.sort((a, b) => new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime());
      return { rows: filtered };
    }

    throw new Error(`Query SQL tidak dikenali oleh mock test: ${sql}`);
  };

  const server = app.listen(TEST_PORT, async () => {
    console.log(`\n[TEST] Memulai pengujian unit & integrasi Notification Service (: ${TEST_PORT})...`);

    try {
      // 1. Health Check
      const r1 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/health", method: "GET" });
      assert.strictEqual(r1.status, 200);
      assert.strictEqual(r1.body.status, "ok");
      console.log("  [PASS] 1. GET /health -> 200 OK");

      // 2. GET /api/notifications/public-key (503 & 200)
      delete process.env.VAPID_PUBLIC_KEY;
      const r2a = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/public-key",
        method: "GET",
      });
      assert.strictEqual(r2a.status, 503);

      process.env.VAPID_PUBLIC_KEY = "BEl62iUYgUivxIkv69yViEuiBIa-test-key";
      const r2b = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/public-key",
        method: "GET",
      });
      assert.strictEqual(r2b.status, 200);
      assert.strictEqual(r2b.body.data.publicKey, "BEl62iUYgUivxIkv69yViEuiBIa-test-key");
      console.log("  [PASS] 2. GET /api/notifications/public-key -> 503 & 200 OK");

      // 3. POST /api/notifications/subscriptions tanpa x-internal-key valid -> 403 FORBIDDEN
      const r3 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": "kunci-salah",
            "x-user-id": USER_A,
          },
        },
        {
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
          keys: { p256dh: "p256dh-key", auth: "auth-key" },
        }
      );
      assert.strictEqual(r3.status, 403);
      assert.strictEqual(r3.body.error.code, "FORBIDDEN");
      console.log("  [PASS] 3. POST /api/notifications/subscriptions (Invalid x-internal-key) -> 403 FORBIDDEN");

      // 4. POST /api/notifications/subscriptions tanpa x-user-id -> 401 UNAUTHORIZED
      const r4 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
          },
        },
        {
          endpoint: "https://fcm.googleapis.com/fcm/send/abc",
          keys: { p256dh: "p256dh-key", auth: "auth-key" },
        }
      );
      assert.strictEqual(r4.status, 401);
      assert.strictEqual(r4.body.error.code, "UNAUTHORIZED");
      console.log("  [PASS] 4. POST /api/notifications/subscriptions (Tanpa Auth) -> 401 UNAUTHORIZED");

      // 5. POST /api/notifications/subscriptions payload invalid -> 400 VALIDATION_ERROR
      const r5 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": USER_A,
          },
        },
        {
          endpoint: "bukan-url",
          keys: { p256dh: "   ", auth: "" },
        }
      );
      assert.strictEqual(r5.status, 400);
      assert.strictEqual(r5.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 5. POST /api/notifications/subscriptions (Payload invalid) -> 400 VALIDATION_ERROR");

      // 6. POST /api/notifications/subscriptions valid + UPSERT endpoint duplikat -> 201 Created
      const subPayload = {
        endpoint: "https://fcm.googleapis.com/fcm/send/device-1",
        expirationTime: null,
        keys: { p256dh: "BNcRdreTest", auth: "tBHItTest" },
      };
      const r6 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": USER_A,
          },
        },
        subPayload
      );
      assert.strictEqual(r6.status, 201);
      assert.strictEqual(r6.body.data.p256dh, undefined);
      assert.strictEqual(r6.body.data.auth, undefined);

      const r6Upsert = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": USER_B,
          },
        },
        { endpoint: subPayload.endpoint, keys: { p256dh: "UpdatedKey", auth: "UpdatedAuth" } }
      );
      assert.strictEqual(r6Upsert.status, 201);
      assert.strictEqual(r6Upsert.body.data.id, r6.body.data.id);
      console.log("  [PASS] 6. POST /api/notifications/subscriptions (Valid & UPSERT) -> 201 Created");

      // 7. POST /api/notifications/reminders waktu di masa lalu & boundary T+30 detik -> 400 (AC-006-05 / Q-124-08)
      const pastIso = new Date(Date.now() - 60 * 1000).toISOString();
      const boundary30sIso = new Date(Date.now() + 30 * 1000).toISOString();
      for (const badTime of [pastIso, boundary30sIso]) {
        const rBad = await doRequest(
          {
            hostname: "localhost",
            port: TEST_PORT,
            path: "/api/notifications/reminders",
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-internal-key": TEST_INTERNAL_KEY,
              "x-user-id": USER_A,
            },
          },
          { mediaType: "anime", malId: 20, title: "Naruto", remindAt: badTime }
        );
        assert.strictEqual(rBad.status, 400);
        assert.strictEqual(rBad.body.error.code, "VALIDATION_ERROR");
      }
      console.log("  [PASS] 7. POST /api/notifications/reminders (Waktu lampau & T+30s) -> 400 VALIDATION_ERROR");

      // 8. POST /api/notifications/reminders valid tanpa message (opsional/nullable) -> 201 Created
      const future5mIso = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const r8 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/reminders",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": USER_A,
          },
        },
        { mediaType: "anime", malId: 20, title: "Naruto", remindAt: future5mIso }
      );
      assert.strictEqual(r8.status, 201);
      assert.strictEqual(r8.body.success, true);
      assert.strictEqual(r8.body.data.status, "pending");
      assert.strictEqual(r8.body.data.message, null);
      assert.strictEqual(r8.body.data.sentAt, null);
      console.log("  [PASS] 8. POST /api/notifications/reminders (Valid tanpa message) -> 201 Created");

      // 9. POST /api/notifications/reminders dengan alias scheduledAt & note -> 201 Created
      const future10mIso = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const r9 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/reminders",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": USER_A,
          },
        },
        {
          mediaType: "manga",
          malId: 13,
          title: "One Piece",
          scheduledAt: future10mIso,
          note: "Baca chapter baru",
        }
      );
      assert.strictEqual(r9.status, 201);
      assert.strictEqual(r9.body.data.message, "Baca chapter baru");
      assert.strictEqual(r9.body.data.mediaType, "manga");
      console.log("  [PASS] 9. POST /api/notifications/reminders (Alias scheduledAt & note) -> 201 Created");

      // 10. GET /api/notifications/reminders (Isolasi user & filter status)
      const r10A = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/reminders?status=pending",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_A,
        },
      });
      assert.strictEqual(r10A.status, 200);
      assert.strictEqual(r10A.body.data.length, 2);

      const r10B = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/reminders",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_B,
        },
      });
      assert.strictEqual(r10B.status, 200);
      assert.strictEqual(r10B.body.data.length, 0, "User B tidak boleh melihat reminder milik User A");

      const r10Bad = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/reminders?status=ngawur",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_A,
        },
      });
      assert.strictEqual(r10Bad.status, 400);
      console.log("  [PASS] 10. GET /api/notifications/reminders (Isolasi multi-user & validasi filter)");

      // 11. DELETE /api/notifications/reminders/:id (Invalid UUID -> 400, Non-owner -> 404, Owner -> 204)
      const r11Invalid = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/reminders/bukan-uuid",
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_A,
        },
      });
      assert.strictEqual(r11Invalid.status, 400);

      const reminderIdA = r8.body.data.id;
      const r11Other = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/notifications/reminders/${reminderIdA}`,
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_B,
        },
      });
      assert.strictEqual(r11Other.status, 404);
      assert.strictEqual(r11Other.body.error.code, "NOT_FOUND");

      const r11Owner = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/notifications/reminders/${reminderIdA}`,
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_A,
        },
      });
      assert.strictEqual(r11Owner.status, 204);
      assert.strictEqual(r11Owner.body, "");

      const r11After = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/reminders?status=all",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": USER_A,
        },
      });
      assert.strictEqual(r11After.body.data.length, 1);
      console.log("  [PASS] 11. DELETE /api/notifications/reminders/:id (400, 404 non-owner, 204 owner)");

      // 12. Worker MJ-137: Skip aman saat VAPID belum dikonfigurasi
      const r12Skip = await processDueReminders({
        isConfigured: () => false,
        silent: true,
      });
      assert.strictEqual(r12Skip.skipped, true);
      assert.strictEqual(r12Skip.reason, "VAPID_NOT_CONFIGURED");
      console.log("  [PASS] 12. Reminder Worker melewati polling dengan aman saat VAPID belum diset");

      // 13. Worker MJ-137: Kirim Web Push berhasil, bersihkan subscription 410 Gone, & tandai 'sent'
      const workerReminders = [
        {
          id: "22222222-2222-4222-8222-000000000001",
          user_id: USER_A,
          media_type: "anime",
          mal_id: 20,
          title: "Naruto",
          message: "Nonton episode 25",
          remind_at: new Date(Date.now() - 1000).toISOString(),
          status: "pending",
          sent_at: null,
        },
        {
          id: "22222222-2222-4222-8222-000000000002",
          user_id: USER_B,
          media_type: "manga",
          mal_id: 13,
          title: "One Piece",
          message: null,
          remind_at: new Date(Date.now() - 1000).toISOString(),
          status: "pending",
          sent_at: null,
        },
      ];
      const workerSubs = [
        { id: "sub-active", user_id: USER_A, endpoint: "https://fcm.example/active", p256dh: "k1", auth: "a1" },
        { id: "sub-expired", user_id: USER_A, endpoint: "https://fcm.example/gone", p256dh: "k2", auth: "a2" },
      ];
      const sentPayloads = [];
      const workerMockPool = {
        async query(sql, params = []) {
          if (sql.includes("DELETE FROM notification_service.push_subscriptions")) {
            const idx = workerSubs.findIndex((s) => s.id === params[0]);
            if (idx !== -1) workerSubs.splice(idx, 1);
            return { rowCount: 1 };
          }
          if (sql.includes("SELECT") && sql.includes("FROM notification_service.reminders")) {
            return { rows: workerReminders.filter((r) => r.status === "pending") };
          }
          if (sql.includes("SELECT") && sql.includes("FROM notification_service.push_subscriptions")) {
            return { rows: workerSubs.filter((s) => s.user_id === params[0]) };
          }
          if (sql.includes("SET status = 'sent'")) {
            const target = workerReminders.find((r) => r.id === params[0]);
            target.status = "sent";
            target.sent_at = new Date().toISOString();
            return { rowCount: 1 };
          }
          if (sql.includes("SET status = 'failed'")) {
            const target = workerReminders.find((r) => r.id === params[0]);
            target.status = "failed";
            return { rowCount: 1 };
          }
          throw new Error(`Unexpected worker SQL: ${sql}`);
        },
      };

      const workerSummary = await processDueReminders({
        dbPool: workerMockPool,
        isConfigured: () => true,
        silent: true,
        pushSender: async (sub, payload) => {
          if (sub.id === "sub-expired") {
            const err = new Error("Subscription expired");
            err.statusCode = 410;
            throw err;
          }
          sentPayloads.push({ subId: sub.id, payload });
        },
      });

      assert.strictEqual(workerSummary.skipped, false);
      assert.strictEqual(workerSummary.processed, 2);
      assert.strictEqual(workerSummary.sent, 1);
      assert.strictEqual(workerSummary.failed, 1);
      assert.strictEqual(workerSummary.cleanedSubscriptions, 1);
      assert.strictEqual(workerReminders[0].status, "sent");
      assert.ok(workerReminders[0].sent_at);
      assert.strictEqual(workerReminders[1].status, "failed");
      assert.strictEqual(workerSubs.length, 1, "Subscription 410 Gone harus otomatis terhapus");
      assert.strictEqual(sentPayloads[0].payload.url, "/detail?type=anime&id=20");
      assert.strictEqual(sentPayloads[0].payload.body, "Nonton episode 25");

      const defaultMangaPayload = buildReminderPayload(workerReminders[1]);
      assert.strictEqual(defaultMangaPayload.body, "Waktunya membaca One Piece!");
      console.log("  [PASS] 13. Reminder Worker kirim Web Push ('sent'), auto-cleanup 410, & fallback 'failed'");

      console.log("\n[SUCCESS] Semua 13 pengujian unit & integrasi Notification Service (MJ-137) berhasil 100%!\n");
    } catch (err) {
      console.error("\n[FAIL] Pengujian gagal:", err.message);
      process.exitCode = 1;
    } finally {
      pool.query = originalQuery;
      if (originalVapidPublicKey === undefined) delete process.env.VAPID_PUBLIC_KEY;
      else process.env.VAPID_PUBLIC_KEY = originalVapidPublicKey;
      if (originalInternalKey === undefined) delete process.env.INTERNAL_KEY;
      else process.env.INTERNAL_KEY = originalInternalKey;
      server.close();
      await pool.end().catch(() => {});
    }
  });
}

runTests();
