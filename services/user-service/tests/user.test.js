const assert = require("assert");
const jwt = require("jsonwebtoken");

const originalNodeEnv = process.env.NODE_ENV;
process.env.NODE_ENV = "test";

const pool = require("../src/config/db");
const { __setRedisClientForTest, closeRedis } = require("../src/config/redis");
const { validateRegister, validateLogin, validateUpdateProfile } = require("../src/validators/authValidator");
const { requireAuth } = require("../src/middlewares/authMiddleware");
const { register, logout, getCurrentUser, updateCurrentUser, getPublicProfiles } = require("../src/controllers/authController");
const {
  detectImageMimeFromMagicBytes,
  uploadProfileMedia,
  getProfileMedia,
} = require("../src/controllers/mediaController");

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    clearedCookies: [],
    body: null,
    setHeader(name, val) {
      this.headers[name.toLowerCase()] = val;
    },
    clearCookie(name, options) {
      this.clearedCookies.push({ name, options });
    },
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
    await requireAuth(reqCookie, createMockRes(), () => { nextCookie = true; });
    assert.strictEqual(nextCookie, true);
    assert.strictEqual(reqCookie.user.id, "u-1");

    const resSpoof = createMockRes();
    let nextSpoof = false;
    await requireAuth(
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

    // 8. validateUpdateProfile menolak Base64 data URL dan menerima tautan HTTPS / preset tema
    const resBase64 = createMockRes();
    let nextBase64 = false;
    validateUpdateProfile(
      { body: { avatarUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" } },
      resBase64,
      () => { nextBase64 = true; }
    );
    assert.strictEqual(nextBase64, false);
    assert.strictEqual(resBase64.statusCode, 400);
    assert.strictEqual(resBase64.body.error.code, "VALIDATION_ERROR");

    const reqValidProfile = {
      body: {
        displayName: "  Aji Banyu  ",
        bio: "Penggemar anime seinen & manga klasik",
        avatarUrl: "https://cdn.myanimelist.net/images/characters/sample.jpg",
        bannerUrl: "preset:ocean",
      },
    };
    let nextValidProfile = false;
    validateUpdateProfile(reqValidProfile, createMockRes(), () => { nextValidProfile = true; });
    assert.strictEqual(nextValidProfile, true);
    assert.strictEqual(reqValidProfile.validatedData.displayName, "Aji Banyu");
    assert.strictEqual(reqValidProfile.validatedData.bannerUrl, "preset:ocean");
    console.log("  [PASS] 8. validateUpdateProfile() menolak Base64 data URL & menerima HTTPS/preset");

    // 9. updateCurrentUser() memperbarui profil di PostgreSQL dan mengembalikan field lengkap
    pool.query = async () => ({
      rows: [
        {
          id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
          username: "otaku_baru",
          email: "baru@example.com",
          display_name: "Aji Banyu",
          bio: "Penggemar anime seinen & manga klasik",
          avatar_url: "https://cdn.myanimelist.net/images/characters/sample.jpg",
          banner_url: "preset:ocean",
          created_at: new Date().toISOString(),
        },
      ],
    });
    const resPatch = createMockRes();
    await updateCurrentUser(
      {
        user: { id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" },
        validatedData: reqValidProfile.validatedData,
      },
      resPatch
    );
    assert.strictEqual(resPatch.statusCode, 200);
    assert.strictEqual(resPatch.body.success, true);
    assert.strictEqual(resPatch.body.data.displayName, "Aji Banyu");
    assert.strictEqual(resPatch.body.data.bannerUrl, "preset:ocean");
    assert.strictEqual(resPatch.body.data.password_hash, undefined);
    console.log("  [PASS] 9. updateCurrentUser() menyimpan & mengembalikan profil terbarukan");

    // 10. uploadProfileMedia() memvalidasi magic bytes gambar (tolak payload palsu, terima PNG valid)
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    assert.strictEqual(detectImageMimeFromMagicBytes(fakePng), "image/png");
    assert.strictEqual(detectImageMimeFromMagicBytes(Buffer.from("<svg>xss</svg>")), null);

    const resBadMedia = createMockRes();
    await uploadProfileMedia(
      { user: { id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" }, query: { kind: "avatar" }, body: Buffer.from("not-an-image-at-all") },
      resBadMedia
    );
    assert.strictEqual(resBadMedia.statusCode, 400);

    pool.query = async (sql) => {
      if (sql.includes("INSERT INTO user_service.user_media")) {
        return {
          rows: [
            {
              id: "33333333-3333-4333-8333-333333333333",
              kind: "avatar",
              mime_type: "image/png",
              created_at: new Date().toISOString(),
            },
          ],
        };
      }
      if (sql.includes("DELETE FROM user_service.user_media")) {
        return { rowCount: 0, rows: [] };
      }
      return {
        rows: [
          {
            id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
            username: "otaku_baru",
            email: "baru@example.com",
            display_name: "Aji Banyu",
            bio: null,
            avatar_url: "/api/users/media/33333333-3333-4333-8333-333333333333",
            banner_url: "preset:seigaiha",
            created_at: new Date().toISOString(),
          },
        ],
      };
    };
    const resUpload = createMockRes();
    await uploadProfileMedia(
      { user: { id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11" }, query: { kind: "avatar" }, body: fakePng },
      resUpload
    );
    assert.strictEqual(resUpload.statusCode, 201);
    assert.strictEqual(resUpload.body.data.url, "/api/users/media/33333333-3333-4333-8333-333333333333");
    console.log("  [PASS] 10. uploadProfileMedia() menolak file palsu & menyimpan PNG valid ke DB");

    // 11. getProfileMedia() menyajikan biner dengan Content-Type & X-Content-Type-Options: nosniff
    pool.query = async () => ({ rows: [{ mime_type: "image/png", data: fakePng }] });
    const resGetMedia = createMockRes();
    await getProfileMedia({ params: { id: "33333333-3333-4333-8333-333333333333" } }, resGetMedia);
    assert.strictEqual(resGetMedia.statusCode, 200);
    assert.strictEqual(resGetMedia.headers["content-type"], "image/png");
    assert.strictEqual(resGetMedia.headers["x-content-type-options"], "nosniff");
    console.log("  [PASS] 11. getProfileMedia() menyajikan biner gambar dengan header keamanan nosniff");

    // 12. getPublicProfiles() hanya mengembalikan id, username, displayName, avatarUrl (tanpa email/password)
    const uidA = "11111111-1111-4111-8111-111111111111";
    const uidB = "22222222-2222-4222-8222-222222222222";
    pool.query = async () => ({
      rows: [
        {
          id: uidA,
          username: "aji",
          display_name: "Aji Banyu",
          avatar_url: "/api/users/media/33333333-3333-4333-8333-333333333333",
        },
        {
          id: uidB,
          username: "dika",
          display_name: null,
          avatar_url: null,
        },
      ],
    });
    const resPub = createMockRes();
    await getPublicProfiles({ query: { ids: `${uidA},invalid-uuid,${uidB}` } }, resPub);
    assert.strictEqual(resPub.statusCode, 200);
    assert.strictEqual(resPub.body.success, true);
    assert.strictEqual(resPub.body.data.profiles[uidA].displayName, "Aji Banyu");
    assert.strictEqual(resPub.body.data.profiles[uidA].email, undefined);
    assert.strictEqual(resPub.body.data.profiles[uidA].password_hash, undefined);
    console.log("  [PASS] 12. getPublicProfiles() mengembalikan avatar & nama publik tanpa membocorkan email");

    // 13. logout() mencabut token JWT ke blacklist Redis & requireAuth() menolaknya (OBS-PROD-01 / MJ-189)
    const redisStore = new Map();
    __setRedisClientForTest({
      set: async (key, val, mode, ttl) => {
        redisStore.set(key, { val, mode, ttl });
        return "OK";
      },
      get: async (key) => {
        const entry = redisStore.get(key);
        return entry ? entry.val : null;
      },
    });
    const sessionToken = jwt.sign(
      { id: uidA, username: "aji", email: "aji@example.com" },
      process.env.JWT_SECRET,
      { expiresIn: "1h", jwtid: "jti-logout-test-1" }
    );
    const resLogout = createMockRes();
    await logout({ cookies: { mojiji_session: sessionToken }, headers: {} }, resLogout);
    assert.strictEqual(resLogout.statusCode, 200);
    assert.strictEqual(resLogout.clearedCookies.length, 1);
    assert.strictEqual(redisStore.has("auth:revoked:jti:jti-logout-test-1"), true);

    const resAfterLogout = createMockRes();
    let nextAfterLogout = false;
    await requireAuth({ cookies: { mojiji_session: sessionToken }, headers: {} }, resAfterLogout, () => {
      nextAfterLogout = true;
    });
    assert.strictEqual(nextAfterLogout, false);
    assert.strictEqual(resAfterLogout.statusCode, 401);

    // Pastikan logout tetap sukses (graceful) meski Redis sedang tidak aktif
    __setRedisClientForTest(null);
    const resLogoutNoRedis = createMockRes();
    await logout({ cookies: { mojiji_session: sessionToken }, headers: {} }, resLogoutNoRedis);
    assert.strictEqual(resLogoutNoRedis.statusCode, 200);
    console.log("  [PASS] 13. logout() mencabut JWT di Redis & menolak replay pasca-logout (401)");

    console.log("\n[SUCCESS] Semua 13 pengujian unit User Service berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian User Service gagal:", err);
    process.exitCode = 1;
  } finally {
    __setRedisClientForTest(null);
    await closeRedis();
    pool.query = originalQuery;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalInternalKey === undefined) delete process.env.INTERNAL_KEY;
    else process.env.INTERNAL_KEY = originalInternalKey;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    await pool.end().catch(() => {});
  }
}

runTests();
