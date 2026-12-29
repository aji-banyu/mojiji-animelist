---
title: "Keamanan Akses Data & Autentikasi API"
sidebar_label: "Keamanan Akses Data & Auth"
sidebar_position: 6
description: "Model keamanan backend Mojiji AnimeList: isolasi kepemilikan multi-tenant, anti-spoofing API Gateway, cookie HttpOnly, rate limiting, fail-closed INTERNAL_KEY, dan blacklist JWT Redis."
tags: [backend, security, auth, anti-spoofing, cookies, redis, docusaurus]
---

# Keamanan Akses Data & Autentikasi API

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Pemilik** | Tim Backend Engineering |
| **Status Dokumen** | Terverifikasi pada Rilis Final (`v1.2.0`) |
| **Cakupan** | 6 Microservices Backend (`api-gateway`, `user`, `catalog`, `tracker`, `interaction`, `notification`) |

---

## 2. Tujuan

Dokumen ini menjelaskan kontrol keamanan akses data pengguna, pertahanan anti-spoofing di API Gateway, pengamanan sesi dan cookie, serta matriks verifikasi keamanan pada seluruh microservices backend Mojiji AnimeList.

---

## 3. Ringkasan Arsitektur & Kontrol Keamanan

```mermaid
sequenceDiagram
    autonumber
    actor Attacker as Penyerang Eksternal
    participant Gateway as API Gateway (:5000 / :4000)
    participant Tracker as Tracker Service (:5003 / :4003)
    participant DB as Database PostgreSQL

    Note over Attacker,Gateway: Skenario 1: Header Spoofing Attack
    Attacker->>Gateway: POST /api/tracker + Header Palsu [X-User-Id: korban-uuid]
    Note over Gateway: Gateway membuang X-User-Id eksternal (Sanitize Headers)
    Gateway-->>Attacker: 401 Unauthorized (Ditolak: Sesi cookie tidak ditemukan)

    Note over Attacker,Gateway: Skenario 2: ID Manipulation / Enumeration Attack
    Attacker->>Gateway: PATCH /api/tracker/id-milik-user-lain (Membawa Cookie Sah Sendiri)
    Gateway->>Tracker: Forward + Inject X-User-Id: attacker-uuid
    Tracker->>DB: SELECT WHERE id = tracker_id
    DB-->>Tracker: user_id != attacker-uuid
    Tracker-->>Gateway: 404 Not Found (Bukan 403, keberadaan data dirahasiakan)
    Gateway-->>Attacker: 404 Not Found
```

:::warning[Strict Multi-Tenant Data Isolation]
Seluruh operasi data pribadi wajib memverifikasi kepemilikan (`WHERE user_id = $1`). Upaya manipulasi ID tracker, komentar, atau pengingat milik pengguna lain selalu mengembalikan status HTTP `404 Not Found` untuk mencegah *resource enumeration*.
:::


### 3.1 Penegakan Akses Data & Kepemilikan (Strict Ownership Enforcement)

* **Sumber Identitas Pengguna:** Seluruh endpoint pelacakan (`POST /api/tracker`, `GET /api/tracker`, `PATCH /api/tracker/:id/status`, `POST /api/tracker/:id/increment`, dan `DELETE /api/tracker/:id`) secara ketat **hanya** mengambil identitas pengguna dari header internal `X-User-Id` yang disuntikkan oleh API Gateway setelah verifikasi sesi login JWT.
* **Penolakan Parameter Body:** Parameter `user_id` atau `userId` yang dikirimkan di dalam request body oleh klien eksternal **selalu diabaikan dan dibersihkan** oleh validasi skema Zod (`trackerValidator.js`). Klien eksternal tidak dapat memasukkan atau memanipulasi tracker atas nama pengguna lain.
* **Isolasi Kueri Database:**
  * Pengambilan daftar tracker (`GET /api/tracker`) selalu menyertakan klausa `WHERE user_id = $1`.
  * Pembaruan status (`PATCH`), penambahan progres (`POST increment`), dan penghapusan (`DELETE`) memvalidasi kepemilikan data sebelum melakukan mutasi (`WHERE id = $x AND user_id = $y`).
* **Pencegahan Kebocoran Eksistensi Data (ID Enumeration):** Upaya mengakses, mengubah, atau menghapus item tracker milik pengguna lain atau yang tidak ada menghasilkan respons **HTTP `404 Not Found`** standar, sehingga penyerang tidak dapat mengetahui apakah suatu ID tracker valid di sistem.

---

### 3.2 Anti-Spoofing & Sanitasi Header Gateway

* **Pembersihan Header Masuk:** API Gateway (`services/api-gateway/src/index.js` dan `middlewares/authMiddleware.js`) menerapkan sanitasi ganda:
  1. `app.use(sanitizeHeaders)` membersihkan header `x-user-id`, `x-user-name`, `x-user-email`, dan `x-internal-key` dari `req.headers` Express.
  2. `proxyReq.removeHeader(...)` menghapus header tersebut dari permintaan proxy keluar sebelum diteruskan ke downstream microservices.
