---
title: "Laporan Uji Alur Reminder Ujung ke Ujung (E2E)"
sidebar_label: "Uji E2E Reminder & Push"
sidebar_position: 10
description: "Hasil pengujian ujung ke ujung fitur pengingat manual dan Web Push Notification: verifikasi integrasi Frontend-Backend, live worker 60 detik, dan cryptographic E2E suite."
tags: [backend, api, notification, reminder, web-push, e2e, testing, docusaurus]
---

# Laporan Uji Alur Reminder Ujung ke Ujung (E2E)

* **Pemilik:** Tim Backend Engineering
* **Tanggal Pengujian:** 9 Desember 2026 (live di Production `https://mojiji.web.id` pada `v1.1.0` & `v1.2.0`)
* **Target Lingkungan:**
  1. **Lingkungan Live Pra-Produksi:** `https://staging.mojiji.web.id` (Caddy HTTPS + API Gateway + User Service + Notification Service + Supabase PostgreSQL + Background Worker 60 detik)
  2. **Automated Cryptographic Web Push E2E Suite:** `services/notification-service/tests/reminder-e2e.test.js` (VAPID ES256 riil + enkripsi `aes128gcm` `web-push@4.0.0` + mock Push Service `201`/`410`/`404`)

---

## 1. Verifikasi Kesiapan Integrasi Frontend ↔ Backend

Hasil audit silang berkas Frontend (`apps/web/public/sw.js`, `apps/web/lib/pushNotification.js`, `apps/web/lib/api.js`, `apps/web/components/reminder/ReminderWorkspace.jsx`) terhadap Backend (`services/api-gateway`, `services/notification-service`):

| Komponen Integrasi | Implementasi Frontend | Implementasi Backend | Status |
| :--- | :--- | :--- | :---: |
| **VAPID Public Key** | `GET /api/notifications/public-key` → konversi Base64URL ke `Uint8Array` | Mengembalikan `VAPID_PUBLIC_KEY` (65 byte uncompressed P-256, `0x04...`) | **COCOK** |
| **Registrasi Subscription** | `POST /api/notifications/subscriptions` (`{ endpoint, keys: { p256dh, auth } }`) | Validasi Zod W3C + `ON CONFLICT (endpoint) DO UPDATE` (`201 Created`) | **COCOK** |
| **Buat & Daftar Reminder** | `POST` / `GET /api/notifications/reminders?status=...` (`remindAt >= T+1m`) | Validasi lead time `+60000 ms`, filter `pending`/`sent`/`failed`/`all` | **COCOK** |
| **Hapus Reminder** | `DELETE /api/notifications/reminders/:id` | Strict ownership `WHERE id = $1 AND user_id = $2` (`204` / `404`) | **COCOK** |
| **Payload Push Service Worker** | `sw.js` membaca `title`, `body`, `url`, `reminderId` & menormalisasi `/detail` → `/detail/` | `buildReminderPayload` mengirim `{ title, body, url, mediaType, malId, reminderId }` | **COCOK** |
| **Izin Ditolak (`denied`)** | `NotificationPermissionBanner` menampilkan peringatan & menonaktifkan submit | Worker menandai reminder tanpa subscription sebagai `'failed'` tanpa crash | **COCOK** |

---

## 2. Hasil Pengujian Live Staging (`https://staging.mojiji.web.id`)

Pengujian dilakukan langsung ke tumpukan Staging yang berjalan aktif di VPS:

| No | Skenario Uji Live Staging | Hasil Aktual | Status |
| :---: | :--- | :--- | :---: |
| 1 | Akses aset statis Frontend `/reminder/` & Service Worker `/sw.js` via HTTPS | `GET /reminder/` → `200 OK` (`text/html`, 19.513 byte); `GET /sw.js` → `200 OK` (`text/javascript`, 4.219 byte) | **PASS** |
| 2 | Health check & VAPID Public Key Staging | `GET /api/notifications/health` → `200 OK`; `GET /api/notifications/public-key` → `200 OK` (65 byte P-256 valid, prefix `0x04`) | **PASS** |
| 3 | Anti-spoofing & akses tanpa login (`AC-006-06`) | `GET /api/notifications/reminders` dengan header palsu `x-user-id` tanpa cookie → `401 UNAUTHORIZED` | **PASS** |
| 4 | Registrasi & login sesi cookie HttpOnly | `POST /api/auth/register` (`201`) & `POST /api/auth/login` (`200`) menerbitkan cookie `mojiji_session` | **PASS** |
| 5 | Validasi negatif batas waktu & subscription (`AC-006-05`) | `remindAt = T+30 detik` → `400 VALIDATION_ERROR`; endpoint non-URL → `400 VALIDATION_ERROR` | **PASS** |
| 6 | Idempotensi UPSERT Subscription | 2x `POST /api/notifications/subscriptions` dengan endpoint identik → keduanya `201 Created` dengan `id` identik (`sameId=true`) | **PASS** |
| 7 | Isolasi kepemilikan lintas pengguna (`AC-006-07`) | User B hapus reminder milik User A → `404 NOT_FOUND`; User A hapus miliknya sendiri → `204 No Content` | **PASS** |
| 8 | Siklus Worker Live 60 detik (tanpa subscription / izin ditolak) | Reminder dijadwalkan `T+65 detik` (`status=pending`), dipantau tiap 15 detik: `+15s..+65s` tetap `pending`, pada **`+80s` otomatis beralih menjadi `failed`** oleh worker Staging, lalu dibersihkan (`DELETE` → `204`) | **PASS** |
| 9 | Siklus Worker Live 60 detik (endpoint FCM kedaluwarsa/tidak valid) | Reminder User B (`T+65 detik`) diproses worker Staging pada **`+84s` beralih `pending` → `failed`** | **PASS** |

---

## 3. Hasil Automated Cryptographic E2E Suite (`reminder-e2e.test.js`)

Untuk memverifikasi pengiriman Web Push riil dengan enkripsi `aes128gcm`, penandatanganan VAPID ES256, transisi `pending` → `sent` (+ `sentAt`), serta pembersihan otomatis endpoint `410 Gone` dan `404 Not Found` secara deterministik di CI, ditambahkan suite **`services/notification-service/tests/reminder-e2e.test.js`** yang dijalankan otomatis lewat `npm test`:

```text
> notification-service@1.0.0 test
> node tests/notification.test.js && node tests/reminder-e2e.test.js

[SUCCESS] Semua 13 pengujian unit & integrasi Notification Service berhasil 100%!

[E2E TEST] Memulai uji alur Reminder ujung ke ujung...
  [PASS] 1. GET /api/notifications/public-key -> VAPID P-256 valid (65 byte)
  [PASS] 2. POST /api/notifications/subscriptions -> 2 perangkat User A terdaftar
  [PASS] 3. POST /api/notifications/reminders -> User A & User B terjadwal (pending)
  [PASS] 4. Payload Web Push sesuai format parser apps/web/public/sw.js
  [PASS] 5. Scheduler kirim Web Push terenkripsi (aes128gcm + VAPID) & hapus otomatis endpoint 410
  [PASS] 6. Transisi status terverifikasi: User A -> 'sent' (+sentAt), User B (tanpa izin/sub) -> 'failed'
  [PASS] 7. Endpoint 404 Not Found terhapus otomatis & reminder berstatus 'failed'

[SUCCESS] Semua 7 skenario E2E Reminder & Web Push berhasil 100%!
```

---

## 4. Temuan Bug & Keputusan

* **Bug Backend Ditemukan:** **0 bug blocker** (seluruh alur API Gateway, validasi, database Supabase, enkripsi Web Push VAPID, auto-cleanup `404`/`410`, dan background worker 60 detik berjalan sesuai spesifikasi).
* **Hasil Integrasi:** Seluruh jalur backend, aset HTTPS (`/reminder/`, `/sw.js`, `/api/notifications/public-key`), dan worker 60 detik lulus verifikasi E2E dan telah berjalan di Production `https://mojiji.web.id` pada rilis `v1.2.0`.
