---
title: "Laporan Uji Routing API Gateway Production"
sidebar_label: "Uji Routing Gateway"
sidebar_position: 9
description: "Hasil pengujian 46 skenario routing, anti-spoofing, gerbang autentikasi 401 untuk mutasi campuran, dan CRUD lintas 6 microservices pada mojiji.web.id."
tags: [backend, api-gateway, routing, security, production, testing, docusaurus]
---

# Laporan Uji Routing API Gateway Production

* **Pemilik:** Tim Backend Engineering
* **Tanggal Pengujian:** 20 Desember 2026 (verifikasi lanjutan live pada `v1.2.0`, 29 Desember 2026)
* **Target Pengujian:** `https://mojiji.web.id` + pengujian integrasi `services/api-gateway`

---

## 1. Ringkasan Hasil Pengujian

Pengujian mencakup **46 skenario** terhadap seluruh 6 layanan di balik API Gateway Production (`api-gateway`, `user-service`, `catalog-service`, `tracker-service`, `interaction-service`, dan `notification-service`):

| Kategori Uji | Jumlah Skenario | Hasil Production Awal | Tindak Lanjut |
| :--- | :---: | :---: | :--- |
| Health Check Lintas Service (`/api/*/health`) | 8 | **8/8 PASS (`200 OK`)** | Lengkap mencakup alias plural/singular |
| Rute Publik (`catalog`, `comments GET`, `public-profiles`, `public-key`) | 5 | **5/5 PASS (`200 OK`)** | Selaras dengan kontrak API |
| Gerbang Tamu & Anti-Spoofing (`x-user-id` & `x-internal-key` palsu) | 14 | **11/14 `401`**, **3/14 `403`** | Diperbaiki di `api-gateway` (`requireAuthForMutations`) |
| Registrasi, Login Case-Insensitive, & Profil (`PATCH /users/me`) | 4 | **4/4 PASS** | Cookie `mj_session` HttpOnly + Secure aktif |
| Rute Terlindungi Tracker, Comments, Notifications (CRUD + Cleanup) | 13 | **13/13 PASS** | `GET /api/tracker/activities` mengembalikan `{ activities, pagination }` |
| Logout, Invalidation Sesi, & Fallback `404 NOT_FOUND` | 2 | **2/2 PASS** | Sesi berakhir mengembalikan `401 UNAUTHORIZED` |

---

## 2. Rincian Pengujian Live Production (`https://mojiji.web.id`)

### 2.1 Rute Health & Publik

| No | Metode & Rute | Target Service | Status HTTP | Hasil |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `GET /api/health` | `api-gateway` | `200` | PASS |
| 2 | `GET /api/auth/health` | `user-service` | `200` | PASS |
| 3 | `GET /api/users/health` | `user-service` | `200` | PASS |
| 4 | `GET /api/catalog/health` | `catalog-service` | `200` | PASS |
| 5 | `GET /api/comments/health` & `/api/interaction/health` | `interaction-service` | `200` | PASS |
| 6 | `GET /api/notifications/health` & `/api/notification/health` | `notification-service` | `200` | PASS |
| 7 | `GET /api/catalog/search?type=anime&q=Naruto&limit=2` | `catalog-service` | `200` | PASS |
| 8 | `GET /api/catalog/anime/20` | `catalog-service` | `200` | PASS |
| 9 | `GET /api/comments/anime/20?page=1&limit=2` | `interaction-service` | `200` | PASS |
| 10 | `GET /api/users/public-profiles?ids=...` | `user-service` | `200` | PASS |
| 11 | `GET /api/notifications/public-key` | `notification-service` | `200` | PASS |

### 2.2 Gerbang Autentikasi & Anti-Spoofing (Tamu dengan Header Palsu)

Setiap request di bawah dikirim **tanpa cookie sesi**, namun menyertakan header palsu `x-user-id`, `x-user-name`, dan `x-internal-key` untuk memverifikasi `sanitizeHeaders` + `requireAuth`:

| Metode & Rute | Ekspektasi Kontrak | Hasil Production Awal | Hasil Pasca Perbaikan Gateway |
| :--- | :---: | :---: | :---: |
| `GET /api/users/me` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `PATCH /api/users/me` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `POST /api/users/me/media` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `GET /api/tracker` & `POST /api/tracker` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `GET /api/tracker/activities` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `GET /api/comments/me` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `POST /api/comments/anime/20` | `401 UNAUTHORIZED` | **`403 FORBIDDEN` (Temuan)** | **`401 UNAUTHORIZED` (PASS)** |
| `POST /api/interaction/comments` | `401 UNAUTHORIZED` | **`403 FORBIDDEN` (Temuan)** | **`401 UNAUTHORIZED` (PASS)** |
| `DELETE /api/comments/:id` | `401 UNAUTHORIZED` | **`403 FORBIDDEN` (Temuan)** | **`401 UNAUTHORIZED` (PASS)** |
| `POST /api/notifications/subscriptions` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `GET` / `POST /api/notifications/reminders` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |
| `GET /api/notification/reminders` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` |

### 2.3 Alur Terautentikasi Lintas 6 Service (Produksi)

Akun dummy sementara didaftarkan (`POST /api/auth/register` → `201`), masuk dengan email huruf besar (`POST /api/auth/login` → `200`, cookie `mj_session` aktif), lalu seluruh alur CRUD terverifikasi lulus dan dibersihkan:
* `user-service`: `GET /api/users/me` (`200`), `PATCH /api/users/me` (`200`), `POST /api/auth/logout` (`200`) + akses ulang tanpa cookie (`401`).
* `tracker-service`: `POST /api/tracker` (`201`), `GET /api/tracker?status=watching` (`200`), `POST /api/tracker/:id/increment` (`200`), `GET /api/tracker/activities` (`200`), `DELETE /api/tracker/:id` (`204`), `DELETE /api/tracker/activities` (`200`).
* `interaction-service`: `POST /api/comments/anime/20` (`201`), `GET /api/comments/me` (`200`), `DELETE /api/comments/:id` (`204`).
* `notification-service`: `POST /api/notifications/reminders` (`201`), `GET /api/notifications/reminders?status=pending` (`200`), `DELETE /api/notifications/reminders/:id` (`204`).
* Rute tidak dikenal `GET /api/unknown-route-check` → `404 NOT_FOUND`.

---

## 3. Temuan Bug & Perbaikan yang Diterapkan

* **Akar Masalah:** API Gateway sebelumnya tidak memasang middleware `requireAuth` untuk metode mutasi (`POST`/`DELETE`) pada prefix `/api/comments` dan `/api/interaction` (karena `GET` publik berbagi prefix yang sama). Akibatnya, saat `PROD_INTERNAL_KEY` aktif di Production, permintaan tamu ke `POST`/`DELETE /api/comments/*` lolos ke `interaction-service` tanpa `x-internal-key` dan ditolak `verifyInternalAccess` dengan `403 FORBIDDEN` sebelum sempat mencapai `requireAuth` (`401 UNAUTHORIZED`).
* **Perbaikan:**
  1. Menambahkan middleware `requireAuthForMutations` di `services/api-gateway/src/middlewares/authMiddleware.js` (meloloskan `GET`/`HEAD`/`OPTIONS` untuk pembacaan komentar & SSE stream publik, namun mewajibkan sesi login untuk metode mutasi).
  2. Memasang `app.use("/api/comments", requireAuthForMutations)` dan `app.use("/api/interaction", requireAuthForMutations)` di `services/api-gateway/src/index.js`.
  3. Menambahkan skenario unit test #7 di `services/api-gateway/tests/gateway.test.js` dan memverifikasi integrasi HTTP langsung pada gateway bahwa tamu yang memanggil `POST`/`DELETE` komentar serta `GET /api/comments/me` kini ditolak `401 UNAUTHORIZED`.

*(Status rilis: perbaikan gateway ini telah aktif di Production `https://mojiji.web.id` sejak rilis final **`v1.2.0`** dan terverifikasi kembali pada [cek-akhir-production.md](cek-akhir-production.md).)*
