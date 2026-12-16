const http = require("http");
const assert = require("assert");
const app = require("../src/index");
const pool = require("../src/config/db");

function doRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) { json = data; }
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
  const TEST_PORT = 4199;
  const originalInternalKey = process.env.INTERNAL_KEY;
  const originalQuery = pool.query.bind(pool);
  const TEST_INTERNAL_KEY = originalInternalKey || "test-internal-key-interaction";
  process.env.INTERNAL_KEY = TEST_INTERNAL_KEY;

  // Mock database PostgreSQL in-memory agar unit test terisolasi, tidak menyentuh DB live,
  // dan memverifikasi kueri SQL menargetkan interaction_service.comments sesuai migrasi 006
  const mockDbRows = [];
  let seq = 0;
  pool.query = async (sql, params = []) => {
    assert.ok(
      sql.includes("interaction_service.comments"),
      `Kueri SQL harus menargetkan interaction_service.comments, ditemukan: ${sql}`
    );

    if (sql.includes("DELETE FROM interaction_service.comments")) {
      const [commentId, userId] = params;
      const idx = mockDbRows.findIndex((r) => r.id === commentId && r.userId === userId);
      if (idx === -1) {
        return { rowCount: 0, rows: [] };
      }
      mockDbRows.splice(idx, 1);
      // Simulasikan ON DELETE CASCADE pada balasan
      for (let i = mockDbRows.length - 1; i >= 0; i -= 1) {
        if (mockDbRows[i].parentId === commentId) {
          mockDbRows.splice(i, 1);
        }
      }
      return { rowCount: 1, rows: [{ id: commentId }] };
    }

    if (sql.includes("SELECT COUNT(*)")) {
      if (sql.includes("WHERE user_id = $1")) {
        const [userId] = params;
        const count = mockDbRows.filter((r) => r.userId === userId).length;
        return { rows: [{ total: String(count) }] };
      }
      const [mediaType, malId] = params;
      const count = mockDbRows.filter(
        (r) =>
          r.mediaType === mediaType &&
          r.malId === Number(malId) &&
          (!sql.includes("parent_id IS NULL") || !r.parentId)
      ).length;
      return { rows: [{ total: String(count) }] };
    }

    if (sql.includes("WHERE id = $1")) {
      const [commentId] = params;
      const found = mockDbRows.find((r) => r.id === commentId);
      return { rows: found ? [found] : [] };
    }

    if (sql.includes("WHERE parent_id = ANY")) {
      const [parentIds] = params;
      const idSet = new Set(parentIds || []);
      const replies = mockDbRows
        .filter((r) => r.parentId && idSet.has(r.parentId))
        .sort((a, b) => a._seq - b._seq)
        .map(({ _seq, ...rest }) => rest);
      return { rows: replies };
    }

    if (sql.includes("SELECT") && sql.includes("FROM interaction_service.comments")) {
      if (sql.includes("WHERE user_id = $1")) {
        const [userId, limit, offset] = params;
        const filtered = mockDbRows
          .filter((r) => r.userId === userId)
          .sort((a, b) => b._seq - a._seq);
        const sliced = filtered.slice(offset, offset + limit).map(({ _seq, ...rest }) => rest);
        return { rows: sliced };
      }
      const [mediaType, malId, limit, offset] = params;
      const filtered = mockDbRows
        .filter(
          (r) =>
            r.mediaType === mediaType &&
            r.malId === Number(malId) &&
            (!sql.includes("parent_id IS NULL") || !r.parentId)
        )
        .sort((a, b) => b._seq - a._seq);
      const sliced = filtered.slice(offset, offset + limit).map(({ _seq, ...rest }) => rest);
      return { rows: sliced };
    }

    if (sql.includes("INSERT INTO interaction_service.comments")) {
      assert.ok(
        sql.includes('updated_at AS "updatedAt"'),
        "Kueri INSERT harus mengembalikan kolom updated_at AS updatedAt"
      );
      const [userId, username, mediaType, malId, parentId, content] = params;
      seq += 1;
      const now = new Date(Date.now() + seq * 1000).toISOString();
      const row = {
        _seq: seq,
        id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
        userId,
        username,
        mediaType,
        malId: Number(malId),
        parentId: parentId || null,
        content,
        createdAt: now,
        updatedAt: now,
      };
      mockDbRows.push(row);
      const { _seq, ...publicRow } = row;
      return { rows: [publicRow] };
    }

    throw new Error(`Kueri SQL tidak dikenali oleh mock test: ${sql}`);
  };

  const server = app.listen(TEST_PORT, async () => {
    console.log(`\n[TEST] Memulai pengujian unit & integrasi Interaction Service (: ${TEST_PORT})...`);

    try {
      // 1. Health Check
      const r1 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/health", method: "GET" });
      assert.strictEqual(r1.status, 200, "Health check status harus 200");
      assert.strictEqual(r1.body.status, "ok", "Status body harus 'ok'");
      console.log("  [PASS] 1. GET /health -> 200 OK");

      // 2. GET Komentar saat belum ada data (Publik tanpa auth/internal key -> 200 OK)
      const r2 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments/anime/9999", method: "GET" });
      assert.strictEqual(r2.status, 200, "Status harus 200");
      assert.strictEqual(r2.body.success, true);
      assert.strictEqual(Array.isArray(r2.body.data.comments), true);
      assert.strictEqual(r2.body.data.pagination.total, 0);
      console.log("  [PASS] 2. GET /api/comments/anime/9999 (Komentar Kosong) -> 200 OK (Empty list & pagination)");

      // 3. GET Komentar dengan mediaType tidak valid
      const r3 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments/novel/20", method: "GET" });
      assert.strictEqual(r3.status, 400, "Status harus 400 jika mediaType bukan anime/manga");
      assert.strictEqual(r3.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 3. GET /api/comments/novel/20 (Invalid mediaType) -> 400 VALIDATION_ERROR");

      // 4. GET Komentar dengan malId tidak valid (negatif)
      const r4 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments/anime/-10", method: "GET" });
      assert.strictEqual(r4.status, 400, "Status harus 400 jika malId negatif");
      assert.strictEqual(r4.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 4. GET /api/comments/anime/-10 (Negative malId) -> 400 VALIDATION_ERROR");

      // 5. POST Komentar Tanpa x-internal-key Valid (403 FORBIDDEN - Anti-Spoofing)
      const r5 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": "spoofed-user",
            "x-internal-key": "kunci-palsu",
          },
        },
        { content: "Percobaan spoofing internal" }
      );
      assert.strictEqual(r5.status, 403, "Harus mengembalikan 403 jika x-internal-key tidak valid");
      assert.strictEqual(r5.body.error.code, "FORBIDDEN");
      console.log("  [PASS] 5. POST /api/comments/anime/20 (Invalid x-internal-key) -> 403 FORBIDDEN");

      // 6. POST Komentar Tanpa Login (401 UNAUTHORIZED)
      const r6 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
          },
        },
        { content: "Komentar tanpa login" }
      );
      assert.strictEqual(r6.status, 401, "Harus mengembalikan 401 jika header auth tidak ada");
      assert.strictEqual(r6.body.error.code, "UNAUTHORIZED");
      console.log("  [PASS] 6. POST /api/comments/anime/20 (Tanpa Auth) -> 401 UNAUTHORIZED");

      // 7. POST Komentar Whitespace Only (400 VALIDATION_ERROR)
      const r7 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-1",
            "x-user-name": "syafii",
          },
        },
        { content: "       " }
      );
      assert.strictEqual(r7.status, 400, "Harus mengembalikan 400 jika konten hanya spasi");
      assert.strictEqual(r7.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 7. POST /api/comments/anime/20 (Whitespace only) -> 400 VALIDATION_ERROR");

      // 8. POST Komentar > 500 Karakter (400 VALIDATION_ERROR)
      const r8 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-1",
            "x-user-name": "syafii",
          },
        },
        { content: "x".repeat(501) }
      );
      assert.strictEqual(r8.status, 400, "Harus mengembalikan 400 jika konten > 500 karakter");
      assert.strictEqual(r8.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 8. POST /api/comments/anime/20 (Content > 500 chars) -> 400 VALIDATION_ERROR");

      // 9. POST Komentar Berhasil via Path Params (201 Created)
      const r9 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-101",
            "x-user-name": "syafii_dev",
          },
        },
        { content: "Pertarungan Naruto vs Sasuke di Lembah Akhir bener-bener legendaris!" }
      );
      assert.strictEqual(r9.status, 201, "Status harus 201 Created");
      assert.strictEqual(r9.body.success, true);
      assert.strictEqual(r9.body.data.mediaType, "anime");
      assert.strictEqual(r9.body.data.malId, 20);
      assert.strictEqual(r9.body.data.content, "Pertarungan Naruto vs Sasuke di Lembah Akhir bener-bener legendaris!");
      console.log("  [PASS] 9. POST /api/comments/anime/20 (Valid & Auth) -> 201 Created (ID:", r9.body.data.id, ")");

      // 10. POST Komentar Berhasil via Body Alias (/api/interaction/comments - Kontrak Frontend/QA)
      const r10 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/interaction/comments",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-102",
            "x-user-name": "dika_fe",
          },
        },
        { mediaType: "anime", malId: 20, content: "Komentar via alias endpoint Frontend!" }
      );
      assert.strictEqual(r10.status, 201, "Status harus 201 Created untuk POST /api/interaction/comments");
      assert.strictEqual(r10.body.success, true);
      assert.strictEqual(r10.body.data.mediaType, "anime");
      assert.strictEqual(r10.body.data.malId, 20);
      console.log("  [PASS] 10. POST /api/interaction/comments (Body mediaType & malId) -> 201 Created");

      // 11. GET Komentar Setelah Ditambahkan (Harus menemukan komentar yang baru dibuat)
      const r11 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments/anime/20", method: "GET" });
      assert.strictEqual(r11.status, 200, "Status harus 200");
      assert.strictEqual(r11.body.success, true);
      assert.ok(r11.body.data.comments.length >= 2, "Harus ada minimal 2 komentar");
      console.log("  [PASS] 11. GET /api/comments/anime/20 (Baca Komentar Publik) -> 200 OK (Total:", r11.body.data.pagination.total, ")");

      // 12. GET Komentar via Query String (?type=anime&malId=20)
      const r12 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments?type=anime&malId=20", method: "GET" });
      assert.strictEqual(r12.status, 200, "Status harus 200 via query string");
      assert.strictEqual(r12.body.success, true);
      console.log("  [PASS] 12. GET /api/comments?type=anime&malId=20 (Query String) -> 200 OK");

      // 13. GET Komentar dengan Paginasi (?page=1&limit=1)
      const r13 = await doRequest({ hostname: "localhost", port: TEST_PORT, path: "/api/comments/anime/20?page=1&limit=1", method: "GET" });
      assert.strictEqual(r13.status, 200, "Status harus 200");
      assert.strictEqual(r13.body.data.pagination.limit, 1);
      assert.strictEqual(r13.body.data.comments.length, 1);
      console.log("  [PASS] 13. GET /api/comments/anime/20?page=1&limit=1 (Paginasi) -> 200 OK (Limit 1 terpenuhi)");

      // 14. Rate Limiting (Maksimal 5 komentar per menit per user)
      const spamId = "spammer-" + Date.now();
      let rateLimitBlocked = false;
      for (let i = 1; i <= 6; i++) {
        const rSpam = await doRequest(
          {
            hostname: "localhost",
            port: TEST_PORT,
            path: "/api/comments/anime/20",
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-internal-key": TEST_INTERNAL_KEY,
              "x-user-id": spamId,
              "x-user-name": "spammer",
            },
          },
          { content: "Spam ke-" + i }
        );

        if (i === 6) {
          assert.strictEqual(rSpam.status, 429, "Request ke-6 harus di-rate limit (429)");
          assert.strictEqual(rSpam.body.error.code, "RATE_LIMITED");
          rateLimitBlocked = true;
        }
      }
      assert.strictEqual(rateLimitBlocked, true);
      console.log("  [PASS] 14. Anti-Spam Rate Limiter (Request ke-6) -> 429 RATE_LIMITED");

      // 15. DELETE Komentar dengan ID bukan UUID (400 VALIDATION_ERROR)
      const r15 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/comments/bukan-uuid-valid",
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": "user-uuid-101",
        },
      });
      assert.strictEqual(r15.status, 400, "ID bukan UUID harus 400");
      assert.strictEqual(r15.body.error.code, "VALIDATION_ERROR");
      console.log("  [PASS] 15. DELETE /api/comments/bukan-uuid-valid -> 400 VALIDATION_ERROR");

      // 16. DELETE Komentar Tanpa x-internal-key Valid (403 FORBIDDEN)
      const createdId = r9.body.data.id;
      const r16 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/comments/${createdId}`,
        method: "DELETE",
        headers: {
          "x-internal-key": "kunci-salah",
          "x-user-id": "user-uuid-101",
        },
      });
      assert.strictEqual(r16.status, 403, "DELETE tanpa x-internal-key valid harus 403");
      assert.strictEqual(r16.body.error.code, "FORBIDDEN");
      console.log("  [PASS] 16. DELETE /api/comments/:id (Invalid x-internal-key) -> 403 FORBIDDEN");

      // 17. DELETE Komentar Milik User Lain (Strict Ownership -> 404 NOT_FOUND)
      const r17 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/comments/${createdId}`,
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": "user-lain-999",
        },
      });
      assert.strictEqual(r17.status, 404, "Menghapus komentar milik user lain harus 404 NOT_FOUND");
      assert.strictEqual(r17.body.error.code, "NOT_FOUND");
      console.log("  [PASS] 17. DELETE /api/comments/:id (Bukan pemilik) -> 404 NOT_FOUND");

      // 18. DELETE Komentar Milik Sendiri (204 No Content) & Verifikasi Terhapus
      const r18 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/comments/${createdId}`,
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": "user-uuid-101",
        },
      });
      assert.strictEqual(r18.status, 204, "Menghapus komentar milik sendiri harus 204 No Content");
      assert.strictEqual(r18.body, "", "Response body 204 harus kosong");

      const r18Check = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: `/api/interaction/comments/${createdId}`,
        method: "DELETE",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": "user-uuid-101",
        },
      });
      assert.strictEqual(r18Check.status, 404, "Komentar yang sudah dihapus harus 404 saat dihapus ulang");
      console.log("  [PASS] 18. DELETE /api/comments/:id (Pemilik sah) -> 204 No Content & terverifikasi terhapus");

      // 19. GET /api/comments/me Tanpa Login (401 UNAUTHORIZED)
      const r19 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/comments/me",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
        },
      });
      assert.strictEqual(r19.status, 401, "GET /api/comments/me tanpa auth harus 401");
      console.log("  [PASS] 19. GET /api/comments/me (Tanpa Auth) -> 401 UNAUTHORIZED");

      // 20. GET /api/comments/me Mengembalikan Hanya Komentar Milik User Login
      const r20 = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/comments/me?page=1&limit=10",
        method: "GET",
        headers: {
          "x-internal-key": TEST_INTERNAL_KEY,
          "x-user-id": "user-uuid-102",
          "x-user-name": "dika_fe",
        },
      });
      assert.strictEqual(r20.status, 200, "GET /api/comments/me dengan auth sah harus 200");
      assert.strictEqual(r20.body.success, true);
      assert.strictEqual(r20.body.data.comments.length, 1);
      assert.strictEqual(r20.body.data.comments[0].userId, "user-uuid-102");
      console.log("  [PASS] 20. GET /api/comments/me -> 200 OK (Terisolasi per user_id)");

      // 21. POST Balasan Komentar ke parentId valid (201 Created) & tampil dalam replies[]
      const parentCommentId = r10.body.data.id;
      const r21 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-103",
            "x-user-name": "aji_dev",
          },
        },
        { content: "Setuju banget sama pendapatnya!", parentId: parentCommentId }
      );
      assert.strictEqual(r21.status, 201, "POST balasan komentar harus 201 Created");
      assert.strictEqual(r21.body.data.parentId, parentCommentId);

      const r21List = await doRequest({
        hostname: "localhost",
        port: TEST_PORT,
        path: "/api/comments/anime/20",
        method: "GET",
      });
      const parentInList = r21List.body.data.comments.find((c) => c.id === parentCommentId);
      assert.ok(parentInList, "Komentar induk harus ada dalam respons GET");
      assert.strictEqual(parentInList.replies.length, 1, "Balasan harus masuk dalam array replies[] induk");
      assert.strictEqual(parentInList.replies[0].content, "Setuju banget sama pendapatnya!");
      console.log("  [PASS] 21. POST balasan komentar (parentId) -> 201 Created & terkelompok di replies[]");

      // 22. POST Balasan dengan parentId tidak ditemukan -> 404 NOT_FOUND
      const r22 = await doRequest(
        {
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/20",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-internal-key": TEST_INTERNAL_KEY,
            "x-user-id": "user-uuid-103",
            "x-user-name": "aji_dev",
          },
        },
        {
          content: "Membalas komentar hantu",
          parentId: "99999999-9999-4999-8999-999999999999",
        }
      );
      assert.strictEqual(r22.status, 404, "parentId tidak ditemukan harus 404 NOT_FOUND");
      console.log("  [PASS] 22. POST balasan dengan parentId fiktif -> 404 NOT_FOUND");

      // 23. Enrich avatarUrl & displayName dari User Service saat userId valid
      const originalFetch = global.fetch;
      const realUserUuid = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      global.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            profiles: {
              [realUserUuid]: {
                id: realUserUuid,
                username: "akunglobal",
                displayName: "Akun Global",
                avatarUrl: "/api/users/media/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
              },
            },
          },
        }),
      });
      try {
        const r23Post = await doRequest(
          {
            hostname: "localhost",
            port: TEST_PORT,
            path: "/api/comments/anime/77",
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-internal-key": TEST_INTERNAL_KEY,
              "x-user-id": realUserUuid,
              "x-user-name": "akunglobal",
            },
          },
          { content: "Tes avatar global!" }
        );
        assert.strictEqual(r23Post.status, 201);
        assert.strictEqual(
          r23Post.body.data.avatarUrl,
          "/api/users/media/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
        );

        const r23Get = await doRequest({
          hostname: "localhost",
          port: TEST_PORT,
          path: "/api/comments/anime/77",
          method: "GET",
        });
        assert.strictEqual(r23Get.status, 200);
        assert.strictEqual(r23Get.body.data.comments[0].displayName, "Akun Global");
        assert.strictEqual(
          r23Get.body.data.comments[0].avatarUrl,
          "/api/users/media/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
        );
        console.log("  [PASS] 23. Komentar & balasan memperkaya avatarUrl + displayName semua akun");
      } finally {
        global.fetch = originalFetch;
      }

      console.log("\n[SUCCESS] Semua 23 skenario pengujian unit & integrasi Interaction Service berhasil 100%!\n");
    } catch (err) {
      console.error("\n[FAIL] Pengujian gagal:", err.message);
      process.exitCode = 1;
    } finally {
      pool.query = originalQuery;
      if (originalInternalKey === undefined) {
        delete process.env.INTERNAL_KEY;
      } else {
        process.env.INTERNAL_KEY = originalInternalKey;
      }
      server.close();
      await pool.end().catch(() => {});
    }
  });
}

runTests();
