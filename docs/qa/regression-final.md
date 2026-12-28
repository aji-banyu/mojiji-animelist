---
title: "Regression Penuh Final Release Candidate (MJ-194)"
sidebar_position: 18
tags: [qa, regression, final-rc, staging, handoff, docusaurus]
---

# Laporan Pengujian Regression Penuh Final RC (MJ-194)

> **Tiket:** `MJ-194` — Regression penuh Final RC  
> **Minggu:** 13 (Final Release Candidate) | **Role:** QA (Nadia)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`) — Basis `develop` (`e193f9d`)  
> **Paket Regression:** `tests/api/mojiji.postman_collection.json` + Cakupan Penuh MVP & Sprint 2  
> **Status:** **PASS / QA SIGN-OFF FINAL RC (0 Bug Blocker Terbuka)**  
> **Tanggal Eksekusi:** 20 Desember 2026  

---

## 1. Ringkasan Eksekutif Final RC

Pengujian regresi penuh Final Release Candidate (RC) di Staging memverifikasi seluruh fitur **MVP** (`US-007`, `US-002`, `US-001`, `US-008`, `US-003`, `US-004`, `US-009`) dan **Sprint 2** (`US-005`, `US-010`, `US-011`, `US-006`) dalam satu alur berurutan tanpa error kritikal:

| Domain Pengujian | Total Cek | Lulus (PASS) | Observasi | Bug Blocker |
|---|---:|---:|---:|:---:|
| **Rute Web Statis & Service Worker (`/sw.js`)** | 10 rute | **10** | 0 | **0** |
| **Health Check 4 Layanan** (`Gateway`, `Catalog`, `Interaction`, `Notification`) | 4 endpoint | **4** | 0 | **0** |
| **Skenario Fungsional & Keamanan API (MVP + Sprint 2)** | 32 skenario | **32** | 0 | **0** |
| **Cek Security Hardening Opsional (`OBS-PROD-01` JWT Replay)** | 1 cek | — | 1 (`OPEN` Non-Blocker) | **0** |
| **Total Eksekusi Staging Final RC** | **47** | **46** | **1 Info/Hardening** | **0 Blocker** |

---

## 2. Verifikasi Aset Halaman Web Statis & PWA (`10/10 PASS`)

| No | Rute / Aset Staging | Status HTTP | Latensi | Ukuran | Status |
|:--:|---|:---:|---:|---:|:---:|
| 1 | `GET /` (Landing Page) | **200** | `188.3 ms` | `98.583 byte` | **PASS** |
| 2 | `GET /home/` | **200** | `30.4 ms` | `29.232 byte` | **PASS** |
| 3 | `GET /explore/` | **200** | `182.8 ms` | `37.613 byte` | **PASS** |
| 4 | `GET /detail/?type=anime&id=20` | **200** | `26.5 ms` | `23.393 byte` | **PASS** |
| 5 | `GET /tracker/` | **200** | `27.2 ms` | `35.497 byte` | **PASS** |
| 6 | `GET /profile/` | **200** | `27.3 ms` | `24.242 byte` | **PASS** |
| 7 | `GET /reminder/` | **200** | `29.2 ms` | `29.133 byte` | **PASS** |
| 8 | `GET /login/` | **200** | `24.7 ms` | `30.403 byte` | **PASS** |
| 9 | `GET /register/` | **200** | `26.6 ms` | `30.421 byte` | **PASS** |
| 10 | `GET /sw.js` | **200** | `27.8 ms` | `4.219 byte` | **PASS** |

---

## 3. Verifikasi Paket Regression API Penuh (`36/36 Fungsional PASS`)

### 3.1 Health Check Seluruh Layanan (`4/4 PASS`)
| Endpoint | Status | Latensi | Status |
|---|:---:|---:|:---:|
| `GET /api/health` (API Gateway) | **200** | `26.6 ms` | **PASS** |
| `GET /api/catalog/health` (Catalog Service) | **200** | `86.6 ms` | **PASS** |
| `GET /api/comments/health` (Interaction Service) | **200** | `32.0 ms` | **PASS** |
| `GET /api/notifications/health` (Notification Service) | **200** | `28.9 ms` | **PASS** |

### 3.2 Auth & Profil (`US-007`, `US-002`, `US-010`)
| Skenario | Status | Latensi | Verifikasi Keamanan |
|---|:---:|---:|---|
| `POST /api/auth/register` (Akun baru `qa_frc_*`) | **201** | `431.8 ms` | Akun tersimpan, bebas `password_hash` |
| `POST /api/auth/register` (Duplikat) | **409** | `56.7 ms` | Ditolak `CONFLICT` |
| `POST /api/auth/login` (Password salah) | **401** | `217.2 ms` | Ditolak `UNAUTHORIZED` |
| `POST /api/auth/login` (Valid) | **200** | `179.0 ms` | Cookie berflag `HttpOnly` & `Secure` |
| `GET /api/users/me` | **200** | `73.1 ms` | Memuat `createdAt`, bebas `password_hash` |

### 3.3 Catalog & Redis Cache (`US-001`, `US-008`)
| Skenario | Status | Latensi | Header `X-Cache` | Hasil |
|---|:---:|---:|:---:|---|
| `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `568.5 ms` | `MISS` | **PASS** |
| `GET /api/catalog/search?type=anime&q=zzzxxyyqq123456` | **200** | `666.9 ms` | — | `data: []` (**PASS**) |
| `GET /api/catalog/anime/20` (Req 1) | **200** | `50.9 ms` | `HIT` | **PASS** |
| `GET /api/catalog/anime/20` (Req 2 Cache HIT) | **200** | **`50.3 ms`** | **`HIT`** | **PASS (&lt; 300 ms)** |
| `GET /api/catalog/manga/11` | **200** | `654.7 ms` | `MISS` | **PASS** |
| `GET /api/catalog/anime/0` (ID Invalid) | **400** | `32.5 ms` | — | **PASS** |
| `GET /api/catalog/anime/999999999` (Not Found) | **404** | `960.7 ms` | — | **PASS (`NOT_FOUND`)** |

