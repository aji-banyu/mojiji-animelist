const assert = require("assert");
const jwt = require("jsonwebtoken");
const pool = require("../src/config/db");
const { validateRegister, validateLogin } = require("../src/validators/authValidator");
const { requireAuth } = require("../src/middlewares/authMiddleware");
const { register, getCurrentUser } = require("../src/controllers/authController");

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
  console.log("\n[TEST] Memulai pengujian unit User Service...");

  const originalQuery = pool.query.bind(pool);
  const originalSecret = process.env.JWT_SECRET;
  const originalInternalKey = process.env.INTERNAL_KEY;
  process.env.JWT_SECRET = "user-unit-test-secret";
  process.env.INTERNAL_KEY = "user-internal-secret";

  try {
    // 1. validateRegister menerima input valid
    const req1 = {
      body: { username: "syafii_dev", email: "syafii@example.com", password: "password123" },
    };
    let next1 = false;
    validateRegister(req1, createMockRes(), () => { next1 = true; });
    assert.strictEqual(next1, true);
    assert.strictEqual(req1.validatedData.username, "syafii_dev");
    console.log("  [PASS] 1. validateRegister() menerima payload registrasi valid");

    // 2. validateRegister menolak password < 8 karakter & email tidak valid
    const res2 = createMockRes();
    let next2 = false;
    validateRegister(
      { body: { username: "ab", email: "bukan-email", password: "123" } },
      res2,
      () => { next2 = true; }
    );
    assert.strictEqual(next2, false);
    assert.strictEqual(res2.statusCode, 400);
    assert.strictEqual(res2.body.error.code, "VALIDATION_ERROR");
    console.log("  [PASS] 2. validateRegister() menolak input tidak valid -> 400 VALIDATION_ERROR");

    // 3. validateLogin menolak format email salah
    const res3 = createMockRes();
    validateLogin({ body: { email: "invalid", password: "" } }, res3, () => {});
    assert.strictEqual(res3.statusCode, 400);
    assert.strictEqual(res3.body.error.code, "VALIDATION_ERROR");
    console.log("  [PASS] 3. validateLogin() menolak input login tidak valid -> 400 VALIDATION_ERROR");

    // 4. requireAuth menerima JWT Cookie valid dan menolak header gateway dengan internal key salah
    const token = jwt.sign({ id: "u-1", username: "syafii", email: "syafii@example.com" }, process.env.JWT_SECRET);
    const reqCookie = { cookies: { mojiji_session: token }, headers: {} };
    let nextCookie = false;
    requireAuth(reqCookie, createMockRes(), () => { nextCookie = true; });
    assert.strictEqual(nextCookie, true);
    assert.strictEqual(reqCookie.user.id, "u-1");

    const resSpoof = createMockRes();
    let nextSpoof = false;
    requireAuth(
      { cookies: {}, headers: { "x-user-id": "u-1", "x-internal-key": "salah" } },
      resSpoof,
      () => { nextSpoof = true; }
    );
    assert.strictEqual(nextSpoof, false);
    assert.strictEqual(resSpoof.statusCode, 401);
    assert.strictEqual(resSpoof.body.error.code, "UNAUTHORIZED");
    console.log("  [PASS] 4. requireAuth() memverifikasi JWT cookie & menolak x-internal-key salah (401)");

    // 5. register() menyimpan user dan TIDAK mengekspos password_hash
    let queryCount = 0;
    pool.query = async (sql, params) => {
      queryCount += 1;
      if (queryCount === 1) return { rows: [] };
      return {
        rows: [
          {
            id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
            username: params[0],
            email: params[1],
            created_at: new Date().toISOString(),
          },
        ],
      };
    };
    const resReg = createMockRes();
    await register(
      { validatedData: { username: "otaku_baru", email: "baru@example.com", password: "password123" } },
      resReg
    );
    assert.strictEqual(resReg.statusCode, 201);
    assert.strictEqual(resReg.body.success, true);
    assert.strictEqual(resReg.body.data.password_hash, undefined);
    assert.strictEqual(resReg.body.data.password, undefined);
    console.log("  [PASS] 5. register() mengembalikan 201 Created tanpa mengekspos password_hash");

    // 6. getCurrentUser() mengembalikan profil aman tanpa password_hash (QA TC-S2-09)
    pool.query = async () => ({
      rows: [
        {
          id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
          username: "otaku_baru",
          email: "baru@example.com",
          created_at: new Date().toISOString(),
        },
      ],
    });
    const resMe = createMockRes();
    await getCurrentUser({ user: { id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" } }, resMe);
    assert.strictEqual(resMe.statusCode, 200);
    assert.strictEqual(resMe.body.success, true);
    assert.strictEqual(resMe.body.data.username, "otaku_baru");
    assert.ok(resMe.body.data.createdAt);
    assert.strictEqual(resMe.body.data.password_hash, undefined);
    console.log("  [PASS] 6. getCurrentUser() mengembalikan profil aman tanpa password_hash");

    // 7. Normalisasi email case-insensitive & fail-closed INTERNAL_KEY di production (MJ-173)
    const reqMixedReg = {
      body: { username: "budi_dev", email: "  Budi.Dev@Example.COM  ", password: "password123" },
    };
    let nextMixedReg = false;
    validateRegister(reqMixedReg, createMockRes(), () => { nextMixedReg = true; });
    assert.strictEqual(nextMixedReg, true);
    assert.strictEqual(reqMixedReg.validatedData.email, "budi.dev@example.com");

    const reqMixedLogin = {
      body: { email: "  Budi.Dev@Example.COM  ", password: "password123" },
    };
    let nextMixedLogin = false;
    validateLogin(reqMixedLogin, createMockRes(), () => { nextMixedLogin = true; });
    assert.strictEqual(nextMixedLogin, true);
    assert.strictEqual(reqMixedLogin.validatedData.email, "budi.dev@example.com");

    const prevAppEnv = process.env.APP_ENV;
    process.env.APP_ENV = "production";
    process.env.INTERNAL_KEY = "";
    const resFailClosed = createMockRes();
    let nextFailClosed = false;
    requireAuth(
      { cookies: {}, headers: { "x-user-id": "u-1" } },
      resFailClosed,
      () => { nextFailClosed = true; }
    );
    assert.strictEqual(nextFailClosed, false);
    assert.strictEqual(resFailClosed.statusCode, 401);
    if (prevAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = prevAppEnv;
    console.log("  [PASS] 7. Email dinormalisasi lowercase & fail-closed INTERNAL_KEY aktif di production");

    console.log("\n[SUCCESS] Semua 7 pengujian unit User Service berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian User Service gagal:", err);
    process.exitCode = 1;
  } finally {
    pool.query = originalQuery;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalInternalKey === undefined) delete process.env.INTERNAL_KEY;
    else process.env.INTERNAL_KEY = originalInternalKey;
    await pool.end().catch(() => {});
  }
}

runTests();
