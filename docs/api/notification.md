---
title: "Dokumentasi API Notification Service & AC Reminder (Sprint 2)"
sidebar_position: 6
tags: [backend, api, notification, reminder, web-push, sprint-2, docusaurus]
---

# Dokumentasi API Notification Service & AC Reminder

* **Tiket Terkait:** `MJ-116` (AC US-006), `MJ-124` (Review QA), `MJ-134`–`MJ-137` (Implementasi & Worker), `MJ-155` (Sprint 2), & **`MJ-191` (Finalisasi API)**
* **Fitur / Lingkup:** `US-006` — Pengingat Manual (*Manual Reminder*) & Web Push Notification
* **Status Dokumen:** **Final** — 100% dicocokkan dengan kode aktual `services/notification-service` & `services/api-gateway` (20 Desember 2026)
* **Pemilik Dokumen:** Syafii (Backend)
* **Reviewer:** Dika (Frontend), Nadia (QA), Ryan (DBA), Aji (DevOps)
* **Port Layanan:** `services/notification-service` (Port `4005` Lokal/Staging, `5005` Production), diakses publik via API Gateway pada rute kanonikal `/api/notifications/*` (mendukung alias singular `/api/notification/*`)

---

## 1. Ringkasan Endpoint & Status Code

| Method | Endpoint Kanonikal | Alias Kompatibilitas | Akses | Status Sukses | Status Error |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/notifications/health` | `/api/notification/health`, `/health`, `/api/health` | Publik | `200 OK` | `500` |
| `GET` | `/api/notifications/public-key` | `/api/notification/public-key` | Publik | `200 OK` | `503`, `500` |
| `POST` | `/api/notifications/subscriptions` | `/api/notification/subscriptions` | Login (Gateway) + Internal Key | `201 Created` | `400`, `401`, `403`, `500` |
| `GET` | `/api/notifications/reminders` | `/api/notification/reminders` | Login (Gateway) + Internal Key | `200 OK` | `400`, `401`, `403`, `500` |
| `POST` | `/api/notifications/reminders` | `/api/notification/reminders` | Login (Gateway) + Internal Key | `201 Created` | `400`, `401`, `403`, `500` |
| `DELETE` | `/api/notifications/reminders/:id` | `/api/notification/reminders/:id` | Login (Gateway) + Internal Key + Owner | `204 No Content` | `400`, `401`, `403`, `404`, `500` |

---

## 2. Kriteria Penerimaan (Acceptance Criteria) US-006 — Manual Reminder

> **Formulasi User Story:**  
> *"Sebagai pengguna, saya ingin mengatur pengingat manual, sehingga saya tidak lupa jadwal menonton anime atau membaca komik manga."*

### 2.1 Kasus Positif (Positive Scenarios)

* **AC-006-01 (Permintaan Izin Notifikasi Browser):**  
  * **Given:** Pengguna yang telah login membuka modal *"Atur Pengingat"* pada halaman detail anime/manga.
  * **When:** Pengguna mengklik tombol *"Aktifkan Notifikasi"*.
  * **Then:** Browser menampilkan dialog perizinan notifikasi (`Notification.requestPermission()`). Jika diizinkan, Frontend mengambil VAPID key dari `GET /api/notifications/public-key`, memperoleh `PushSubscription`, lalu mengirimkannya ke `POST /api/notifications/subscriptions` (`201 Created`).

* **AC-006-02 (Penjadwalan Pengingat Sukses — `Q-124-07`):**  
  * **Given:** Izin notifikasi browser telah aktif (`Notification.permission === 'granted'`).
  * **When:** Pengguna memilih `remindAt >= NOW() + 1 minute` serta catatan opsional (`message`, boleh kosong/`null`) lalu klik *"Simpan Pengingat"*.
  * **Then:** `POST /api/notifications/reminders` mengembalikan `201 Created` dengan `status: "pending"` dan `sentAt: null`.

* **AC-006-03 (Trigger Notifikasi Tepat Waktu):**  
  * **Given:** Pengingat berstatus `'pending'` dengan waktu `remindAt`.
  * **When:** Waktu server mencapai `remindAt` (interval polling worker tiap **60 detik**).
  * **Then:** Worker memilih batch jatuh tempo (`WHERE status = 'pending' AND remind_at <= now() LIMIT 50`), mengirim Web Push ke seluruh perangkat terdaftar pengguna, lalu memperbarui `status = 'sent'` dan `sent_at = now()`. Klik notifikasi pada Service Worker membuka/memfokuskan URL detail judul (`/detail?type=...&id=...`).

### 2.2 Kasus Negatif & Keamanan (Negative & Security Scenarios)

* **AC-006-04 (Izin Notifikasi Ditolak / Diblokir):** Menampilkan pesan peringatan ramah dan menonaktifkan tombol simpan pengingat tanpa crash.
* **AC-006-05 (Waktu Pengingat Lampau atau `< +1 Menit` — `Q-124-08`):** Ditolak dengan `400 VALIDATION_ERROR` (*"Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)"*).
* **AC-006-06 (Akses Tanpa Autentikasi — `Q-124-06`):** API Gateway menolak akses tanpa sesi `mojiji_session` (atau Bearer JWT) dengan `401 UNAUTHORIZED`.
* **AC-006-07 (Pembatalan Pengingat & Isolasi Kepemilikan — `Q-124-09`):** `DELETE /api/notifications/reminders/:id` menegakkan `WHERE id = $1 AND user_id = $2` (`404 NOT_FOUND` bila bukan pemilik; `204 No Content` bila pemilik sah).
* **AC-006-08 (Peramban Tidak Mendukung Web Push / Service Worker — `Q-124-09`):** UI menampilkan pesan ramah dan menonaktifkan tombol aktivasi notifikasi secara aman.

---

## 3. Arsitektur Web Push & Format Payload Service Worker

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna / Browser
    participant Gateway as API Gateway (:4000)
    participant NotifSvc as Notification Service (:4005)
    participant DB as PostgreSQL (notification_service)
    participant PushSvc as Web Push Service (FCM / Mozilla)

    Note over User,Gateway: 1. Ambil VAPID Public Key & Daftar Subscription
    User->>Gateway: GET /api/notifications/public-key
    Gateway->>NotifSvc: Forward GET
    NotifSvc-->>User: HTTP 200 OK (publicKey)
    User->>Gateway: POST /api/notifications/subscriptions (Cookie mojiji_session)
    Gateway->>NotifSvc: Forward + x-user-id + x-internal-key
    NotifSvc->>DB: UPSERT notification_service.push_subscriptions
    NotifSvc-->>User: HTTP 201 Created

    Note over User,Gateway: 2. Buat Pengingat Terjadwal
    User->>Gateway: POST /api/notifications/reminders (remindAt >= T+1m)
    Gateway->>NotifSvc: Forward + x-user-id + x-internal-key
    NotifSvc->>DB: INSERT INTO notification_service.reminders (status='pending')
    NotifSvc-->>User: HTTP 201 Created

    Note over NotifSvc,PushSvc: 3. Background Worker Polling (setInterval 60s + Overlap Lock)
    loop Setiap 60 detik
        NotifSvc->>DB: SELECT ... WHERE status='pending' AND remind_at <= now() LIMIT 50
        DB-->>NotifSvc: Daftar Reminder Jatuh Tempo
        NotifSvc->>PushSvc: webpush.sendNotification(sub, JSON.stringify(payload))
        PushSvc-->>User: Pop-up Notifikasi Browser
        NotifSvc->>DB: UPDATE status='sent', sent_at=now() (atau 'failed' / auto-cleanup 404/410)
    end
```

