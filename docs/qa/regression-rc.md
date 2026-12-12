---
title: "Regression Penuh Release Candidate (RC) di Staging"
sidebar_position: 13
tags: [qa, regression, release-candidate, staging, mvp, sprint-2]
---

# Laporan Pengujian MJ-159 — Regression Penuh Release Candidate (Staging)

> **Tiket:** `MJ-159` — Regression penuh Release Candidate di staging  
> **Minggu:** 11 (Sprint 2) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-153` (Technical review backend — Merged `683d6be`), `MJ-150`/`151`/`fix` (`06f036c`), `MJ-158` (`f58bc35`)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`) — Commit Basis `develop` (`f58bc35`)  
> **Referensi Paket Regression:** `tests/api/mojiji.postman_collection.json` + cakupan Sprint 2 (`US-005`, `US-006`, `US-010`, `US-011`)  
> **Status:** **PASS (API & Aset Web Staging Siap RC; 0 Bug Blocker)**  
> **Tanggal Eksekusi:** 12 Desember 2026  

---

## 1. Ringkasan Eksekutif Regression RC

Pengujian regresi penuh dilakukan terhadap tumpukan **Staging** mencakup seluruh fitur **MVP (Sprint 1)** dan **Sprint 2** (`Komentar`, `Profil`, `Dark/Light Mode`, `Manual Reminder`).

| Domain Pengujian | Total Cek | Lulus (PASS) | Observasi / Info | Bug Blocker |
|---|---:|---:|---:|:---:|
| **Aset Halaman Statis & Service Worker (`/sw.js`)** | 10 rute | **10** | 0 | **0** |
| **Core API MVP + Sprint 2 (Auth, Catalog, Tracker, Comments, Reminder)** | 34 skenario fungsional & keamanan | **34** | 0 | **0** |
| **Health Route Opsional (`/api/catalog/health`)** | 1 rute | 0 | 1 (`404` non-bug; health di `/health`) | **0** |
| **Total Cakupan Otomatis Staging RC** | **45** | **44** | **1 Info** | **0 Blocker** |

---

## 2. Verifikasi Ketersediaan Aset Frontend Statis & PWA/SW (`10/10 PASS`)

Seluruh rute hasil ekspor statis Next.js (`output: "export"`) dan skrip Service Worker di Caddy Staging merespons `HTTP 200 OK`:

| No | Rute / Aset Staging | Status HTTP | Latensi | Ukuran | Status |
|:--:|---|:---:|---:|---:|:---:|
| 1 | `GET /` (Landing Page) | **200** | `412.3 ms` | `87.550 byte` | **PASS** |
| 2 | `GET /home/` | **200** | `50.9 ms` | `20.592 byte` | **PASS** |
| 3 | `GET /explore/` | **200** | `57.3 ms` | `28.669 byte` | **PASS** |
| 4 | `GET /detail/?type=anime&id=20` | **200** | `63.1 ms` | `14.663 byte` | **PASS** |
| 5 | `GET /tracker/` | **200** | `61.9 ms` | `26.371 byte` | **PASS** |
| 6 | `GET /profile/` | **200** | `55.5 ms` | `16.018 byte` | **PASS** |
| 7 | `GET /reminder/` | **200** | `50.6 ms` | `19.513 byte` | **PASS** |
| 8 | `GET /login/` | **200** | `74.4 ms` | `29.293 byte` | **PASS** |
| 9 | `GET /register/` | **200** | `62.8 ms` | `29.311 byte` | **PASS** |
| 10 | `GET /sw.js` (Service Worker) | **200** | `48.8 ms` | `4.219 byte` | **PASS** |

---

## 3. Verifikasi Paket Regression API Penuh (MVP + Sprint 2)

Pengujian dijalankan berurutan dengan akun uji dummy sementara (`qa_rc_*`), lalu dibersihkan otomatis di akhir run:

### 3.1 Health Check Layanan
| Endpoint | Status | Latensi | Status |
|---|:---:|---:|:---:|
| `GET /api/health` (API Gateway) | **200** | `59.3 ms` | **PASS** |
| `GET /api/comments/health` (Interaction Service) | **200** | `63.0 ms` | **PASS** |
| `GET /api/notifications/health` (Notification Service) | **200** | `67.4 ms` | **PASS** |
| `GET /api/catalog/health` | **404** | `174.0 ms` | **Info (`OBS-RC-01`)** |

### 3.2 Auth & Profil (`US-007`, `US-002`, `US-010`)
| Skenario Uji | Status | Latensi | Verifikasi Kontrak & Keamanan |
|---|:---:|---:|---|
| `POST /api/auth/register` (Akun baru dummy) | **201** | `436.8 ms` | Akun dibuat, bebas `password_hash` |
| `POST /api/auth/register` (Email duplikat) | **409** | `78.8 ms` | Ditolak `CONFLICT` |
| `POST /api/auth/login` (Password salah) | **401** | `193.8 ms` | Ditolak `UNAUTHORIZED` |
| `POST /api/auth/login` (Valid) | **200** | `504.2 ms` | Cookie `mojiji_session` berflag `HttpOnly` & `Secure` |
| `GET /api/users/me` | **200** | `115.7 ms` | Memuat `createdAt`, bebas `password_hash` |

