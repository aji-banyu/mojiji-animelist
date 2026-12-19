const assert = require("assert");
const { normalizeItem, normalizeList } = require("../src/adapters/catalogAdapter");
const { verifyInternalKey } = require("../src/middlewares/internalAuthMiddleware");
const { fetchTenrai } = require("../src/services/tenraiClient");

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

    console.log("\n[SUCCESS] Semua 7 pengujian unit Catalog Service berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Pengujian Catalog Service gagal:", err);
    process.exitCode = 1;
  } finally {
    global.fetch = originalFetch;
    if (originalInternalKey === undefined) delete process.env.INTERNAL_KEY;
    else process.env.INTERNAL_KEY = originalInternalKey;
  }
}

runTests();