* **Penyuntikan Kunci Internal (Internal Key Verification):**
  * Gateway hanya menyuntikkan `X-Internal-Key` (`process.env.INTERNAL_KEY`) bersama `X-User-Id` jika pengguna terbukti memiliki sesi JWT yang sah.
  * Tracker Service dan Catalog Service menerapkan middleware proteksi internal (`verifyInternalAccess` / `verifyInternalKey`) untuk memastikan pemanggilan internal terlindungi dan menolak permintaan tanpa kunci sah dengan status **HTTP `403 Forbidden`**.

---

### 3.3 Keamanan Sesi, Cookie, dan Reverse Proxy

* **Cookie Sesi Aman:** Cookie sesi (`mj_session` di Production, `mojiji_session` di Staging/Lokal) diterbitkan oleh User Service dengan spesifikasi:
  * `httpOnly: true`: Cookie tidak dapat diakses oleh skrip sisi-klien JavaScript (proteksi dari pencurian sesi via Cross-Site Scripting / XSS).
  * `secure: true`: Otomatis aktif pada environment `production` dan `staging` sehingga hanya ditransmisikan melalui koneksi terenkripsi HTTPS (Caddy).
  * `sameSite: "lax"`: Mencegah pengiriman cookie lintas domain yang tidak sah (proteksi Cross-Site Request Forgery / CSRF).
  * `maxAge: 7 hari`: Token sesi memiliki masa berlaku terbatas.
* **Penghapusan Sesi:** Endpoint `POST /api/auth/logout` menghapus cookie sesi dengan flag keamanan yang identik (`httpOnly`, `secure`, `sameSite: "lax"`).
* **Konfigurasi Trust Proxy:**
  * Gateway dan User Service telah mengaktifkan `app.set("trust proxy", 1)` untuk mengenali IP klien asli melalui header `X-Forwarded-For` dari Caddy reverse proxy.

---

### 3.4 Proteksi Serangan Brute Force (Rate Limiting)

* **Endpoint Login:** Rute `POST /api/auth/login` diproteksi menggunakan `express-rate-limit`.
* **Ambang Batas:** Maksimal **15 percobaan login per alamat IP dalam jendela waktu 15 menit**.
* **Respons Terstandarisasi:** Jika batas tercapai, sistem mengembalikan status **HTTP `429 Too Many Requests`** dengan format error seragam:
  ```json
  {
    "success": false,
    "error": {
      "code": "RATE_LIMITED",
      "message": "Terlalu banyak percobaan login. Silakan coba lagi beberapa saat kemudian.",
      "details": [
        "Batas percobaan login tercapai (maksimal 15 kali per 15 menit)."
      ]
    }
  }
  ```

---

### 3.5 Penyelarasan Status Database vs API Contract (`003` -> `005`)

* **Tahap Awal (Migrasi `003`):**
  * Migrasi awal `003_add_tracker_constraints.sql` menetapkan check constraint huruf besar (`PLAN_TO_WATCH`, `WATCHING`, `COMPLETED`, `DROPPED`, `PAUSED`), sehingga `tracker-service` menggunakan adapter dua arah (`toDbStatus` dan `toApiStatus`) untuk mengonversi ke kontrak huruf kecil.
* **Penyempurnaan Final (Migrasi `005`):**
  * Migrasi `005_update_tracker_status_constraint.sql` menormalisasi seluruh data lama dan menetapkan check constraint canonical lowercase (`plan`, `watching`, `reading`, `completed`, `on_hold`, `dropped`, dengan alias transisi `plan_to_watch`).
  * `tracker-service` kini menyimpan nilai canonical lowercase secara langsung dan tetap mendukung filter kompatibel pada `GET /api/tracker?status=...`.

---

### 3.6 Pencegahan SQL Injection & Kebocoran Informasi Rahasia

* **Parameterized Queries:** 100% kueri database pada seluruh layanan ber-database menggunakan *parameterized queries* (`$1, $2, ...`) via pool driver `pg`. Tidak ada kueri dinamis yang digabungkan secara mentah (*string concatenation*).
* **Proteksi Kata Sandi:** Kata sandi pengguna selalu di-hash menggunakan algoritma `bcryptjs` dengan faktor *cost* salt 10. Nilai `password_hash` tidak pernah disertakan dalam respons API publik maupun catatan log.
* **Global Error Sanitization:** Semua unhandled error atau kegagalan parsing JSON ditangani secara terpusat oleh *global error handler* tanpa membocorkan *stack trace*, path sistem berkas, atau detail koneksi database.

### 3.7 Penguatan Keamanan Lanjutan & Hardening Produksi

