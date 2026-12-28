---
title: "Technical Review Kode Backend Lintas Service (MJ-153)"
sidebar_position: 5
tags: [backend, architecture, technical-review, security, microservices, sprint-2, docusaurus]
---

# Technical Review Kode Backend Lintas Service (MJ-153)

* **Tiket:** `MJ-153` — Technical Review Kode Backend Lintas Service (diperbarui pasca hardening `MJ-171`, `MJ-172`, `MJ-173`, `MJ-189`, & `MJ-190`)
* **PIC / Role:** Syafii (Backend)
* **Tanggal Review:** 9 Desember 2026 *(Pembaruan terakhir: 20 Desember 2026)*
* **Prasyarat:** `MJ-137` (Pengiriman notifikasi terjadwal — Done)
* **Cakupan Audit:** Seluruh 6 layanan backend pada monorepo `services/`:
  1. `api-gateway` (`:4000`)
  2. `user-service` (`:4001`)
  3. `catalog-service` (`:4002`)
  4. `tracker-service` (`:4003`)
  5. `interaction-service` (`:4004`)
  6. `notification-service` (`:4005`)

---

## 1. Matriks Hasil Audit Lintas Service

| Aspek Pemeriksaan | `api-gateway` | `user-service` | `catalog-service` | `tracker-service` | `interaction-service` | `notification-service` | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Validasi Input (Zod & JSON Guard)** | N/A (Proxy) | Lulus (`authValidator`) | Lulus (`searchSchema`, `detailSchema`) | Lulus (`trackerValidator`) | Lulus (`commentValidator` + XSS escape) | Lulus (`notificationValidator` + `+1m` lead time) | **LULUS** |
| **Format Error Seragam (`details: []`)** | Diperbaiki (`authMiddleware`) | Diperbaiki (`authMiddleware`) | Diperbaiki (`internalAuthMiddleware`) | Lulus | Lulus | Lulus | **LULUS** |
| **Tanpa Bocoran `stack` / `password_hash`** | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | **LULUS** |
| **Query SQL Berparameter (`$1..$N`)** | N/A | Lulus (100%) | N/A | Lulus (100%) | Lulus (100%) | Lulus (100%) | **LULUS** |
| **Larangan Runtime DDL di Kode** | N/A | 0 temuan | N/A | 0 temuan | 0 temuan | 0 temuan | **LULUS** |
| **Pool Koneksi DB (`max: 3`)** | N/A | `max: 3` | N/A (Redis) | `max: 3` | `max: 3` | `max: 3` | **LULUS** |
| **Graceful Shutdown (`SIGTERM`/`SIGINT`)** | Diperbaiki (`server.close`) | Lulus (`server` + `pool.end`) | Diperbaiki (`server` + `redisClient.quit`) | Lulus (`server` + `pool.end`) | Lulus (`server` + `pool.end`) | Lulus (`worker.stop` + `server` + `pool.end`) | **LULUS** |
| **Secret Hygiene (0 Hardcoded Secret)** | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | **LULUS** |
| **Anti-Spoofing & `x-internal-key`** | Diperbaiki (`requireAuthForMutations` + alias singular) | Lulus (`JWT` / fail-closed `INTERNAL_KEY`) | Lulus (`/internal/catalog/*`, fail-closed) | Lulus (`verifyInternalAccess`, fail-closed) | Lulus (`verifyInternalAccess`, fail-closed) | Lulus (`verifyInternalAccess`, fail-closed) | **LULUS** |
| **Hardening Header (`x-powered-by` off)** | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | **LULUS** |

---

## 2. Verifikasi Khusus Kepatuhan Arsitektur Backend

1. **Batas Pool Koneksi VPS & Supabase (`max: 3` per service):**
   * Keempat service ber-database (`user-service`, `tracker-service`, `interaction-service`, `notification-service`) mengonfigurasi `new Pool({ connectionString, max: 3 })` di `src/config/db.js`. Total puncak koneksi dari seluruh stack adalah **12 koneksi**, aman di bawah batas Session Pooler Supabase (15 koneksi).
2. **Isolasi Kepemilikan Data (*Strict Ownership Enforcement*):**
   * `api-gateway` membersihkan header eksternal (`x-user-id`, `x-user-name`, `x-user-email`, `x-internal-key`) pada `sanitizeHeaders` dan `proxyReq` sebelum menyuntikkan identitas terverifikasi dari JWT.
   * `tracker-service`, `interaction-service`, dan `notification-service` seluruhnya membaca identitas pengguna dari `x-user-id` (mengabaikan `userId` dari request body) dan menegakkan klausa `WHERE id = $1 AND user_id = $2` pada operasi mutasi/hapus.