### 3.4 Tracker (`US-003`, `US-004`, `US-009`)
| Skenario | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `POST /api/tracker` (Naruto ID 20, `watching`, `1`) | **201** | `343.3 ms` | **PASS** |
| `GET /api/tracker?status=watching` | **200** | `64.8 ms` | **PASS** |
| `POST /api/tracker/:id/increment` (`1` $\rightarrow$ `2`) | **200** | `108.8 ms` | **PASS** |
| `PATCH /api/tracker/:id/status` (`completed`) | **200** | `156.7 ms` | **PASS** |
| `GET /api/tracker/00000000-0000-0000-0000-000000000000` | **404** | `57.0 ms` | **PASS (Isolasi)** |

### 3.5 Komentar (`US-005`) & Reminder (`US-006`)
| Skenario | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `POST /api/comments/anime/20` (Valid) | **201** | `625.9 ms` | **PASS** |
| `GET /api/comments/anime/20` | **200** | `156.5 ms` | **PASS** |
| `POST /api/comments/anime/20` (`"   "` kosong) | **400** | `42.1 ms` | **PASS (`VALIDATION_ERROR`)** |
| `POST /api/comments/anime/20` (501 karakter) | **400** | `32.0 ms` | **PASS (`VALIDATION_ERROR`)** |
| `DELETE /api/comments/:id` (Cleanup) | **204** | `110.7 ms` | **PASS** |
| `GET /api/notifications/public-key` | **200** | `31.5 ms` | **PASS** |
| `POST /api/notifications/reminders` (`T+25s`) | **400** | `62.3 ms` | **PASS (`VALIDATION_ERROR`)** |
| `POST /api/notifications/reminders` (`T+10m`) | **201** | `386.1 ms` | **PASS** |
| `GET /api/notifications/reminders?status=pending` | **200** | `254.6 ms` | **PASS** |
| `DELETE /api/notifications/reminders/:id` (Cleanup) | **204** | `284.5 ms` | **PASS** |

### 3.6 Cleanup & Uji Proteksi Akses Tanpa Sesi
| Skenario | Status | Latensi | Hasil |
|---|:---:|---:|---|
| `DELETE /api/tracker/:id` | **204** | `86.2 ms` | **PASS** |
| `POST /api/auth/logout` | **200** | `33.7 ms` | **PASS** |
| `GET /api/tracker` (Tanpa sesi) | **401** | `28.4 ms` | **PASS** |
| `POST /api/comments/anime/20` (Tanpa sesi) | **401** | `24.7 ms` | **PASS** |
| `GET /api/notifications/reminders` (Tanpa sesi) | **401** | `28.8 ms` | **PASS** |

---

## 4. Pelaporan Bug & Observasi Final RC

| ID | Tingkat | Status | Catatan |
|---|---|:---:|---|
| **OBS-PROD-01** | **Rendah** (Security Hardening) | **OPEN (Non-Blocker)** | Replay manual string cookie JWT lama ke `/api/tracker` setelah `POST /api/auth/logout` masih merespons `200 OK` (`51.5 ms`) karena validasi *stateless JWT* sampai TTL habis; browser normal sudah menghapus cookie dari `Set-Cookie`. |
| **OBS-S2-02 & OBS-REM-01** | **Rendah / Sedang** | **Terjadwal `MJ-196`** | Pelengkapan file `.png` screenshot UI/Postman di `test-evidence/screenshots/` serta cek visual pop-up browser pada tahap penutupan `MJ-195`/`MJ-196`. |

---

## 5. Handoff Resmi QA ke DevOps (`MJ-197`)

> **Kepada:** Aji (**DevOps**)  
> **Dari:** Nadia (**QA**)  
> **Tiket Terkait:** `MJ-194` $\rightarrow$ `MJ-195` (Verifikasi AC Akhir) $\rightarrow$ `MJ-197` (Final RC Tag & Deploy)  
> **Pesan Handoff:**  
> *"Regression penuh Final RC di Staging (`MJ-194`) telah selesai dijalankan dengan hasil **10/10 aset web `200 OK`** dan **36/36 skenario fungsional & keamanan API PASS** (termasuk `4/4` endpoint health dan `X-Cache: HIT` `50.3 ms`), dengan **0 bug blocker terbuka**. QA melanjutkan ke tiket `MJ-195` (Verifikasi AC semua User Story & NFR) sebagai kelengkapan akhir sebelum tag Final RC (`MJ-197`)."*
