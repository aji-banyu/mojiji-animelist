---
title: "Laporan Pengujian Reminder & Web Push (US-006)"
sidebar_position: 12
tags: [qa, reminder, web-push, notification, sprint-2, us-006]
---

# Laporan Pengujian MJ-158 — Pengujian Fitur Reminder (US-006)

> **Tiket:** `MJ-158` — Tes Reminder (US-006)  
> **Minggu:** 11 (Sprint 2) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-154` (Uji alur Reminder ujung ke ujung — Backend)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Referensi AC:** `docs/api/notification.md` (`AC-006-01` s.d. `AC-006-08`)  
> **Status:** **PASS (API & Worker Live Staging + Audit Kode UI); Pop-up Browser Interaktif Dijadwalkan Verifikasi di Uji RC (`MJ-159`)**  
> **Tanggal Eksekusi:** 12 Desember 2026  

---

## 1. Matriks Pengujian Acceptance Criteria US-006

| ID AC | Skenario | Hasil API & Worker Live Staging | Verifikasi Kode UI / Keterangan Browser | Status |
|---|---|---|---|:---:|
| **AC-006-01** | Permintaan izin notifikasi, ambil VAPID key, & simpan subscription | `GET /sw.js` (`200`), `GET /api/notifications/public-key` (`200`), `POST /api/notifications/subscriptions` (`201` valid / `400` endpoint invalid) | `lib/pushNotification.js` meminta izin & mendaftarkan `/sw.js`; uji klik tombol *Allow* di browser Chrome lokal belum dijalankan agent (Chrome remote debugging nonaktif) | **PASS (API/Kode)** |
| **AC-006-02** | Buat pengingat valid ($\ge$ +1 menit) dengan catatan opsional | `POST /api/notifications/reminders` (`T+5m` & `T+65s`) $\rightarrow$ **`201 Created`** (`status: "pending"`, `sentAt: null`) | `ReminderFormCard.jsx` & `ReminderWorkspace.jsx` menyediakan preset waktu & form pesan opsional maks 250 karakter | **PASS (API/Kode)** |
| **AC-006-03** | Notifikasi muncul tepat waktu oleh cron worker & klik mengarah ke detail | Worker live Staging memproses pengingat `T+65s` pada **`+124s`** (`pending` $\rightarrow$ `failed` untuk endpoint FCM dummy). Pengiriman `201 -> sent` terverifikasi di `MJ-154` (`reminder-e2e.test.js`) | `public/sw.js` (`push` & `notificationclick`) menormalisasi `/detail` $\rightarrow$ `/detail/`. Pop-up visual OS nyata menunggu verifikasi Chrome interaktif | **PASS (Worker/SW)** |
| **AC-006-04** | Izin notifikasi ditolak (`denied`) tampil pesan ramah & tombol simpan nonaktif | — | Terverifikasi di `NotificationPermissionBanner.jsx` (banner alert *"Izin notifikasi diblokir oleh browser"*) & `ReminderFormCard.jsx` (`disabled` aktif saat `isPermissionDenied`) | **Verified (Kode UI)** |
| **AC-006-05** | Waktu di masa lalu / &lt; +1 menit (`+30 detik`) ditolak | `POST /api/notifications/reminders` (`T+30s`) $\rightarrow$ **`400 VALIDATION_ERROR`** (*"Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)"*) | `reminderUtils.js` (`validateScheduleDateTime`) memvalidasi di sisi klien | **PASS (API/Kode)** |
| **AC-006-06** | Akses endpoint pengingat tanpa login ditolak | `GET` & `POST /api/notifications/reminders` tanpa cookie $\rightarrow$ **`401 UNAUTHORIZED`** | `/reminder/` dibungkus `<AuthGuard>` (`apps/web/app/reminder/page.js`) | **PASS (API/Kode)** |
| **AC-006-07** | Hapus pengingat & isolasi lintas akun (User B vs User A) | User B `DELETE` $\rightarrow$ **`404 NOT_FOUND`**; User A `DELETE` $\rightarrow$ **`204 No Content`** | `ReminderListCard.jsx` mendukung pembatalan dengan konfirmasi | **PASS (API/Kode)** |
| **AC-006-08** | Fallback jika browser tidak mendukung Web Push / Service Worker | — | `NotificationPermissionBanner.jsx` & `ReminderWorkspace.jsx` menangani status `unsupported` & `insecure` tanpa crash | **Verified (Kode UI)** |

---

## 2. Hasil Verifikasi API, Subscription & Worker Live Staging (`12 Desember 2026`)

| Pengujian | Endpoint / Aksi | Status HTTP | Waktu | Hasil Aktual |
|---|---|---:|---:|---|
| Aset Halaman Reminder | `GET /reminder/` | **200** | `920.5 ms` | HTML statis tersedia (`19.513 byte`) |
| Service Worker HTTPS | `GET /sw.js` | **200** | `84.1 ms` | Skrip Service Worker siap (`4.219 byte`) |
| Health Service | `GET /api/notifications/health` | **200** | `122.3 ms` | `notification-service` aktif |
| VAPID Public Key (`AC-006-01`) | `GET /api/notifications/public-key` | **200** | `361.5 ms` | Kunci publik VAPID tersedia |
| Subscription Invalid (`AC-006-01`) | `POST /api/notifications/subscriptions` (URL invalid) | **400** | `93.6 ms` | `code: "VALIDATION_ERROR"` |
| Subscription Valid (`AC-006-01`) | `POST /api/notifications/subscriptions` (payload W3C dummy) | **201** | `115.5 ms` | `"Langganan notifikasi berhasil didaftarkan"` |
| Akses Anonim (`AC-006-06`) | `GET` / `POST /api/notifications/reminders` (tanpa cookie) | **401** | `130.4 ms` / `82.6 ms` | `code: "UNAUTHORIZED"` |
| Waktu &lt; +1 Menit (`AC-006-05`) | `POST /api/notifications/reminders` (`T+30s`) | **400** | `148.5 ms` | `code: "VALIDATION_ERROR"` |
| Buat Reminder (`AC-006-02`) | `POST /api/notifications/reminders` (`T+5m`) | **201** | `199.6 ms` | `status: "pending"`, `sentAt: null` |
| Worker Live 60 Detik (`AC-006-03`) | Jadwal `T+65s` dipantau tiap 15s via `GET /api/notifications/reminders?status=all` | **200** | `124s` | `15s..109s`: `pending` $\rightarrow$ **`124s`: `failed`** (karena endpoint FCM dummy; bukti cron worker mengeksekusi tepat waktu) |
| Isolasi & Cleanup (`AC-006-07`) | User B `DELETE` / User A `DELETE` | **404 / 204** | `110.9 ms` / `106.4 ms` | Data terisolasi dan terhapus bersih |

> [!NOTE]
> **Keterbatasan Uji Browser Otomatis:** Eksekusi browser agent melalui Chrome DevTools MCP tidak dapat terhubung karena remote debugging Chrome (`chrome://inspect/#remote-debugging` / `DevToolsActivePort`) belum diaktifkan di perangkat lokal. Oleh karena itu, verifikasi tampilan komponen UI dan Service Worker dilengkapi melalui pemeriksaan kode frontend, sedangkan pengujian pop-up OS Web Push nyata di Chrome disarankan dilakukan sekali pada uji manual RC (`MJ-159`).

---

## 3. Rekomendasi untuk Rapat Keputusan (`MJ-160`)

1. **Rekomendasi Status Fitur `US-006` (Manual Reminder):** **LANJUT (GO)** — tidak dikembalikan ke Backlog.
2. **Dasar Pertimbangan QA:**
   - Seluruh API (`public-key`, `subscriptions`, `reminders` CRUD), validasi waktu `+1 menit`, autentikasi, isolasi kepemilikan lintas pengguna, aset HTTPS (`/reminder/`, `/sw.js`), dan eksekusi background cron worker 60 detik di Staging sudah terbukti berjalan stabil (**0 bug blocker ditemukan**).
   - Komponen UI izin notifikasi (`default`, `granted`, `denied`, `unsupported`) dan penanganan `notificationclick` pada Service Worker telah sesuai AC `US-006`.
3. **Syarat Penutup Sebelum Rilis Production:**
   - Lakukan 1 kali verifikasi pop-up notifikasi Chrome/Android nyata pada tahap **MJ-159 (Regression penuh RC di Staging)** dan pastikan VAPID key production terpasang saat deploy.