3. **Batas Permintaan Tenrai API & Resilience Cache (`catalog-service`):**
   * `services/catalog-service/src/services/tenraiClient.js` menerapkan `RateLimitedQueue(4)` (maksimal **4 permintaan/detik**) dengan `AbortSignal.timeout(8000)`.
   * `services/catalog-service/src/services/cacheService.js` menyimpan TTL aktif (1 jam pencarian, 24 jam detail) serta salinan *stale fallback* (7 hari) dengan `X-Cache: HIT | MISS | STALE` jika upstream bermasalah.
4. **Rate Limiting Anti-Abuse:**
   * `user-service`: `loginLimiter` membatasi maksimal 15 percobaan login per IP per 15 menit (`429 RATE_LIMITED`).
   * `interaction-service`: `commentRateLimiter` membatasi maksimal 5 komentar per pengguna per menit (`429 RATE_LIMITED`) dengan pembersihan berkala `.unref()`.
5. **Keamanan Cookie Sesi (`user-service`):**
   * Cookie `mojiji_session` diset dengan `httpOnly: true`, `secure: true` pada `staging`/`production`, `sameSite: "lax"`, `maxAge: 7d`, dan dihapus menggunakan opsi identik saat `POST /api/auth/logout`.
6. **Ketahanan Background Scheduler (`notification-service`):**
   * `reminderWorker.js` menggunakan *overlap lock* (`isRunning`), interval polling 60 detik dengan `LIMIT 50`, pembersihan otomatis subscription kedaluwarsa (`404`/`410`), dan tidak crash saat kredensial VAPID belum diset.

---

## 3. Temuan Penting yang Diperbaiki pada PR Ini (`MJ-153`)

Seluruh temuan penting berikut telah langsung diperbaiki tanpa mengubah kontrak API (*non-breaking*):

| ID | Service & Berkas | Temuan Review | Perbaikan yang Diterapkan |
| :---: | :--- | :--- | :--- |
| **TR-01** | `api-gateway` (`src/index.js`) | Belum menangani sinyal `SIGTERM`/`SIGINT` (*graceful shutdown*), sehingga permintaan proxy yang sedang berjalan bisa terputus mendadak saat container di-restart/deploy ulang. | Menambahkan handler `SIGTERM` dan `SIGINT` yang memanggil `server.close()` secara rapi serta guard `if (require.main === module)`. |
| **TR-02** | `catalog-service` (`src/index.js`) | Handler `gracefulShutdown` hanya menutup HTTP server dan belum memutus koneksi `redisClient` (`ioredis`) secara bersih. | Memanggil `await redisClient.quit()` (dengan fallback `disconnect()`) di dalam `gracefulShutdown` sebelum proses keluar. |
| **TR-03** | `api-gateway` (`src/index.js`) | Rute alias singular `/api/notification/subscriptions` dan `/api/notification/reminders` belum diproteksi `requireAuth` di tingkat Gateway (berbeda dari bentuk plural `/api/notifications/*`). | Menambahkan `requireAuth` pada `/api/notification/subscriptions` dan `/api/notification/reminders` agar konsisten dengan rute plural. |
| **TR-04** | `api-gateway` (`src/middlewares/authMiddleware.js`) & `user-service` (`src/middlewares/authMiddleware.js`) | Respons error `401 UNAUTHORIZED` dan `500 INTERNAL_SERVER_ERROR` pada middleware autentikasi belum menyertakan properti `details: []`. | Menambahkan `details: []` pada seluruh respons error middleware agar 100% seragam dengan format standar `{ success: false, error: { code, message, details } }`. |
| **TR-05** | `catalog-service` (`src/middlewares/internalAuthMiddleware.js`) | Respons error `403 FORBIDDEN` pada rute internal belum menyertakan properti `details: []`. | Menambahkan `details: []` agar selaras dengan middleware internal pada `tracker-service`, `interaction-service`, dan `notification-service`. |

---

## 4. Penyempurnaan Lanjutan (`MJ-171`, `MJ-172`, `MJ-173`, `MJ-180`, `MJ-189`, & `MJ-190`) serta Catatan Backlog

Temuan minor yang tercatat pada review awal telah ditindaklanjuti pada tiket hardening dan uji pasca-rilis:

1. **In-Memory Fallback pada `interaction-service` (`commentController.js`) — SELESAI (`MJ-171`):**
   * Fallback `inMemoryComments` kini dibatasi hanya untuk lingkungan lokal/development (`APP_ENV !== "staging" && APP_ENV !== "production"`), sehingga gangguan database di staging/production tidak pernah menulis ke memori sementara.