### Format JSON Payload yang Diterima Service Worker (`push` Event)
Frontend (`apps/web/public/sw.js`) dapat mem-parsing `event.data.json()` dengan struktur baku berikut (dibentuk oleh `buildReminderPayload` di `services/notification-service/src/workers/reminderWorker.js`):

```json
{
  "title": "Pengingat MOJIJI: Naruto",
  "body": "Nonton bareng episode 25",
  "url": "/detail?type=anime&id=20",
  "mediaType": "anime",
  "malId": 20,
  "reminderId": "4a1e9b8a-7b8e-4a1e-8b5a-3f2d1e0c9b8a"
}
```

> **Catatan `body` default:** Jika `message` bernilai `null` atau kosong, server otomatis mengisi `body` menjadi `"Waktunya menonton <title>!"` (untuk `anime`) atau `"Waktunya membaca <title>!"` (untuk `manga`).

---

## 4. Rincian Endpoint API

### 4.1 `GET /api/notifications/public-key`
Mengambil VAPID Public Key yang dibutuhkan klien browser untuk `pushManager.subscribe({ applicationServerKey })`.

* **Metode HTTP:** `GET`
* **Autentikasi:** Publik

#### Respons Berhasil (`200 OK`)
```json
{
  "success": true,
  "data": {
    "publicKey": "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvH9K0Nq09W61K9K201K..."
  }
}
```

