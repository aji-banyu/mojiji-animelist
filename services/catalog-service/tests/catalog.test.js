const assert = require("assert");
const { normalizeItem, normalizeList } = require("../src/adapters/catalogAdapter");
const { verifyInternalKey } = require("../src/middlewares/internalAuthMiddleware");
const { fetchTenrai } = require("../src/services/tenraiClient");
const redisConfig = require("../src/config/redis");
const { search } = require("../src/controllers/catalogController");

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    set(key, val) {
      this.headers[key] = val;
      return this;
    },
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
  console.log("\n[TEST] Memulai pengujian unit Catalog Service...");

  const originalInternalKey = process.env.INTERNAL_KEY;
  const originalFetch = global.fetch;
  process.env.INTERNAL_KEY = "catalog-internal-secret";

  try {
    // 1. normalizeItem untuk anime (termasuk theme openings & karakter sorted Main first)
    const rawAnime = {
      mal_id: 20,
      type: "TV",
      title: "Naruto",
      title_english: "Naruto",
      images: { jpg: { large_image_url: "https://example.com/naruto.jpg" } },
      score: 8.03,
      episodes: 220,
      status: "Finished Airing",
      genres: [{ name: "Action" }, { name: "Adventure" }],
      studios: [{ name: "Pierrot" }],
      theme: {
        openings: ['1: "R★O★C★K★S" by Hound Dog (eps 1-25)'],
        endings: ['1: "Wind" by Akeboshi (eps 1-25)'],
      },
    };
    const extras = {
      characters: [
        { role: "Supporting", favorites: 500, character: { mal_id: 2, name: "Kakashi" }, voice_actors: [] },
        {
          role: "Main",
          favorites: 1000,
          character: { mal_id: 1, name: "Naruto Uzumaki" },
          voice_actors: [{ language: "Japanese", person: { mal_id: 10, name: "Junko Takeuchi" } }],
        },
      ],
      staff: [{ person: { mal_id: 99, name: "Hayato Date" }, positions: ["Director"] }],
    };

    const anime = normalizeItem(rawAnime, "anime", extras);
    assert.strictEqual(anime.malId, 20);
    assert.strictEqual(anime.type, "anime");
    assert.strictEqual(anime.totalEpisodes, 220);
    assert.deepStrictEqual(anime.genres, ["Action", "Adventure"]);
    assert.strictEqual(anime.openings[0].title, "R★O★C★K★S");
    assert.strictEqual(anime.openings[0].artist, "Hound Dog");
    assert.strictEqual(anime.characters[0].name, "Naruto Uzumaki");
    assert.strictEqual(anime.characters[0].voiceActor.name, "Junko Takeuchi");
    assert.strictEqual(anime.staff[0].role, "Director");
    console.log("  [PASS] 1. normalizeItem() menormalisasi metadata anime, theme, karakter, & staf");

    // 2. normalizeItem untuk manga
    const rawManga = {
      mal_id: 13,
      type: "Manga",
      title: "One Piece",
      chapters: 1100,
      volumes: 108,
      authors: [{ name: "Oda, Eiichiro" }],
    };
    const manga = normalizeItem(rawManga, "manga");
    assert.strictEqual(manga.malId, 13);
    assert.strictEqual(manga.type, "manga");
    assert.strictEqual(manga.totalChapters, 1100);
    assert.strictEqual(manga.volumes, 108);
    assert.deepStrictEqual(manga.authors, ["Oda, Eiichiro"]);
    console.log("  [PASS] 2. normalizeItem() menormalisasi metadata manga dengan benar");

    // 3. normalizeList menangani array kosong & input non-array secara aman
    assert.deepStrictEqual(normalizeList(null, "anime"), []);
    const list = normalizeList([rawAnime], "anime");
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0].title, "Naruto");
    console.log("  [PASS] 3. normalizeList() aman terhadap input kosong/non-array");

    // 4. verifyInternalKey menolak kunci salah (403) dan menerima kunci valid
    const res403 = createMockRes();
    let nextWrong = false;
    verifyInternalKey({ headers: { "x-internal-key": "salah" } }, res403, () => { nextWrong = true; });
    assert.strictEqual(nextWrong, false);
    assert.strictEqual(res403.statusCode, 403);
    assert.strictEqual(res403.body.error.code, "FORBIDDEN");

    let nextOk = false;
    verifyInternalKey({ headers: { "x-internal-key": "catalog-internal-secret" } }, createMockRes(), () => { nextOk = true; });
    assert.strictEqual(nextOk, true);
    console.log("  [PASS] 4. verifyInternalKey() memblokir kunci salah (403) & meloloskan kunci valid");

    // 5. verifyInternalKey fail-closed (500) jika INTERNAL_KEY kosong pada APP_ENV=production (MJ-173)
    const prevAppEnv = process.env.APP_ENV;
    process.env.APP_ENV = "production";
    process.env.INTERNAL_KEY = "";
    const resProdMissing = createMockRes();
    let nextProdMissing = false;
    verifyInternalKey({ headers: {} }, resProdMissing, () => { nextProdMissing = true; });
    assert.strictEqual(nextProdMissing, false);
    assert.strictEqual(resProdMissing.statusCode, 500);
    assert.strictEqual(resProdMissing.body.error.code, "INTERNAL_SERVER_ERROR");
    if (prevAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = prevAppEnv;
    console.log("  [PASS] 5. verifyInternalKey() menerapkan fail-closed (500) saat INTERNAL_KEY kosong di production");

    // 6. fetchTenrai melakukan 1x retry pada error jaringan sesaat (mencegah 500 intermiten)
    let attemptCount = 0;
    global.fetch = async () => {
      attemptCount += 1;
      if (attemptCount === 1) {
        const netErr = new TypeError("fetch failed");
        netErr.cause = { code: "ECONNRESET" };
        throw netErr;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: { mal_id: 11, title: "Naruto" } }),
      };
    };
    const retriedPayload = await fetchTenrai("/manga/11");
    assert.strictEqual(attemptCount, 2);
    assert.strictEqual(retriedPayload.data.mal_id, 11);
    console.log("  [PASS] 6. fetchTenrai() berhasil melakukan 1x retry pada error jaringan sesaat");

    // 7. fetchTenrai menormalisasi error jaringan berulang menjadi UPSTREAM_ERROR (bukan error mentah 500)
    global.fetch = async () => {
      const netErr = new TypeError("fetch failed");
      netErr.cause = { code: "ECONNRESET" };
      throw netErr;
    };
    let caughtCode = null;
    try {
      await fetchTenrai("/manga/11");
    } catch (err) {
      caughtCode = err.code;
    }
    assert.strictEqual(caughtCode, "UPSTREAM_ERROR");
    console.log("  [PASS] 7. fetchTenrai() memetakan error jaringan persisten ke UPSTREAM_ERROR");

    // 8. fetchTenrai() menangani HTTP 429 tanpa retry berulang dan meneruskan Retry-After (MJ-190)
    let count429 = 0;
    global.fetch = async () => {
      count429 += 1;
      return {
        ok: false,
        status: 429,
        headers: { get: (k) => (k.toLowerCase() === "retry-after" ? "5" : null) },
      };
    };
    let rateErr = null;
    try {
      await fetchTenrai("/anime?q=test429");
    } catch (err) {
      rateErr = err;
    }
    assert.strictEqual(count429, 1, "HTTP 429 tidak boleh di-retry agar tidak memperparah rate limit");
    assert.strictEqual(rateErr.code, "RATE_LIMITED");
    assert.strictEqual(rateErr.retryAfter, "5");
    console.log("  [PASS] 8. fetchTenrai() memetakan HTTP 429 ke RATE_LIMITED tanpa spam retry");

    // 9. search() menyajikan salinan stale cache (X-Cache: STALE) saat Tenrai 429/down (MJ-190)
    const staleFixture = {
      success: true,
      data: [{ malId: 20, title: "Naruto (Stale)" }],
      pagination: { currentPage: 1, hasNextPage: false, itemsPerPage: 20, totalItems: 1 },
    };
    const origGet = redisConfig.redisClient ? redisConfig.redisClient.get.bind(redisConfig.redisClient) : null;
    const origSet = redisConfig.redisClient ? redisConfig.redisClient.set.bind(redisConfig.redisClient) : null;
    const origIsReady = redisConfig.isRedisReady;

    // Simulasikan klien Redis aktif sementara untuk pengujian controller
    const store = new Map([["catalog:search:anime:naruto:1:20:stale", JSON.stringify(staleFixture)]]);
    if (redisConfig.redisClient) {
      redisConfig.redisClient.get = async (k) => store.get(k) || null;
      redisConfig.redisClient.set = async (k, v) => { store.set(k, v); return "OK"; };
    }

    // Karena isRedisReady memakai closure isConnected pada redis.js, uji langsung jika klien ready atau fallback 429
    if (redisConfig.isRedisReady()) {
      const resStale = createMockRes();
      await search({ query: { type: "anime", q: "Naruto", page: "1", limit: "20" } }, resStale);
      assert.strictEqual(resStale.statusCode, 200);
      assert.strictEqual(resStale.headers["X-Cache"], "STALE");
      assert.strictEqual(resStale.body.data[0].title, "Naruto (Stale)");
      console.log("  [PASS] 9. search() mengembalikan 200 STALE saat Tenrai 429 & cache stale tersedia");
    } else {
      // Saat Redis lokal offline, pastikan error 429 tetap ditangani bersih sebagai 429 + Retry-After (bukan 500)
      const res429 = createMockRes();
      await search({ query: { type: "anime", q: "Naruto", page: "1", limit: "20" } }, res429);
      assert.strictEqual(res429.statusCode, 429);
      assert.strictEqual(res429.headers["Retry-After"], "5");
      assert.strictEqual(res429.body.error.code, "RATE_LIMITED");
      console.log("  [PASS] 9. search() mengembalikan 429 RATE_LIMITED + Retry-After dengan aman tanpa stale cache");
    }

    // 10. search() mengembalikan 504 GATEWAY_TIMEOUT saat upstream timeout & tanpa cache stale (MJ-190)
    global.fetch = async () => {
      const timeoutErr = new Error("Aborted due to timeout");
      timeoutErr.name = "TimeoutError";
      throw timeoutErr;
    };
    if (redisConfig.redisClient && origGet) {
      redisConfig.redisClient.get = async () => null;
    }
    const resTimeout = createMockRes();
    await search({ query: { type: "anime", q: "TimeoutCase", page: "1", limit: "20" } }, resTimeout);
    assert.strictEqual(resTimeout.statusCode, 504);
    assert.strictEqual(resTimeout.body.error.code, "GATEWAY_TIMEOUT");
    console.log("  [PASS] 10. search() memetakan timeout Tenrai menjadi 504 GATEWAY_TIMEOUT");

    if (redisConfig.redisClient && origGet) redisConfig.redisClient.get = origGet;
    if (redisConfig.redisClient && origSet) redisConfig.redisClient.set = origSet;
    void origIsReady;

    console.log("\n[SUCCESS] Semua 10 pengujian unit Catalog Service berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian Catalog Service gagal:", err);
    process.exitCode = 1;
  } finally {
    global.fetch = originalFetch;
    if (originalInternalKey === undefined) delete process.env.INTERNAL_KEY;
    else process.env.INTERNAL_KEY = originalInternalKey;
    if (redisConfig.redisClient && typeof redisConfig.redisClient.disconnect === "function") {
      redisConfig.redisClient.disconnect();
    }
  }
}

runTests();