2. **Kebijakan Fail-Closed `INTERNAL_KEY` di Production — SELESAI (`MJ-173`):**
   * Seluruh middleware internal (`catalog`, `tracker`, `interaction`, `notification`) dan jalur header gateway `user-service` kini menolak permintaan (`500`/`401`) secara *fail-closed* bila `INTERNAL_KEY` kosong saat `APP_ENV=production`, sambil mencetak peringatan satu kali di `staging` dan tetap ramah pengujian lokal.
3. **Normalisasi Email Case-Insensitive & Keseragaman Health Route — SELESAI (`MJ-173`):**
   * `user-service` menormalisasi email ke huruf kecil saat validasi serta mencocokkan dengan `LOWER(email) = LOWER($1)`.
   * Rute health diseragamkan lintas service dengan penambahan `GET /api/catalog/health` (menutup observasi QA `OBS-RC-01`), `GET /api/auth/health`, dan `GET /api/users/health`.
4. **Gerbang Autentikasi Mutasi Komentar & Ketahanan Koneksi — SELESAI (`MJ-172`, `MJ-180`, `MJ-190`):**
   * API Gateway menambahkan `requireAuthForMutations` pada `/api/comments` dan `/api/interaction` sehingga tamu yang memanggil `POST`/`DELETE` ditolak `401 UNAUTHORIZED` sebelum diteruskan ke downstream (`MJ-172`).
   * Keempat service ber-database menambahkan `keepAlive`, `idleTimeoutMillis: 15000`, `connectionTimeoutMillis: 5000`, dan 1x *transient retry* pada error pooler (`PR #465`), sementara `catalog-service` menerapkan 1x retry error jaringan serta pemetaan `429`/timeout yang teruji otomatis (`MJ-190`).
5. **Pencabutan Token JWT Pasca-Logout via Redis (`OBS-PROD-01`) — SELESAI (`MJ-189`):**
   * `user-service` menyertakan klaim `jti` unik saat login dan mencabut token terverifikasi ke blacklist Redis (`auth:revoked:jti:<jti>`, fallback `sha256`) sesuai sisa TTL token saat `POST /api/auth/logout`.
   * `api-gateway` (`extractSession`) dan `user-service` (`requireAuth`) menolak token tercabut dengan `401 UNAUTHORIZED` serta menerapkan *fail-open* yang aman saat Redis offline.
6. **Standarisasi Guard Entrypoint & Kebersihan Repo — SELESAI (`MJ-207`):**
   * Menambahkan guard `if (require.main === module)` pada entrypoint Sprint 1 (`user-service`, `catalog-service`, `tracker-service`) agar konsisten lintas seluruh 6 service.
   * Melengkapi `README.md` di setiap service serta membersihkan file/impor usang di `services/`.
7. **Catatan Backlog Non-Blocker:**
   * Pengetatan verifikasi sertifikat CA penuh pada koneksi TLS Redis (`catalog-service/src/config/redis.js`) setelah verifikasi sertifikat produksi Upstash.

---

## 5. Hasil Verifikasi Unit & Integrasi Lintas Service

Seluruh 6 paket test backend dijalankan ulang setelah seluruh pembaruan rilis `v1.1.0`, `MJ-172`, `MJ-189`, dan `MJ-190`:

| Service | Perintah Uji | Hasil |
| :--- | :--- | :---: |
| `services/api-gateway` | `npm test` (`tests/gateway.test.js`) | **8/8 PASS** |
| `services/user-service` | `npm test` (`tests/user.test.js`) | **13/13 PASS** |
| `services/catalog-service` | `npm test` (`tests/catalog.test.js`) | **10/10 PASS** |
| `services/tracker-service` | `npm test` (`tests/tracker.test.js`) | **10/10 PASS** |
| `services/interaction-service` | `npm test` (`tests/comment.test.js`) | **23/23 PASS** |
| `services/notification-service` | `npm test` (`notification.test.js` + `reminder-e2e.test.js`) | **20/20 PASS** |
| **Total Backend** | **6 Microservices (Unit, Integrasi, & E2E Web Push)** | **84/84 PASS (100%)** |

---

## 6. Keputusan Technical Review

* **Status:** **APPROVED — SIAP MENUJU RELEASE CANDIDATE SPRINT 2 (`MJ-159` & `MJ-163`).**
* Seluruh 6 layanan backend telah lolos audit struktur, keamanan, isolasi data, batas koneksi VPS, graceful shutdown, dan 55/55 pengujian otomatis.
