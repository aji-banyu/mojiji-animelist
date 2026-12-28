const assert = require("assert");
const jwt = require("jsonwebtoken");

const originalNodeEnv = process.env.NODE_ENV;
process.env.NODE_ENV = "test";

const {
  sanitizeHeaders,
  extractSession,
  requireAuth,
  requireAuthForMutations,
} = require("../src/middlewares/authMiddleware");
const { __setRedisClientForTest, closeRedis } = require("../src/config/redis");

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
  console.log("\n[TEST] Memulai pengujian unit API Gateway...");

  const originalSecret = process.env.JWT_SECRET;
  const originalCookieName = process.env.COOKIE_NAME;
  process.env.JWT_SECRET = "gateway-unit-test-secret";
  process.env.COOKIE_NAME = "mojiji_session";

  try {
    // 1. sanitizeHeaders menghapus seluruh header spoofing eksternal
    const req1 = {
      headers: {
        "x-user-id": "spoofed-id",
        "x-user-name": "spoofed-name",
        "x-user-email": "spoof@evil.com",
        "x-internal-key": "spoof-key",
        "user-agent": "Mozilla/5.0",
      },
    };
    let next1 = false;
    sanitizeHeaders(req1, createMockRes(), () => { next1 = true; });
    assert.strictEqual(next1, true);
    assert.strictEqual(req1.headers["x-user-id"], undefined);
    assert.strictEqual(req1.headers["x-user-name"], undefined);
    assert.strictEqual(req1.headers["x-user-email"], undefined);
    assert.strictEqual(req1.headers["x-internal-key"], undefined);
    assert.strictEqual(req1.headers["user-agent"], "Mozilla/5.0");
    console.log("  [PASS] 1. sanitizeHeaders() menghapus seluruh header anti-spoofing");

    // 2. extractSession memverifikasi JWT valid dari cookie mojiji_session
    const validToken = jwt.sign(
      { id: "user-123", username: "syafii", email: "syafii@example.com" },
      process.env.JWT_SECRET,
      { expiresIn: "1h", jwtid: "jti-gateway-valid-1" }
    );
    const req2 = { cookies: { mojiji_session: validToken }, headers: {} };
    let next2 = false;
    await extractSession(req2, createMockRes(), () => { next2 = true; });
    assert.strictEqual(next2, true);
    assert.strictEqual(req2.user.id, "user-123");
    assert.strictEqual(req2.user.username, "syafii");
    console.log("  [PASS] 2. extractSession() mengekstrak user dari cookie JWT valid");

    // 3. extractSession mendukung Authorization: Bearer <token>
    const req3 = { cookies: {}, headers: { authorization: `Bearer ${validToken}` } };
    await extractSession(req3, createMockRes(), () => {});
    assert.strictEqual(req3.user.id, "user-123");
    console.log("  [PASS] 3. extractSession() mendukung header Authorization Bearer");

    // 4. extractSession menolak token invalid/kedaluwarsa (req.user = null)
    const req4 = { cookies: { mojiji_session: "invalid.jwt.token" }, headers: {} };
    await extractSession(req4, createMockRes(), () => {});
    assert.strictEqual(req4.user, null);
    assert.ok(req4.authError);
    console.log("  [PASS] 4. extractSession() menetapkan req.user = null saat token tidak valid");

    // 5. requireAuth menolak request tanpa sesi dengan 401 UNAUTHORIZED
    const res5 = createMockRes();
    let next5 = false;
    requireAuth({ user: null }, res5, () => { next5 = true; });
    assert.strictEqual(next5, false);
    assert.strictEqual(res5.statusCode, 401);
    assert.strictEqual(res5.body.error.code, "UNAUTHORIZED");
    console.log("  [PASS] 5. requireAuth() menolak akses tanpa sesi -> 401 UNAUTHORIZED");

    // 6. requireAuth meneruskan request saat req.user valid
    let next6 = false;
    requireAuth({ user: { id: "user-123" } }, createMockRes(), () => { next6 = true; });
    assert.strictEqual(next6, true);
    console.log("  [PASS] 6. requireAuth() meloloskan pengguna terautentikasi");

    // 7. requireAuthForMutations meloloskan GET publik & menolak POST/DELETE tamu dengan 401 (MJ-172)
    let nextGet = false;
    requireAuthForMutations({ method: "GET", user: null }, createMockRes(), () => { nextGet = true; });
    assert.strictEqual(nextGet, true);

    const resPostGuest = createMockRes();
    let nextPostGuest = false;
    requireAuthForMutations({ method: "POST", user: null }, resPostGuest, () => { nextPostGuest = true; });
    assert.strictEqual(nextPostGuest, false);
    assert.strictEqual(resPostGuest.statusCode, 401);
    assert.strictEqual(resPostGuest.body.error.code, "UNAUTHORIZED");

    const resDelGuest = createMockRes();
    requireAuthForMutations({ method: "DELETE", user: null }, resDelGuest, () => {});
    assert.strictEqual(resDelGuest.statusCode, 401);

    let nextPostAuth = false;
    requireAuthForMutations({ method: "POST", user: { id: "user-123" } }, createMockRes(), () => { nextPostAuth = true; });
    assert.strictEqual(nextPostAuth, true);
    console.log("  [PASS] 7. requireAuthForMutations() menjaga GET publik & menolak mutasi tamu -> 401");

    // 8. extractSession menolak token yang sudah dicabut di Redis blacklist (OBS-PROD-01 / MJ-189)
    const revokedStore = new Map([["auth:revoked:jti:jti-revoked-1", "1"]]);
    __setRedisClientForTest({
      get: async (key) => revokedStore.get(key) || null,
    });
    const revokedToken = jwt.sign(
      { id: "user-123", username: "syafii", email: "syafii@example.com" },
      process.env.JWT_SECRET,
      { expiresIn: "1h", jwtid: "jti-revoked-1" }
    );
    const reqRevoked = { cookies: { mojiji_session: revokedToken }, headers: {} };
    await extractSession(reqRevoked, createMockRes(), () => {});
    assert.strictEqual(reqRevoked.user, null);
    assert.strictEqual(reqRevoked.authError, "TokenRevokedError");

    const resRevokedAuth = createMockRes();
    requireAuth(reqRevoked, resRevokedAuth, () => {});
    assert.strictEqual(resRevokedAuth.statusCode, 401);

    // Pastikan token lain yang tidak masuk blacklist tetap diterima & fail-open jika Redis error
    const reqUnrevoked = { cookies: { mojiji_session: validToken }, headers: {} };
    await extractSession(reqUnrevoked, createMockRes(), () => {});
    assert.strictEqual(reqUnrevoked.user.id, "user-123");

    __setRedisClientForTest({
      get: async () => { throw new Error("Redis unavailable"); },
    });
    const reqFailOpen = { cookies: { mojiji_session: validToken }, headers: {} };
    await extractSession(reqFailOpen, createMockRes(), () => {});
    assert.strictEqual(reqFailOpen.user.id, "user-123");
    console.log("  [PASS] 8. extractSession() menolak JWT yang dicabut di Redis & fail-open saat Redis gangguan");

    console.log("\n[SUCCESS] Semua 8 pengujian unit API Gateway berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian API Gateway gagal:", err);
    process.exitCode = 1;
  } finally {
    __setRedisClientForTest(null);
    await closeRedis();
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalCookieName === undefined) delete process.env.COOKIE_NAME;
    else process.env.COOKIE_NAME = originalCookieName;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
}

runTests();
