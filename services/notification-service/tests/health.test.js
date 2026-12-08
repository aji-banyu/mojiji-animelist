const http = require("http");
const assert = require("assert");
const app = require("../src/index");
const pool = require("../src/config/db");
const { verifyInternalAccess } = require("../src/middlewares/internalAuthMiddleware");
const { requireAuth } = require("../src/middlewares/authMiddleware");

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

function createMockRes() {
  return {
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
  };
}

async function runTests() {
  const TEST_PORT = 4197;
  const originalVapidPublicKey = process.env.VAPID_PUBLIC_KEY;
  const originalInternalKey = process.env.INTERNAL_KEY;

  const server = app.listen(TEST_PORT, async () => {
    console.log(`\n[TEST] Memulai pengujian unit Notification Service (: ${TEST_PORT})...`);

    try {
      // 1. Health Check (utama & alias)
      const r1 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/health", method: "GET" });
      assert.strictEqual(r1.status, 200);
      assert.strictEqual(r1.body.status, "ok");
      assert.strictEqual(r1.body.service, "notification-service");

      const r1Alias = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/health",
        method: "GET",
      });
      assert.strictEqual(r1Alias.status, 200);
      console.log("  [PASS] 1. GET /health & /api/notifications/health -> 200 OK");

      // 2. GET /api/notifications/public-key saat VAPID_PUBLIC_KEY belum diset -> 503
      delete process.env.VAPID_PUBLIC_KEY;
      const r2 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/public-key",
        method: "GET",
      });
      assert.strictEqual(r2.status, 503);
      assert.strictEqual(r2.body.error.code, "SERVICE_UNAVAILABLE");
      console.log("  [PASS] 2. GET /api/notifications/public-key (belum dikonfigurasi) -> 503 SERVICE_UNAVAILABLE");

      // 3. GET /api/notifications/public-key saat VAPID_PUBLIC_KEY tersedia -> 200 OK
      process.env.VAPID_PUBLIC_KEY = "BEl62iUYgUivxIkv69yViEuiBIa-test-public-key";
      const r3 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/notifications/public-key",
        method: "GET",
      });
      assert.strictEqual(r3.status, 200);
      assert.strictEqual(r3.body.success, true);
      assert.strictEqual(r3.body.data.publicKey, "BEl62iUYgUivxIkv69yViEuiBIa-test-public-key");
      console.log("  [PASS] 3. GET /api/notifications/public-key (tersedia) -> 200 OK");

      // 4. Middleware verifyInternalAccess (403 FORBIDDEN jika kunci salah)
      process.env.INTERNAL_KEY = "notif-internal-secret";
      const res403 = createMockRes();
      let nextForbidden = false;
      verifyInternalAccess({ headers: { "x-internal-key": "salah" } }, res403, () => { nextForbidden = true; });
      assert.strictEqual(nextForbidden, false);
      assert.strictEqual(res403.statusCode, 403);
      assert.strictEqual(res403.body.error.code, "FORBIDDEN");

      let nextAllowed = false;
      verifyInternalAccess({ headers: { "x-internal-key": "notif-internal-secret" } }, createMockRes(), () => {
        nextAllowed = true;
      });
      assert.strictEqual(nextAllowed, true);
      console.log("  [PASS] 4. verifyInternalAccess() menolak kunci salah (403) & menerima kunci valid");

      // 5. Middleware requireAuth (401 UNAUTHORIZED jika tanpa x-user-id)
      const res401 = createMockRes();
      let nextUnauth = false;
      requireAuth({ headers: {} }, res401, () => { nextUnauth = true; });
      assert.strictEqual(nextUnauth, false);
      assert.strictEqual(res401.statusCode, 401);
      assert.strictEqual(res401.body.error.code, "UNAUTHORIZED");

      const reqAuth = { headers: { "x-user-id": "user-uuid-1", "x-user-name": "syafii" } };
      let nextAuth = false;
      requireAuth(reqAuth, createMockRes(), () => { nextAuth = true; });
      assert.strictEqual(nextAuth, true);
      assert.strictEqual(reqAuth.user.id, "user-uuid-1");
      console.log("  [PASS] 5. requireAuth() menolak tanpa x-user-id (401 UNAUTHORIZED) & meneruskan user valid");

      // 6. 404 Route Check
      const r6 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/non-existent-route",
        method: "GET",
      });
      assert.strictEqual(r6.status, 404);
      assert.strictEqual(r6.body.error.code, "NOT_FOUND");
      console.log("  [PASS] 6. GET /non-existent-route -> 404 NOT_FOUND");

      console.log("\n[SUCCESS] Semua 6 pengujian unit Notification Service (MJ-134) berhasil 100%!\n");
    } catch (err) {
      console.error("\n[FAIL] Pengujian gagal:", err.message);
      process.exitCode = 1;
    } finally {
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
