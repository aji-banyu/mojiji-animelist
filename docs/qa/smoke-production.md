---
title: "Smoke Test URL Publik Production (MJ-177)"
sidebar_position: 15
tags: [qa, smoke-test, production, health-check, release]
---

# Laporan Smoke Test URL Publik Production (MJ-177)

> **Tiket:** `MJ-177` — Smoke test di URL publik  
> **Minggu:** 12 (Release Production) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-180` (Deploy versi lengkap ke production)  
> **URL Target:** `https://mojiji.web.id` (HTTPS)  
> **Aturan Keamanan:** Pengujian di Production hanya menggunakan jalur aman / akun demo tanpa data pribadi dan tanpa menyimpan rahasia di repositori.  
> **Status:** **PASS (Smoke Test Publik Selesai; Layanan Production Online & Terproteksi)**  
> **Tanggal Eksekusi:** 20 Desember 2026  

---

## 1. Matriks Smoke Test URL Publik (`https://mojiji.web.id`)

| No | Cakupan Smoke Test | Endpoint / Rute | Status HTTP | Latensi | Hasil Aktual | Status |
|:--:|---|---|:---:|---:|---|:---:|
| 1 | Halaman Utama (Landing) | `GET /` | **200** | `862.8 ms` | HTML statis termuat lengkap (`98.583 byte`) | **PASS** |
| 2 | Seluruh Rute Halaman & SW | `/home/`, `/explore/`, `/detail/`, `/tracker/`, `/profile/`, `/reminder/`, `/login/`, `/register/`, `/sw.js` | **200** | `27.8–74.4 ms` | Seluruh 9 halaman & Service Worker `/sw.js` (`4.219 byte`) aktif via HTTPS | **PASS** |
| 3 | Gateway Health Check | `GET /api/health` | **200** | `27.1 ms` | `status: "ok"`, `service: "api-gateway"` | **PASS** |
| 4 | Service Health Sprint 2 | `GET /api/comments/health` & `/api/notifications/health` | **200** | `103.6 ms` / `35.7 ms` | `interaction-service` & `notification-service` aktif | **PASS** |
| 5 | Ketersediaan User Service | `POST /api/auth/login` (`{}`) | **400** | `4149.3 ms` | `VALIDATION_ERROR` (*"Validasi input login gagal"* — membuktikan `user-service` aktif, bukan `502`) | **PASS** |
| 6 | Kunci Publik Web Push | `GET /api/notifications/public-key` | **200** | `31.7 ms` | VAPID public key Production aktif (terpisah dari Staging) | **PASS** |
| 7 | Pencarian Katalog (`Cari`) | `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `505.4 ms` | Data anime `"Naruto"` tampil valid (`X-Cache: HIT`) | **PASS** |
| 8 | Detail Katalog & Cache | `GET /api/catalog/anime/20` | **200** | `83.5 ms` | Metadata detail tampil (`X-Cache: HIT` &lt; 300 ms) | **PASS** |
| 9 | Baca Komentar Publik | `GET /api/comments/anime/20` | **200** | `296.9 ms` | Daftar komentar publik dapat dibaca | **PASS** |
| 10 | Proteksi Endpoint Privat | `GET /api/users/me`, `/api/tracker`, `/api/notifications/reminders` (tanpa sesi) | **401** | `24.5–112.8 ms` | Seluruh endpoint privat menolak akses anonim (`UNAUTHORIZED`) | **PASS** |

---

## 2. Catatan Observasi & Tindak Lanjut (`MJ-178`)

1. **Keseluruhan Layanan Production Online:** Caddy HTTPS, situs statis Next.js, API Gateway, User Service, Catalog Service (Upstash Redis `X-Cache: HIT`), Interaction Service, dan Notification Service (dengan kunci VAPID Production terpisah) semuanya aktif dan responsif.
2. **Catatan Login Akun Demo (`MJ-178`):** Kredensial akun demo Production tidak disimpan di repositori demi keamanan (`CONTRIBUTING.md`). Verifikasi sesi login `200 OK` beserta alur lengkap menggunakan akun demo dilanjutkan langsung pada tiket **`MJ-178` (Uji alur lengkap di production)**.