#### Respons Konfigurasi VAPID Belum Tersedia (`503 Service Unavailable`)
```json
{
  "success": false,
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Konfigurasi VAPID Public Key belum tersedia pada server.",
    "details": []
  }
}
```

---

### 4.2 `POST /api/notifications/subscriptions`
Mendaftarkan atau memperbarui (*UPSERT* berdasarkan `endpoint`) token langganan Web Push perangkat pengguna.

* **Metode HTTP:** `POST`
* **Autentikasi:** Wajib Login (Gateway `requireAuth`) + verifikasi `x-internal-key`
* **Request Body (Standar W3C `PushSubscription.toJSON()`):**
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/dK10a...",
  "expirationTime": null,
  "keys": {
    "p256dh": "BNcRdreALRFXTkOOUHK1dLK2o5882830...",
    "auth": "tBHItJI5svb..."
  }
}
```
*(Catatan: server juga mendukung fallback payload datar `{ "endpoint", "p256dh", "auth" }`.)*

#### Aturan Validasi Input
* `endpoint` *(string URL, wajib)*: harus valid dan menggunakan protokol `https://` atau `http://`
* `keys.p256dh` *(string, wajib)*: tidak boleh kosong setelah di-*trim*
* `keys.auth` *(string, wajib)*: tidak boleh kosong setelah di-*trim*

#### Respons Berhasil (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "9f3d1c2e-5b6a-4c8d-9e0f-1a2b3c4d5e6f",
    "endpoint": "https://fcm.googleapis.com/fcm/send/dK10a...",
    "createdAt": "2026-12-09T07:30:00.000Z",
    "message": "Langganan notifikasi berhasil didaftarkan"
  }
}
```

#### Respons Error Validasi (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data langganan notifikasi tidak valid",
    "details": [
      "Format URL 'endpoint' tidak valid",
      "Kunci 'p256dh' wajib diisi"
    ]
  }
}
```

#### Respons Belum Login (`401 Unauthorized`) / Kunci Internal Tidak Sah (`403 Forbidden`)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
    "details": []
  }
}
```
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Akses internal ditolak. Kunci internal tidak valid atau tidak disertakan.",
    "details": []
  }
}
```

---

### 4.3 `GET /api/notifications/reminders`
Mengambil daftar pengingat milik pengguna yang sedang login, diurutkan berdasarkan `remind_at ASC, created_at DESC`.

* **Metode HTTP:** `GET`
* **Autentikasi:** Wajib Login (Gateway `requireAuth`) + verifikasi `x-internal-key`
* **Parameter Query:**
  * `status` *(string, opsional, default: `'pending'`)*: menerima `'pending'`, `'sent'`, `'cancelled'`, `'failed'`, `'all'`, serta alias `'active'` (otomatis dinormalisasi menjadi `'pending'`).

#### Contoh Request
```http
GET /api/notifications/reminders?status=pending HTTP/1.1
Host: staging.mojiji.web.id
Cookie: mojiji_session=<jwt_token>
```

#### Respons Berhasil (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "4a1e9b8a-7b8e-4a1e-8b5a-3f2d1e0c9b8a",
      "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
      "mediaType": "anime",
      "malId": 20,
      "title": "Naruto",
      "message": "Nonton bareng episode 25",
      "remindAt": "2026-12-10T18:00:00.000Z",
      "status": "pending",
      "sentAt": null,
      "createdAt": "2026-12-09T12:00:00.000Z",
      "updatedAt": "2026-12-09T12:00:00.000Z"
    }
  ]
}
```

#### Respons Filter Status Tidak Valid (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter filter pengingat tidak valid",
    "details": [
      "Filter status tidak valid. Pilihan: pending, sent, cancelled, failed, atau all"
    ]
  }
}
```

---

### 4.4 `POST /api/notifications/reminders`
Menjadwalkan pengingat baru untuk suatu judul anime atau manga.

