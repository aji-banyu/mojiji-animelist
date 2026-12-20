---
title: "Monitoring & Retest Bug Production (MJ-179)"
sidebar_position: 17
tags: [qa, bug-tracking, retest, production, monitoring]
---

# Monitoring dan Retest Bug Production (MJ-179)

> **Tiket:** `MJ-179` — Pantau dan tes ulang bug dari production  
> **Minggu:** 12 (Stabilisasi Production) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-178` (`f5a2331`)  
> **URL Target:** `https://mojiji.web.id`  
> **Status:** **Selesai (0 Bug Blocker; 1 Observasi Low Terbuka untuk Tim Backend)**  
> **Tanggal Retest:** 20 Desember 2026  

---

## 1. Tujuan

Memantau seluruh temuan bug dan observasi yang muncul hingga pengujian Production (`MJ-177` & `MJ-178`), melakukan pengujian ulang (*retest*) di URL publik Production, memperbarui status setiap item, dan melaporkan sisa temuan terbuka kepada tim sebelum masuk Minggu 13 (Final Release Candidate).

---

## 2. Matriks Retest & Status Temuan Production (`20 Desember 2026`)

| ID Temuan | Sumber | Tingkat | Ringkasan Masalah | Hasil Retest Production (`https://mojiji.web.id`) | Status Akhir | Pemilik / Tindak Lanjut |
|---|---|:---:|---|---|---|:---:|
| **OBS-RC-01** | `MJ-159` | Info / Rendah | `GET /api/catalog/health` sebelumnya mengembalikan `404` | Setelah update routing `MJ-172` (`34c0998`), `GET /api/catalog/health` kini merespons **`200 OK`** (`189.8 ms`) | **RETEST PASS (CLOSED)** | Backend (`MJ-172`) |
| **BUG-002** | `MJ-069` / `087` | Sedang | Detail ID tidak ditemukan (`999999999`) sempat melempar `500` | `GET /api/catalog/anime/999999999` terkonfirmasi merespons **`404 NOT_FOUND`** di Production | **RETEST PASS (CLOSED)** | Backend (Syafii) |
| **NFR-CACHE** | `MJ-143` | Sedang | Pemantauan latensi Redis Cache HIT di Production (&lt; 300 ms) | `GET /api/catalog/anime/20` pada request berulang merespons **`200 OK`**, `X-Cache: HIT`, **`85.5 ms`** | **RETEST PASS (CLOSED)** | Backend & DevOps |
| **OBS-PROD-01** | `MJ-178` | **Rendah** (Security Hardening) | Token JWT sesi lama masih diterima bila cookie di-replay manual lewat skrip pasca-`logout` | `POST /api/auth/logout` mengirim `Set-Cookie` kedaluwarsa (`1970`, browser menghapus cookie), namun replay manual header Cookie JWT lama ke `/api/tracker` masih merespons **`200 OK`** (`182.5 ms`) | **OPEN (Non-Blocker)** | Backend (Syafii) — saran blacklist JWT di Redis (`MJ-189`) |
| **OBS-S2-02** | `MJ-142` | Rendah (Dokumentasi) | Berkas gambar screenshot `.png` UI/Postman belum terunggah di folder `test-evidence/screenshots/` | Masih berisi `.gitkeep` | **OPEN (Terjadwal M13)** | QA (Nadia) — dilengkapi di **`MJ-196`** |
| **OBS-REM-01** | `MJ-158` | Sedang (Verifikasi Browser) | Pop-up visual Web Push Chrome interaktif belum tereksekusi otomatis (Chrome DevTools remote debugging lokal nonaktif) | Endpoint `/sw.js`, `/public-key`, `/reminders` (`201`/`204`) aktif di Production; pop-up visual OS menunggu 1x cek Chrome | **OPEN (Terjadwal M13)** | QA (Nadia) — verifikasi saat **`MJ-194` / `MJ-196`** |

---

## 3. Detail Laporan Sisa Temuan Terbuka untuk Tim

### `OBS-PROD-01` — Replay Token JWT Pasca-Logout (*Stateless JWT Revocation*)
* **Tingkat:** Rendah (*Security Hardening*, tidak memengaruhi pengguna normal browser karena browser mematuhi `Set-Cookie` kedaluwarsa `Expires=Thu, 01 Jan 1970 00:00:00 GMT`).
* **Lingkungan:** Production (`https://mojiji.web.id`) — Retest `20 Desember 2026`.
* **Langkah Mengulang:**
  1. Login ke `POST /api/auth/login` dan simpan nilai cookie `mojiji_session`.
  2. Panggil `POST /api/auth/logout` (`200 OK`).
  3. Kirim permintaan `GET /api/tracker` dengan menyertakan kembali nilai cookie `mojiji_session` lama tersebut secara manual.
* **Hasil Aktual:** Server masih mengembalikan `200 OK` (`182.5 ms`) sampai masa berlaku JWT 7 hari habis.
* **Hasil yang Diharapkan (Rekomendasi Hardening):** Saat `/api/auth/logout`, ID token (`jti`) atau hash token disimpan sementara ke blacklist Redis dengan TTL sisa masa berlaku JWT, lalu dicek di `api-gateway`.
* **Pemilik:** Backend (Syafii) — dapat dipertimbangkan pada tiket stabilisasi backend Minggu 13 (`MJ-189`) jika masuk ruang lingkup.

---

## 4. Kesimpulan Pemantauan Production (Minggu 12)

1. **Bug Blocker / Kritis di Production:** **0 Bug Terbuka**.
2. **Stabilitas Layanan:** Seluruh 6 layanan di Production berjalan stabil tanpa error `500` maupun `502`.
3. **Kesiapan Minggu 13:** Siap melanjutkan penyiapan Final Release Candidate (`MJ-194`, `MJ-195`, `MJ-196`).
