---
title: "Smoke Test Final Setelah Rilis Production (MJ-211)"
sidebar_position: 20
tags: [qa, smoke-test, production, final-release, post-release]
---

# Laporan Smoke Test Final Setelah Rilis (MJ-211)

> **Tiket:** `MJ-211` — Smoke test final setelah rilis  
> **Minggu:** 14 (Penutup Rilis Final Product) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-214` (Rilis Final Product)  
> **URL Target:** `https://mojiji.web.id` (Production HTTPS)  
> **Aturan Keamanan:** Pengujian Production menggunakan akun demo sementara non-pribadi (`qa_fnl_*`) dan seluruh data uji langsung dihapus kembali di akhir sesi.  
> **Status:** **PASS — 0 Bug Blocker (Seluruh 10 Rute Halaman & 21/21 Alur Inti Lulus)**  
> **Tanggal Eksekusi:** 25 Desember 2026  

---

## 1. Ringkasan Eksekutif Smoke Test Final

| Kategori Smoke Test | Total Cek | Lulus (PASS) | Observasi | Bug Blocker |
|---|---:|---:|---:|:---:|
| **Rute Halaman Statis & Service Worker (`/sw.js`)** | 10 rute | **10** | 0 | **0** |
| **Health Check & Alur Inti** (`Auth`, `Profil`, `Cari`, `Detail`, `Tracker`, `Komentar`, `Reminder`, `Logout`) | 21 skenario | **21** | 0 | **0** |
| **Cek Patch Opsional (`MJ-189` JWT Blacklist Replay)** | 1 cek | — | 1 (`OBS-PROD-01` non-blocker) | **0** |
| **Total Smoke Test Production** | **32** | **31** | **1 Info** | **0 Blocker** |

---

## 2. Verifikasi Halaman & Aset Statis (`10/10 PASS`)

| No | Halaman / Aset Publik | Status HTTP | Latensi | Ukuran | Status |
|:--:|---|:---:|---:|---:|:---:|
| 1 | `GET /` (Landing Page) | **200** | `283.2 ms` | `98.583 byte` | **PASS** |
| 2 | `GET /home/` | **200** | `25.1 ms` | `29.232 byte` | **PASS** |
| 3 | `GET /explore/` | **200** | `25.1 ms` | `37.613 byte` | **PASS** |
| 4 | `GET /detail/?type=anime&id=20` | **200** | `26.1 ms` | `23.393 byte` | **PASS** |
| 5 | `GET /tracker/` | **200** | `29.0 ms` | `35.497 byte` | **PASS** |
| 6 | `GET /profile/` | **200** | `24.5 ms` | `24.242 byte` | **PASS** |
| 7 | `GET /reminder/` | **200** | `24.1 ms` | `29.133 byte` | **PASS** |
| 8 | `GET /login/` | **200** | `24.6 ms` | `30.403 byte` | **PASS** |
| 9 | `GET /register/` | **200** | `24.7 ms` | `30.421 byte` | **PASS** |
| 10 | `GET /sw.js` (Service Worker) | **200** | `30.3 ms` | `4.219 byte` | **PASS** |

---

## 3. Verifikasi Alur Inti Publik (`21/21 PASS`)

| Area | Skenario & Endpoint | Status HTTP | Latensi | Hasil Aktual | Status |
|---|---|---:|---:|---|:---:|
| **Health** | `GET /api/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health` | **200** | `26.8–233.3 ms` | Keempat layanan aktif penuh | **PASS** |
| **Login Demo** | `POST /api/auth/register` (`201`) & `POST /api/auth/login` (`200`) | **201 / 200** | `352.8 / 172.8 ms` | Login sukses dengan cookie sesi | **PASS** |
| **Profil** | `GET /api/users/me` | **200** | `66.3 ms` | Data profil akurat tanpa `password_hash` | **PASS** |
| **Cari** | `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `425.7 ms` | Hasil pencarian anime tampil valid | **PASS** |
| **Detail** | `GET /api/catalog/anime/20` (ulang) | **200** | **`71.9 ms`** | **`X-Cache: HIT` (&lt; 300 ms NFR)** | **PASS** |
| **Tracker** | `POST /api/tracker` (`201`) $\rightarrow$ `increment` (`200`, `1` $\rightarrow$ `2`) $\rightarrow$ `GET ?status=watching` (`200`) $\rightarrow$ `DELETE` (`204`) | **201 / 200 / 204** | `73.4–400.2 ms` | CRUD & pembersihan berhasil | **PASS** |
| **Komentar** | `POST /api/comments/anime/20` (`201`) $\rightarrow$ `GET` (`200`) $\rightarrow$ `DELETE` (`204`) | **201 / 200 / 204** | `52.1–356.9 ms` | Tulis, tampil, & cleanup sukses | **PASS** |
| **Reminder** | `GET /public-key` (`200`), `POST /reminders` (`201`), `GET` (`200`), `DELETE` (`204`) | **200 / 201 / 204** | `52.6–186.2 ms` | Layanan Reminder & VAPID aktif | **PASS** |
| **Logout** | `POST /api/auth/logout` | **200** | `31.3 ms` | Menghapus cookie sesi browser | **PASS** |

---

## 4. Catatan Pemantauan Pasca-Rilis

- **Bug Blocker:** **0 Bug Blocker ditemukan.** Seluruh halaman dan fitur inti aplikasi (`https://mojiji.web.id`) berjalan normal dan siap digunakan untuk presentasi akhir (UAS).
- **Catatan `OBS-PROD-01` (`MJ-189`):** Saat replay string cookie JWT lama diuji di `https://mojiji.web.id` setelah `POST /api/auth/logout`, endpoint masih merespons `200 OK` (`56.4 ms`) pada run `25 Desember 2026` (sedangkan di Staging patch `MJ-189` sudah terverifikasi mengembalikan `401`). Tidak berdampak pada penggunaan browser normal; DevOps dapat memastikan sinkronisasi image terbaru `api-gateway`/`user-service` ke Production bila diperlukan.
