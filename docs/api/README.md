---
title: "Dokumentasi API & Microservices"
sidebar_label: "Pengantar & Peta API"
sidebar_position: 1
slug: /api
description: "Panduan resmi REST API dan 6 microservices backend Mojiji AnimeList: base URL produksi, autentikasi sesi JWT, format respons standar, dan peta referensi endpoint."
tags: [backend, api, microservices, rest-api, overview, v1.2.0]
---

# Dokumentasi API & Microservices

Halaman ini adalah titik masuk referensi resmi **REST API** dan layanan backend **Mojiji AnimeList** (rilis final **`v1.2.0`**). Seluruh permintaan publik dilayani melalui satu **API Gateway** di balik Caddy Reverse Proxy dengan format JSON terstandarisasi.

:::info[Base URL & Autentikasi Produksi]
Seluruh endpoint publik diakses melalui **`https://mojiji.web.id/api/*`** (Staging: `https://staging.mojiji.web.id/api/*`, Lokal: `http://localhost:4000/api/*`). Rute privat menggunakan cookie sesi **`HttpOnly`** (`mj_session` di Production, `mojiji_session` di Staging/Lokal) atau header `Authorization: Bearer <token>`.
:::

---

## 1. Peta 6 Microservices Backend

| Layanan | Prefix Publik (via Gateway) | Port (Prod / Dev) | Fokus Tanggung Jawab |
| :--- | :--- | :---: | :--- |
| **API Gateway** | `/api/health`, `/api/*` | `5000` / `4000` | Routing terpusat, sanitasi anti-spoofing, verifikasi JWT & blacklist Redis, injeksi `x-internal-key` |
| **User Service** | `/api/auth/*`, `/api/users/*` | `5001` / `4001` | Registrasi, login/logout, profil kustom, unggah media avatar/banner (`2 MB`), profil publik |
| **Catalog Service** | `/api/catalog/*` | `5002` / `4002` | Pencarian & detail anime/manga via Tenrai API v1, cache Upstash Redis (`HIT`/`MISS`/`STALE`) |
| **Tracker Service** | `/api/tracker/*` | `5003` / `4003` | Daftar watchlist pribadi, progres `+1`, perubahan status canonical, dan log aktivitas |
| **Interaction Service** | `/api/comments/*` *(alias `/api/interaction/*`)* | `5004` / `4004` | Komentar publik, thread balasan, stream realtime SSE (`/stream`), riwayat komentar pengguna |
| **Notification Service** | `/api/notifications/*` *(alias `/api/notification/*`)* | `5005` / `4005` | VAPID public key, langganan Web Push, CRUD pengingat manual, dan background worker 60 detik |

---

## 2. Navigasi Cepat Referensi API

| Kebutuhan | Dokumen Rujukan |
| :--- | :--- |
| Melihat spesifikasi endpoint Auth, User Profile, Catalog, dan Watchlist Tracker | [Kontrak API Inti](api-contract-mvp.md) |
| Integrasi komentar judul, balasan thread, dan SSE stream realtime | [API Interaction (Komentar)](interaction.md) |
| Integrasi pengingat manual, VAPID key, dan payload Service Worker Web Push | [API Notification & Web Push](notification.md) |
| Mengecek format JSON standar sukses/error, kode HTTP, dan konvensi layanan | [Standar Layanan & Respons](backend-task-breakdown.md) |
| Memahami model keamanan, anti-spoofing, isolasi data, dan pencabutan JWT Redis | [Keamanan Akses Data & Auth](keamanan.md) |
| Memeriksa strategi cache Redis, antrean rate limit Tenrai, dan performa live | [Performa Cache & Ketahanan](performa-dan-batas-hosting.md) & [Riset Tenrai API](tenrai-api-experiment.md) |
| Meninjau bukti pengujian Production `v1.2.0`, routing gateway, dan E2E reminder | [Verifikasi Production (v1.2.0)](cek-akhir-production.md), [Uji Routing Gateway](hasil-uji-routing-production.md), & [Uji E2E Reminder](hasil-uji-e2e-reminder.md) |

---

## 3. Struktur 3 Kelompok Dokumentasi Backend

### A. Kontrak API Publik
* **[Kontrak API Inti](api-contract-mvp.md):** Endpoint autentikasi, profil & unggah media, katalog anime/manga, watchlist tracker, log aktivitas, health check, dan contoh cURL.
* **[API Interaction (Komentar)](interaction.md):** Spesifikasi baca/tulis/hapus komentar, balasan thread, SSE realtime stream, anti-spam, dan riwayat komentar pengguna.
* **[API Notification & Web Push](notification.md):** Spesifikasi VAPID key, langganan PushSubscription, CRUD pengingat jadwal, payload `sw.js`, dan arsitektur worker 60 detik.

### B. Standar, Keamanan & Cache
* **[Standar Layanan & Respons](backend-task-breakdown.md):** Peta tanggung jawab 6 microservices, struktur payload sukses/error baku, dan pemetaan kode status HTTP.
* **[Keamanan Akses Data & Auth](keamanan.md):** Penegakan kepemilikan multi-tenant, sanitasi header gateway, cookie aman, rate limiting, fail-closed `INTERNAL_KEY`, dan blacklist JWT Redis.
* **[Riset Tenrai API](tenrai-api-experiment.md):** Hasil evaluasi awal struktur respons dan batas rate limit penyedia katalog eksternal Tenrai API v1.
* **[Performa Cache & Ketahanan](performa-dan-batas-hosting.md):** Konfigurasi TTL Redis (`1 jam` / `24 jam` / `7 hari` stale), pengukuran latensi live Production, uji paralel 8 request, dan mitigasi `429`/timeout.

### C. Laporan Uji & Verifikasi
* **[Uji Routing Gateway](hasil-uji-routing-production.md):** Verifikasi 46 skenario routing, gerbang `401` pada mutasi campuran, dan alur CRUD lintas 6 layanan di `https://mojiji.web.id`.
* **[Uji E2E Reminder](hasil-uji-e2e-reminder.md):** Pengujian alur pengingat ujung ke ujung termasuk enkripsi kriptografi Web Push (`aes128gcm` + VAPID ES256) dan auto-cleanup `404`/`410`.
* **[Verifikasi Production (v1.2.0)](cek-akhir-production.md):** Pemeriksaan akhir seluruh `/health`, proteksi rute privat, Redis cache `HIT`, dan kestabilan host VPS pada rilis final `v1.2.0`.

---
*Dikelola oleh Tim Backend Mojiji AnimeList.*