* **Interaction Service (`US-005`):**
  * Sanitasi HTML entity escape pada konten komentar untuk mitigasi XSS.
  * Rate limiter anti-spam maksimal 5 komentar per menit per pengguna (`429 RATE_LIMITED`).
  * Penghapusan komentar menegakkan strict ownership (`WHERE id = $1 AND user_id = $2`, respons `404 NOT_FOUND` bagi non-pemilik).
  * Fallback penyimpanan in-memory dinonaktifkan penuh pada lingkungan `staging` dan `production`.
* **Notification Service (`US-006`):**
  * Seluruh endpoint privat (`/api/notifications/subscriptions`, `/api/notifications/reminders*`, dan alias `/api/notification/*`) dilindungi berlapis: `requireAuth` di API Gateway serta `verifyInternalAccess` + `requireAuth` di downstream.
  * `VAPID_PRIVATE_KEY` hanya disimpan di `.env` VPS (`chmod 600`) dan GitHub Secrets, tidak pernah dikembalikan melalui API maupun dicetak ke log.
  * Penghapusan pengingat menegakkan strict ownership (`WHERE id = $1 AND user_id = $2`).
* **Fail-Closed `INTERNAL_KEY` di Production:**
  * Seluruh middleware internal (`catalog-service`, `tracker-service`, `interaction-service`, `notification-service`) dan jalur header gateway `user-service` menerapkan kebijakan *fail-closed* saat `APP_ENV=production`: permintaan ditolak bila `INTERNAL_KEY` tidak dikonfigurasi.
* **Normalisasi Email Case-Insensitive:**
  * `user-service` menormalisasi email ke huruf kecil saat validasi Zod dan mencocokkan menggunakan `LOWER(email) = LOWER($1)` untuk mencegah akun duplikat beda kapitalisasi serta kegagalan login akibat huruf besar/kecil.
* **Pencabutan Token JWT Pasca-Logout via Redis:**
  * `user-service` menerbitkan token JWT dengan klaim unik `jti` (`crypto.randomUUID()`).
  * Saat `POST /api/auth/logout` dipanggil, selain mengirim `clearCookie`, `user-service` menyimpan key blacklist `auth:revoked:jti:<jti>` (atau fallback SHA-256 untuk token lama tanpa `jti`) ke Redis menggunakan `REDIS_KEY_PREFIX` dengan TTL sesuai sisa masa berlaku token (`exp`).
  * `api-gateway` (`extractSession`) dan `user-service` (`requireAuth`) memeriksa blacklist Redis tersebut sehingga replay cookie/Bearer JWT lama setelah logout ditolak `401 UNAUTHORIZED`, namun tetap bersifat *fail-open* apabila koneksi Redis terganggu.

---

## 4. Matriks Pengujian Keamanan

| ID Skenario | Tindakan Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **SEC-01** | Klien eksternal mengirim header `X-User-Id` buatan sendiri ke Gateway | Header dibersihkan oleh Gateway, request diproses hanya berdasarkan cookie sesi yang valid | **LULUS** |
| **SEC-02** | Pengguna terautentikasi memanggil `GET /api/tracker` | Hanya item milik `user_id` pengguna yang dikembalikan | **LULUS** |
| **SEC-03** | Pengguna A memanggil `PATCH /api/tracker/:id` milik Pengguna B | Server mengembalikan HTTP `404 Not Found` (tanpa membocorkan keberadaan data) | **LULUS** |
| **SEC-04** | Pengguna A memanggil `DELETE /api/tracker/:id` milik Pengguna B | Server mengembalikan HTTP `404 Not Found`, data Pengguna B tidak terhapus | **LULUS** |
| **SEC-05** | Memanggil endpoint tanpa cookie / token sesi (`GET /api/users/me`, `POST /api/tracker`) | Gateway menolak dengan HTTP `401 Unauthorized` | **LULUS** |
| **SEC-06** | Pengiriman percobaan login gagal sebanyak 16 kali berturut-turut dari IP yang sama | Percobaan ke-16 ditolak dengan HTTP `429 Rate Limited` | **LULUS** |
| **SEC-07** | Pemanggilan langsung ke Tracker Service tanpa header `X-Internal-Key` yang sah | Ditolak dengan HTTP `403 Forbidden` (saat `INTERNAL_KEY` aktif) | **LULUS** |
| **SEC-08** | Menambahkan tracker dengan status `watching`, `plan`, `reading` | Berhasil disimpan ke database sesuai constraint DB dan dikembalikan dalam format API yang sesuai | **LULUS** |
| **SEC-09** | Replay cookie / Bearer JWT lama setelah memanggil `POST /api/auth/logout` | Token tercatat di Redis blacklist (`auth:revoked:*`) dan permintaan pasca-logout ditolak `401 Unauthorized` | **LULUS** |

---

## 5. Kesimpulan

Seluruh kontrol keamanan akses data, sanitasi header, pengamanan cookie sesi, kebijakan fail-closed `INTERNAL_KEY`, dan pencabutan token JWT Redis telah diimplementasikan serta terverifikasi pada rilis final **`v1.2.0`**.