### 3.3 Catalog & Redis Cache (`US-001`, `US-008`)
| Skenario Uji | Status | Latensi | Header `X-Cache` | Hasil |
|---|:---:|---:|:---:|---|
| `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `774.3 ms` | `MISS` | **PASS** |
| `GET /api/catalog/search?type=anime&q=zzzxxyyqq123456` | **200** | `320.1 ms` | — | `data: []` (**PASS**) |
| `GET /api/catalog/anime/20` (Req 1) | **200** | `91.8 ms` | `HIT` | **PASS** |
| `GET /api/catalog/anime/20` (Req 2 Cache HIT) | **200** | **`71.4 ms`** | **`HIT`** | **PASS (&lt; 300 ms)** |
| `GET /api/catalog/anime/0` (ID Invalid) | **400** | `68.6 ms` | — | **PASS** |
| `GET /api/catalog/anime/999999999` (Not Found) | **404** | `1051.0 ms` | — | **PASS (`NOT_FOUND`)** |

### 3.4 Tracker (`US-003`, `US-004`, `US-009`)
| Skenario Uji | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `POST /api/tracker` (Naruto ID 20, `watching`, `progress: 1`) | **201** | `475.4 ms` | **PASS** |
| `GET /api/tracker?status=watching` | **200** | `93.1 ms` | **PASS** |
| `POST /api/tracker/:id/increment` (`1` $\rightarrow$ `2`) | **200** | `344.8 ms` | **PASS** |
| `PATCH /api/tracker/:id/status` (`completed`) | **200** | `170.8 ms` | **PASS** |
| `GET /api/tracker/00000000-0000-0000-0000-000000000000` | **404** | `300.1 ms` | **PASS (Isolasi)** |

### 3.5 Komentar (`US-005`) & Reminder (`US-006`)
| Skenario Uji | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `POST /api/comments/anime/20` (Komentar valid) | **201** | `616.1 ms` | **PASS** |
| `GET /api/comments/anime/20` (Baca daftar) | **200** | `148.6 ms` | **PASS (komentar baru tampil)** |
| `POST /api/comments/anime/20` (`"   "` kosong) | **400** | `65.1 ms` | **PASS (`VALIDATION_ERROR`)** |
| `POST /api/comments/anime/20` (501 karakter) | **400** | `75.5 ms` | **PASS (`VALIDATION_ERROR`)** |
| `DELETE /api/comments/:id` (Cleanup milik sendiri) | **204** | `178.4 ms` | **PASS** |
| `GET /api/notifications/public-key` | **200** | `61.1 ms` | **PASS** |
| `POST /api/notifications/reminders` (`T+25s` &lt; +1 menit) | **400** | `116.9 ms` | **PASS (`VALIDATION_ERROR`)** |
| `POST /api/notifications/reminders` (`T+5m`) | **201** | `290.4 ms` | **PASS** |
| `GET /api/notifications/reminders?status=pending` | **200** | `480.8 ms` | **PASS** |
| `DELETE /api/notifications/reminders/:id` (Cleanup) | **204** | `88.8 ms` | **PASS** |

### 3.6 Cleanup & Uji Akses Tanpa Sesi
| Skenario Uji | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `DELETE /api/tracker/:id` (Cleanup item tracker) | **204** | `104.1 ms` | **PASS** |
| `POST /api/auth/logout` | **200** | `65.3 ms` | **PASS** |
| `GET /api/tracker` (Tanpa sesi) | **401** | `60.5 ms` | **PASS** |
| `POST /api/comments/anime/20` (Tanpa sesi) | **401** | `56.2 ms` | **PASS** |
| `GET /api/notifications/reminders` (Tanpa sesi) | **401** | `59.5 ms` | **PASS** |

---

## 4. Cakupan Pengujian Manual UI & Observasi

1. **Basis Pengujian UI Desktop & Mobile:**
   - Alur inti MVP terverifikasi pada [`regression-m8.md`](arsip-tiket/regression-m8.md) (8/8 Desktop & Mobile PASS).
   - Fitur Sprint 2 (`US-005` Komentar UI, `US-010` Profil, `US-011` Dark/Light Mode) terverifikasi pada [`hasil-sprint2.md`](hasil-sprint2.md) (12/12 PASS).
   - Fitur `US-006` Reminder (API & worker Staging) terverifikasi pada [`hasil-reminder.md`](hasil-reminder.md), dengan 1 catatan pengecekan pop-up visual Chrome saat demo/staging interaktif.
2. **Observasi Non-Blocker (`OBS-RC-01`):**
   - `GET /api/catalog/health` mengembalikan `404` karena `catalog-service` mendaftarkan health check di `/health` dan `/api/health`, berbeda dengan `interaction-service` (`/api/comments/health`) dan `notification-service` (`/api/notifications/health`). Tidak memengaruhi fungsi pengguna maupun health check gateway `/api/health`.

---

## 5. Kesimpulan RC Staging
Release Candidate pada `develop` (`f58bc35`) dinyatakan **STABIL & LAYAK** menuju rapat laporan Sprint 2 (`MJ-160`) serta penandaan tag RC oleh DevOps (`MJ-163`), dengan **0 bug blocker terbuka**.
