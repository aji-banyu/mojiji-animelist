const http = require("http");
const assert = require("assert");
const app = require("../src/index");
const pool = require("../src/config/db");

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

  // Mock database PostgreSQL in-memory agar test terisolasi & memverifikasi SQL ke notification_service
  const mockSubscriptions = new Map();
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

      // 2. GET /api/notifications/public-key (503 jika belum diset, 200 jika tersedia)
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
            "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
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

      // 5. POST /api/notifications/subscriptions payload tidak valid -> 400 VALIDATION_ERROR
      const r5 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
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

      // 6. POST /api/notifications/subscriptions valid (W3C format) -> 201 Created tanpa membocorkan keys
      const subPayload = {
        endpoint: "https://fcm.googleapis.com/fcm/send/device-1",
        expirationTime: null,
        keys: {
          p256dh: "BNcRdreALRFXTkOOUHK1dLK2o5882830test",
          auth: "tBHItJI5svbtest",
        },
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
            "x-user-id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
          },
        },
        subPayload
      );
      assert.strictEqual(r6.status, 201);
      assert.strictEqual(r6.body.success, true);
      assert.strictEqual(r6.body.data.endpoint, subPayload.endpoint);
      assert.strictEqual(r6.body.data.message, "Langganan notifikasi berhasil didaftarkan");
      assert.strictEqual(r6.body.data.p256dh, undefined, "Kunci p256dh tidak boleh dikembalikan ke response");
      assert.strictEqual(r6.body.data.auth, undefined, "Kunci auth tidak boleh dikembalikan ke response");
      console.log("  [PASS] 6. POST /api/notifications/subscriptions (Valid W3C) -> 201 Created");

      // 7. POST /api/notifications/subscriptions endpoint sama oleh user lain (UPSERT idempoten)
      const r7 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/notifications/subscriptions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22",
          },
        },
        {
          endpoint: subPayload.endpoint,
          keys: {
            p256dh: "BNcRdreUpdatedKey",
            auth: "updatedAuthKey",
          },
        }
      );
      assert.strictEqual(r7.status, 201);
      assert.strictEqual(r7.body.data.id, r6.body.data.id, "UPSERT pada endpoint sama harus mempertahankan ID baris");
      assert.strictEqual(mockSubscriptions.get(subPayload.endpoint).userId, "b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22");
      console.log("  [PASS] 7. POST /api/notifications/subscriptions (Duplicate endpoint UPSERT) -> 201 Created");

      console.log("\n[SUCCESS] Semua 7 pengujian unit & integrasi Notification Service (MJ-135) berhasil 100%!\n");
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