* **Metode HTTP:** `POST`
* **Autentikasi:** Wajib Login (Gateway `requireAuth`) + verifikasi `x-internal-key`
* **Request Body (JSON):**
```json
{
  "mediaType": "anime",
  "malId": 20,
  "title": "Naruto",
  "remindAt": "2026-12-10T18:00:00.000Z",
  "message": "Nonton bareng episode 25"
}
```

#### Aturan Validasi Input & Alias Kompatibilitas
* `mediaType` *(string, wajib; alias: `type`)*: `'anime'` atau `'manga'`
* `malId` *(integer, wajib; alias: `mal_id`)*: bilangan bulat positif (`> 0`)
* `title` *(string, wajib)*: minimal 1 karakter (non-spasi), maksimal **200 karakter**
* `remindAt` *(ISO 8601 string, wajib; alias: `scheduledAt`, `remind_at`)*: minimal **+1 menit** dari waktu server (`Date.now() + 60000 ms`)
* `message` *(string, opsional/nullable; alias: `note`)*: maksimal **250 karakter**, boleh `null` atau tidak dikirim (string kosong setelah *trim* disimpan sebagai `null`)

#### Respons Berhasil (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "4a1e9b8a-7b8e-4a1e-8b5a-3f2d1e0c9b8a",
    "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
    "mediaType": "anime",
    "malId": 20,
    "title": "Naruto",
    "message": "Nonton bareng episode 25",
    "remindAt": "2026-12-10T18:00:00.000Z",
    "status": "pending",
    "sentAt": null,
    "createdAt": "2026-12-09T12:00:00.000Z",
    "updatedAt": "2026-12-09T12:00:00.000Z"
  }
}
```

#### Respons Waktu Kurang dari +1 Menit / Lampau (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)",
    "details": [
      "remindAt harus minimal 1 menit lebih maju dari waktu server saat ini"
    ]
  }
}
```

#### Respons Field Lain Tidak Valid (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validasi pengingat gagal",
    "details": [
      "mediaType harus bernilai 'anime' atau 'manga'",
      "Judul 'title' tidak boleh kosong"
    ]
  }
}
```

---

### 4.5 `DELETE /api/notifications/reminders/:id`
Menghapus/membatalkan pengingat milik pengguna sendiri (*Strict Ownership Deletion*).

* **Metode HTTP:** `DELETE`
* **Autentikasi:** Wajib Login (Gateway `requireAuth`) + verifikasi `x-internal-key`
* **Parameter Path:** `id` *(UUID string, wajib)*
* **Aturan Kepemilikan:** `DELETE FROM notification_service.reminders WHERE id = $1 AND user_id = $2 RETURNING id`.

#### Respons Berhasil (`204 No Content`)
* Status: `204 No Content`
* Body: *Kosong (0 bytes)*

#### Respons ID Tidak Valid (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter ID pengingat tidak valid",
    "details": [
      "Format ID pengingat tidak valid (harus berupa UUID)"
    ]
  }
}
```

#### Respons Tidak Ditemukan / Bukan Milik Pengguna (`404 Not Found`)
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Pengingat tidak ditemukan",
    "details": []
  }
}
```

---

## 5. Skema Basis Data & Operasional Worker (VPS 2 GB)

* **Migrasi DBA:** `database/migrations/007_create_notification_schema.sql` (`notification_service.reminders` dengan `updated_at` trigger + `notification_service.push_subscriptions` + 3 indeks). Lihat [skema-sprint2.md](../database/skema-sprint2.md).
* **Connection Pool:** `max: 3` koneksi PostgreSQL dengan `keepAlive` dan 1x *transient retry*.
* **Scheduler & Pengiriman Web Push (`reminderWorker.js`):**
  * Menggunakan `setInterval` native Node.js tiap **60 detik** (`REMINDER_POLL_INTERVAL_MS`, default `60000`) dengan *overlap lock* (`isRunning`) dan `.unref()` agar hemat RAM (`mem_limit: 96m`) serta berhenti bersih saat `SIGTERM`/`SIGINT`.
  * Memproses maksimal **50 reminder per siklus** (`LIMIT 50`).
  * Jika endpoint browser mengembalikan `404` atau `410 Gone`, baris pada `push_subscriptions` dihapus otomatis (*auto-cleanup*).
  * Jika pengguna belum memiliki subscription aktif atau seluruh pengiriman gagal, status pengingat ditandai `'failed'`.
  * Jika `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` belum terkonfigurasi, worker melewati siklus polling dengan peringatan aman tanpa membuat container crash.
