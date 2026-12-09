const http = require("http");
const https = require("https");
const crypto = require("crypto");
const assert = require("assert");
const webpush = require("web-push");
const app = require("../src/index");
const pool = require("../src/config/db");
const { startReminderScheduler, buildReminderPayload } = require("../src/workers/reminderWorker");

function doRequest(port, method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body !== null ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (payload !== null) {
      reqHeaders["Content-Type"] = "application/json";
      reqHeaders["Content-Length"] = Buffer.byteLength(payload);
    }

    const req = http.request(
      { hostname: "127.0.0.1", port, path, method, headers: reqHeaders },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          let parsed = null;
          try {
            parsed = raw ? JSON.parse(raw) : null;
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );

    req.on("error", reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

function generateClientPushKeys() {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    p256dh: ecdh.getPublicKey().toString("base64url"),
    auth: crypto.randomBytes(16).toString("base64url"),
  };
}

async function runE2ETests() {
  const SERVICE_PORT = 4196;
  const PUSH_SERVER_PORT = 4197;
  const INTERNAL_KEY = "e2e-reminder-internal-key";
  const USER_A = "11111111-1111-4111-8111-111111111111";
  const USER_B = "22222222-2222-4222-8222-222222222222";

  const originalEnv = {
    INTERNAL_KEY: process.env.INTERNAL_KEY,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
  };
  const originalQuery = pool.query.bind(pool);

  // 1. Buat pasangan kunci VAPID riil (ES256 P-256) untuk menguji enkripsi & penandatanganan web-push asli
  const vapidKeys = webpush.generateVAPIDKeys();
  process.env.INTERNAL_KEY = INTERNAL_KEY;
  process.env.VAPID_PUBLIC_KEY = vapidKeys.publicKey;
  process.env.VAPID_PRIVATE_KEY = vapidKeys.privateKey;
  process.env.VAPID_SUBJECT = "mailto:e2e@mojiji.web.id";

  // 2. Mock Push Service HTTP server untuk memverifikasi pengiriman Web Push riil (201, 410, 404)
  const receivedPushes = [];
  const pushServer = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const rawBody = Buffer.concat(chunks);
      receivedPushes.push({
        url: req.url,
        method: req.method,
        authorization: req.headers.authorization || "",
        contentEncoding: req.headers["content-encoding"] || "",
        ttl: req.headers.ttl || "",
        bodyLength: rawBody.length,
      });

      if (req.url === "/push/valid") {
        res.writeHead(201, { "Content-Type": "text/plain" });
        res.end("Created");
        return;
      }
      if (req.url === "/push/expired-410") {
        res.writeHead(410, { "Content-Type": "text/plain" });
        res.end("Gone");
        return;
      }
      if (req.url === "/push/expired-404") {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        return;
      }

      res.writeHead(500);
      res.end("Unexpected push route");
    });
  });

  // 3. In-memory DB stub yang meniru seluruh kueri SQL notification_service
  const subscriptions = new Map();
  const reminders = [];
  let seq = 0;

  pool.query = async (sql, params = []) => {
    if (sql.includes("INSERT INTO notification_service.push_subscriptions")) {
      const [userId, endpoint, p256dh, auth] = params;
      const existing = subscriptions.get(endpoint);
      if (existing) {
        existing.user_id = userId;
        existing.p256dh = p256dh;
        existing.auth = auth;
        return {
          rows: [{ id: existing.id, userId, endpoint, createdAt: existing.created_at }],
        };
      }
      seq += 1;
      const row = {
        id: `aaaa0000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
        user_id: userId,
        endpoint,
        p256dh,
        auth,
        created_at: new Date().toISOString(),
      };
      subscriptions.set(endpoint, row);
      return {
        rows: [{ id: row.id, userId: row.user_id, endpoint: row.endpoint, createdAt: row.created_at }],
      };
    }

    if (sql.includes("DELETE FROM notification_service.push_subscriptions")) {
      const [subId] = params;
      let removed = 0;
      for (const [ep, sub] of subscriptions.entries()) {
        if (sub.id === subId) {
          subscriptions.delete(ep);
          removed += 1;
        }
      }
      return { rowCount: removed, rows: [] };
    }

    if (sql.includes("SELECT") && sql.includes("FROM notification_service.push_subscriptions")) {
      const [userId] = params;
      const rows = Array.from(subscriptions.values()).filter((s) => s.user_id === userId);
      return { rows };
    }

    if (sql.includes("INSERT INTO notification_service.reminders")) {
      const [userId, mediaType, malId, title, message, remindAt] = params;
      seq += 1;
      const nowIso = new Date().toISOString();
      const row = {
        id: `bbbb0000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
        user_id: userId,
        media_type: mediaType,
        mal_id: malId,
        title,
        message,
        remind_at: remindAt,
        status: "pending",
        sent_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      reminders.push(row);
      return {
        rows: [
          {
            id: row.id,
            userId: row.user_id,
            mediaType: row.media_type,
            malId: row.mal_id,
            title: row.title,
            message: row.message,
            remindAt: row.remind_at,
            status: row.status,
            sentAt: row.sent_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          },
        ],
      };
    }

    if (sql.includes("DELETE FROM notification_service.reminders")) {
      const [reminderId, userId] = params;
      const idx = reminders.findIndex((r) => r.id === reminderId && r.user_id === userId);
      if (idx === -1) return { rowCount: 0, rows: [] };
      const [removed] = reminders.splice(idx, 1);
      return { rowCount: 1, rows: [{ id: removed.id }] };
    }

    if (sql.includes("UPDATE notification_service.reminders SET status = 'sent'")) {
      const [reminderId] = params;
      const target = reminders.find((r) => r.id === reminderId);
      if (target) {
        target.status = "sent";
        target.sent_at = new Date().toISOString();
        target.updated_at = target.sent_at;
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }

    if (sql.includes("UPDATE notification_service.reminders SET status = 'failed'")) {
      const [reminderId] = params;
      const target = reminders.find((r) => r.id === reminderId);
      if (target) {
        target.status = "failed";
        target.updated_at = new Date().toISOString();
      }
      return { rowCount: target ? 1 : 0, rows: [] };
    }

    if (sql.includes("WHERE status = 'pending' AND remind_at <= now()")) {
      const [limit] = params;
      const now = Date.now();
      const due = reminders
        .filter((r) => r.status === "pending" && Date.parse(r.remind_at) <= now)
        .sort((a, b) => Date.parse(a.remind_at) - Date.parse(b.remind_at))
        .slice(0, limit);
      return { rows: due };
    }

    if (sql.includes("SELECT") && sql.includes("FROM notification_service.reminders")) {
      const [userId, statusFilter] = params;
      const rows = reminders
        .filter((r) => r.user_id === userId && (!statusFilter || r.status === statusFilter))
        .map((r) => ({
          id: r.id,
          userId: r.user_id,
          mediaType: r.media_type,
          malId: r.mal_id,
          title: r.title,
          message: r.message,
          remindAt: r.remind_at,
          status: r.status,
          sentAt: r.sent_at,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        }));
      return { rows };
    }

    throw new Error(`Unexpected SQL in E2E test: ${sql}`);
  };

  await new Promise((resolve) => pushServer.listen(PUSH_SERVER_PORT, "127.0.0.1", resolve));
  const serviceServer = await new Promise((resolve) => {
    const s = app.listen(SERVICE_PORT, "127.0.0.1", () => resolve(s));
  });

  // Arahkan request HTTPS dari pustaka web-push menuju host uji 'push.mojiji.test' ke mock push server lokal
  const originalHttpsRequest = https.request;
  https.request = function patchedHttpsRequest(options, cb) {
    const host =
      typeof options === "string"
        ? new URL(options).hostname
        : options.hostname || options.host;
    if (host === "push.mojiji.test") {
      const targetOpts =
        typeof options === "string"
          ? (() => {
              const u = new URL(options);
              return { hostname: "127.0.0.1", port: PUSH_SERVER_PORT, path: u.pathname + u.search };
            })()
          : {
              ...options,
              protocol: "http:",
              hostname: "127.0.0.1",
              host: "127.0.0.1",
              port: PUSH_SERVER_PORT,
            };
      return http.request(targetOpts, cb);
    }
    return originalHttpsRequest.call(https, options, cb);
  };

  let scheduler = null;
  console.log(`\n[E2E TEST] Memulai uji alur Reminder ujung ke ujung (MJ-154)...`);

  try {
    const authHeadersA = {
      "x-internal-key": INTERNAL_KEY,
      "x-user-id": USER_A,
      "x-user-name": "user_e2e_a",
    };
    const authHeadersB = {
      "x-internal-key": INTERNAL_KEY,
      "x-user-id": USER_B,
      "x-user-name": "user_e2e_b",
    };

    // 1. Ambil VAPID Public Key (validasi 65-byte uncompressed P-256 key)
    const pkRes = await doRequest(SERVICE_PORT, "GET", "/api/notifications/public-key");
    assert.strictEqual(pkRes.status, 200);
    assert.strictEqual(pkRes.body.data.publicKey, vapidKeys.publicKey);
    const pkBytes = Buffer.from(pkRes.body.data.publicKey, "base64url");
    assert.strictEqual(pkBytes.length, 65, "VAPID public key harus 65 byte");
    assert.strictEqual(pkBytes[0], 0x04, "VAPID public key harus berawalan 0x04 (uncompressed P-256)");
    console.log("  [PASS] 1. GET /api/notifications/public-key -> VAPID P-256 valid (65 byte)");

    // 2. Daftarkan 1 perangkat valid + 1 perangkat kedaluwarsa (410 Gone) untuk User A
    const validKeys = generateClientPushKeys();
    const expiredKeys = generateClientPushKeys();
    const subValidRes = await doRequest(
      SERVICE_PORT,
      "POST",
      "/api/notifications/subscriptions",
      authHeadersA,
      {
        endpoint: "https://push.mojiji.test/push/valid",
        keys: validKeys,
      }
    );
    assert.strictEqual(subValidRes.status, 201);

    const subExpiredRes = await doRequest(
      SERVICE_PORT,
      "POST",
      "/api/notifications/subscriptions",
      authHeadersA,
      {
        endpoint: "https://push.mojiji.test/push/expired-410",
        keys: expiredKeys,
      }
    );
    assert.strictEqual(subExpiredRes.status, 201);
    assert.strictEqual(subscriptions.size, 2);
    console.log("  [PASS] 2. POST /api/notifications/subscriptions -> 2 perangkat User A terdaftar");

    // 3. Jadwalkan pengingat +1 menit untuk User A dan User B (User B tanpa subscription = izin ditolak/belum aktif)
    const remindAtFuture = new Date(Date.now() + 65 * 1000).toISOString();
    const createA = await doRequest(
      SERVICE_PORT,
      "POST",
      "/api/notifications/reminders",
      authHeadersA,
      {
        mediaType: "anime",
        malId: 20,
        title: "Naruto Shippuden",
        remindAt: remindAtFuture,
        message: "Lanjut episode 500!",
      }
    );
    assert.strictEqual(createA.status, 201);
    assert.strictEqual(createA.body.data.status, "pending");

    const createB = await doRequest(
      SERVICE_PORT,
      "POST",
      "/api/notifications/reminders",
      authHeadersB,
      {
        mediaType: "manga",
        malId: 13,
        title: "One Piece",
        remindAt: remindAtFuture,
      }
    );
    assert.strictEqual(createB.status, 201);
    assert.strictEqual(createB.body.data.message, null);
    console.log("  [PASS] 3. POST /api/notifications/reminders -> User A & User B terjadwal (pending)");

    // 4. Pastikan payload Service Worker sesuai ekspektasi apps/web/public/sw.js
    const swPayload = buildReminderPayload(reminders[0]);
    assert.strictEqual(swPayload.title, "Pengingat MOJIJI: Naruto Shippuden");
    assert.strictEqual(swPayload.body, "Lanjut episode 500!");
    assert.strictEqual(swPayload.url, "/detail?type=anime&id=20");
    assert.strictEqual(swPayload.reminderId, createA.body.data.id);
    console.log("  [PASS] 4. Payload Web Push sesuai format parser apps/web/public/sw.js");

    // 5. Simulasikan waktu tiba (remind_at <= now()) lalu jalankan scheduler riil
    reminders[0].remind_at = new Date(Date.now() - 2000).toISOString();
    reminders[1].remind_at = new Date(Date.now() - 1000).toISOString();

    scheduler = startReminderScheduler(60000);
    await scheduler.runNow();

    // Verifikasi HTTP Web Push asli (VAPID Authorization + aes128gcm encrypted body) diterima oleh Mock Push Server
    const validPush = receivedPushes.find((p) => p.url === "/push/valid");
    const expiredPush = receivedPushes.find((p) => p.url === "/push/expired-410");
    assert.ok(validPush, "Push ke endpoint valid harus terkirim via web-push riil");
    assert.ok(
      validPush.authorization.toLowerCase().includes("vapid"),
      "Header Authorization harus memuat tanda tangan VAPID"
    );
    assert.strictEqual(validPush.contentEncoding, "aes128gcm", "Payload push harus terenkripsi aes128gcm");
    assert.ok(validPush.bodyLength > 0, "Payload terenkripsi tidak boleh kosong");
    assert.ok(expiredPush, "Push ke endpoint 410 harus dicoba sebelum dibersihkan");

    // Verifikasi auto-cleanup subscription 410 Gone
    assert.strictEqual(subscriptions.size, 1, "Subscription 410 Gone harus terhapus otomatis");
    assert.ok(
      subscriptions.has("https://push.mojiji.test/push/valid"),
      "Subscription valid harus tetap dipertahankan"
    );
    console.log(
      "  [PASS] 5. Scheduler kirim Web Push terenkripsi (aes128gcm + VAPID) & hapus otomatis endpoint 410"
    );

    // 6. Verifikasi status User A berubah 'sent' (dengan sentAt) dan User B berubah 'failed' (tanpa subscription)
    const sentA = await doRequest(
      SERVICE_PORT,
      "GET",
      "/api/notifications/reminders?status=sent",
      authHeadersA
    );
    assert.strictEqual(sentA.status, 200);
    assert.strictEqual(sentA.body.data.length, 1);
    assert.strictEqual(sentA.body.data[0].status, "sent");
    assert.ok(sentA.body.data[0].sentAt, "sentAt harus terisi saat status = 'sent'");

    const failedB = await doRequest(
      SERVICE_PORT,
      "GET",
      "/api/notifications/reminders?status=failed",
      authHeadersB
    );
    assert.strictEqual(failedB.status, 200);
    assert.strictEqual(failedB.body.data.length, 1);
    assert.strictEqual(failedB.body.data[0].status, "failed");
    assert.strictEqual(failedB.body.data[0].sentAt, null);
    console.log(
      "  [PASS] 6. Transisi status terverifikasi: User A -> 'sent' (+sentAt), User B (tanpa izin/sub) -> 'failed'"
    );

    // 7. Skenario semua subscription kedaluwarsa (404 Not Found): hapus otomatis & status 'failed'
    subscriptions.clear();
    const expired404Keys = generateClientPushKeys();
    await doRequest(SERVICE_PORT, "POST", "/api/notifications/subscriptions", authHeadersB, {
      endpoint: "https://push.mojiji.test/push/expired-404",
      keys: expired404Keys,
    });
    const createB2 = await doRequest(
      SERVICE_PORT,
      "POST",
      "/api/notifications/reminders",
      authHeadersB,
      {
        mediaType: "anime",
        malId: 1,
        title: "Cowboy Bebop",
        remindAt: new Date(Date.now() + 65 * 1000).toISOString(),
      }
    );
    assert.strictEqual(createB2.status, 201);
    const remB2 = reminders.find((r) => r.id === createB2.body.data.id);
    remB2.remind_at = new Date(Date.now() - 1000).toISOString();

    await scheduler.runNow();
    assert.strictEqual(subscriptions.size, 0, "Subscription 404 harus terhapus otomatis");
    assert.strictEqual(remB2.status, "failed", "Reminder tanpa pengiriman berhasil harus berstatus 'failed'");
    console.log(
      "  [PASS] 7. Endpoint 404 Not Found terhapus otomatis & reminder berstatus 'failed'"
    );

    console.log("\n[SUCCESS] Semua 7 skenario E2E Reminder & Web Push (MJ-154) berhasil 100%!\n");
  } catch (err) {
    console.error("\n[FAIL] Uji E2E Reminder gagal:", err);
    process.exitCode = 1;
  } finally {
    https.request = originalHttpsRequest;
    if (scheduler) scheduler.stop();
    pool.query = originalQuery;
    for (const [key, val] of Object.entries(originalEnv)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
    await new Promise((resolve) => serviceServer.close(resolve));
    await new Promise((resolve) => pushServer.close(resolve));
  }
}

runE2ETests();
