---
title: "Laporan Pengujian Sprint 2 & Keputusan Reminder (US-006)"
sidebar_position: 14
tags: [qa, sprint-2, laporan-pengujian, reminder, release-candidate, handoff]
---

# Laporan Pengujian Sprint 2 dan Keputusan Fitur Reminder

> **Tiket:** `MJ-160` — Laporan Sprint 2 dan keputusan Reminder  
> **Minggu:** 11 (Penutup Fase Pengujian Sprint 2) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-158` (Tes Reminder `US-006` — `f58bc35`) & `MJ-159` (Regression Penuh RC Staging — `61fa859`)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Status:** **QA SIGN-OFF SPRINT 2 — REKOMENDASI REMINDER: LANJUT (GO)**  
> **Tanggal:** 13 Desember 2026  

---

## 1. Ringkasan Eksekutif & Cakupan Sprint 2

Sprint 2 (Minggu 9 s.d. Minggu 11) berfokus pada pengembangan dan pengujian fitur lanjutan di atas fondasi MVP:
1. **US-005 — Komentar Judul** (*Should Have*) — Baca publik, tulis & hapus komentar milik sendiri (`interaction-service`).
2. **US-010 — Halaman Profil Pengguna** (*Should Have*) — Informasi akun dari `GET /api/users/me` & ringkasan koleksi tracker.
3. **US-011 — Mode Tema Terang dan Gelap** (*Should Have*) — Toggle tema instan berbasis Zustand `themeStore` & persistensi `localStorage` (`mojiji_theme`).
4. **US-006 — Pengingat Manual & Web Push** (*Could Have*) — Izin notifikasi browser, Service Worker `/sw.js`, VAPID key, penjadwalan `>= +1 menit`, dan worker cron 60 detik (`notification-service`).
5. **Penguatan Kualitas & Otomasi:** Paket regression Postman berulang (`MJ-125`), konsolidasi Test Evidence MVP (`MJ-142`), dan benchmark 20 kata kunci Redis Cache (`MJ-143`).

| Metrik Kualitas Sprint 2 | Target | Hasil Aktual Staging | Status |
|---|---|:---:|:---:|
| **Skenario Fungsional Sprint 2 (`MJ-141`)** | 12 Skenario | **12 / 12 PASS** (Desktop, Mobile, API) | **TERPENUHI** |
| **Performa Pencarian Cache HIT (`MJ-143`)** | &lt; 300 ms (0 `429`) | **20 / 20 &lt; 300 ms** (rata-rata `79.7 ms`, 0 `429`) | **TERPENUHI** |
| **Aset Web Statis RC (`MJ-159`)** | 10 Rute + `/sw.js` `200` | **10 / 10 `200 OK`** | **TERPENUHI** |
| **Paket API Regression Penuh (`MJ-159`)** | MVP + Sprint 2 | **34 / 34 PASS** | **TERPENUHI** |
| **Bug Blocker / High Terbuka** | 0 Bug | **0 Bug Blocker Terbuka** | **TERPENUHI** |

---

## 2. Rekapitulasi Aktivitas QA Sprint 2 (Minggu 9 – Minggu 11)

| Minggu | Tiket | Aktivitas QA | Dokumen Artefak | Hasil |
|:---:|:---:|---|---|---|
| **M9** | `MJ-123` | Penyusunan 12 skenario tes Sprint 2 | [`skenario-sprint2.md`](skenario-sprint2.md) | **Selesai (PR #391)** |
| **M9** | `MJ-124` | Review AC Sprint 2 Frontend & Backend (`Q-124-01` s.d. `10`) | [`review-ac-sprint2.md`](review-ac-sprint2.md) | **Selesai (PR #392)** |
| **M9** | `MJ-125` | Paket regression Postman berulang (23 request + cleanup) | [`paket-regression-postman.md`](paket-regression-postman.md) | **Selesai (PR #393)** |
| **M10** | `MJ-141` | Tes UI & API Komentar, Profil, Dark/Light Mode | [`hasil-sprint2.md`](hasil-sprint2.md) | **12/12 PASS (PR #441)** |
| **M10** | `MJ-142` | Konsolidasi Test Evidence 7 User Story MVP | [`test-evidence/README.md`](test-evidence/README.md) | **Lengkap API (PR #442)** |
| **M10** | `MJ-143` | Benchmark 20 kata kunci Redis Cache + beban ringan | [`performa-cache.md`](performa-cache.md) | **20/20 &lt; 300 ms (PR #443)** |
| **M11** | `MJ-158` | Tes Reminder (`US-006`) API, subscription & worker 60s | [`hasil-reminder.md`](hasil-reminder.md) | **PASS API/Worker (PR #444)** |
| **M11** | `MJ-159` | Regression penuh Release Candidate di Staging | [`regression-rc.md`](regression-rc.md) | **44/44 + 1 Info (PR #445)** |
| **M11** | `MJ-160` | Laporan akhir Sprint 2 & keputusan Reminder | [`laporan-sprint2.md`](laporan-sprint2.md) | **FINAL** |

---

## 3. Status Bug Terbuka & Observasi Non-Blocker

Saat penutupan Sprint 2 di Staging, terdapat **0 bug blocker** yang menahan rilis, serta **4 catatan tindak lanjut minor/observasi** untuk diselesaikan sebelum atau pada verifikasi Production (Minggu 12–13):

| ID | Sumber | Tingkat | Deskripsi Temuan / Observasi | Tindak Lanjut & PIC |
|---|---|---:|---|---|
| **OBS-S2-01** | `MJ-141` | Info | `themeStore.js` memakai default `"dark"` saat `localStorage` kosong (sesuai `AC-011-N01`), bukan mengikuti preferensi OS. | **Sesuai AC Final** (tidak perlu diubah) |
| **OBS-S2-02** | `MJ-141` & `MJ-142` | Rendah | 1) Di kode `develop` `DetailComments.jsx`, pastikan bila ada integrasi API lanjutan frontend ikut ter-deploy.<br/>2) Folder `docs/qa/test-evidence/screenshots/` belum berisi file gambar `.png` UI/Postman. | Dika (`MJ-168`/`169`) & Nadia lengkapi gambar di **`MJ-196`** |
| **OBS-CACHE-01** | `MJ-143` | Rendah | Saat 10 request konkuren dilepas bersamaan dalam 1 ms (*burst*), 6/10 request mencatat `1140.5–1223.6 ms` (antrean TLS/koneksi), namun 0 `429` dan pencarian normal 20/20 di bawah `300 ms` (`79.7 ms`). Saldo bulanan dashboard Upstash juga perlu konfirmasi visual. | Aji/Syafii cek dashboard Upstash; UI sudah dilindungi *debounce* |
| **OBS-REM-01** | `MJ-158` | Sedang (Verifikasi) | Live worker, API, subscription, dan `/sw.js` telah PASS di Staging, namun pop-up OS Web Push interaktif langsung di Chrome belum sempat dieksekusi oleh browser agent karena remote debugging Chrome belum aktif. | Nadia lakukan 1x uji pop-up Chrome nyata pada **Minggu 12 (`MJ-178`)** setelah deploy |

---

## 4. Keputusan Fitur Reminder (`US-006` — *Could Have*)

Mengacu pada catatan **Mini PRD Revisi 4 Poin 15** (*"Manual Reminder dikerjakan paling akhir di Sprint 2; jika waktu tidak cukup, dipindah kembali ke Backlog pada keputusan akhir Minggu 11"*):

| Aspek Penilaian | Status Kesiapan |
|---|---|
| **Backend & Worker (`MJ-134`–`137`, `MJ-154`)** | Selesai & lulus uji unit, E2E kriptografi `web-push`, serta cron worker 60 detik live Staging. |
| **Database & Migration (`MJ-122`, `MJ-138`–`140`)** | Schema `notification_svc` dan indeks terverifikasi di Supabase Staging. |
| **Frontend & Service Worker (`MJ-132`, `133`, `150`)** | Halaman `/reminder/`, banner izin notifikasi (`denied`/`unsupported`), dan `/sw.js` ter-deploy `200 OK` di Staging. |
| **Keamanan & Isolasi (`MJ-158`)** | Akses anonim `401`, validasi `remindAt >= +1m` (`400`), dan isolasi hapus lintas akun (`404`) terverifikasi. |

> [!IMPORTANT]
> **Keputusan Rekomendasi QA untuk Rapat Tim:** **LANJUT (GO — Masuk Cakupan Rilis Production Sprint 2)**, tidak dikembalikan ke Backlog.  
> **Syarat Operasional:** DevOps wajib memastikan variabel kunci `VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY` terpasang terpisah di lingkungan Production (`MJ-171`/`MJ-180`), dan QA memverifikasi 1x pop-up notifikasi browser di Production (`MJ-178`).

| Tanggal Rapat | Peserta | Keputusan Akhir Reminder | Catatan Perubahan PRD / Sheet Catatan |
|---|---|---|---|
| 13 Desember 2026 | Nadia (QA) + Tim (Sync Akhir Minggu 11) | **Rekomendasi QA: LANJUT (GO)** *(disahkan bersama tim saat sync)* | Fitur `US-006` dipertahankan untuk rilis versi lengkap (`MJ-180`) |

---

## 5. Analisis Risiko Menuju Deployment Production (Minggu 12)

1. **Migrasi Database Bertahap (`MJ-174`):** Production akan menerima migrasi baru untuk skema komentar (`interaction_svc`) dan notifikasi (`notification_svc`). Wajib memastikan `pg_dump` berjalan sukses sebelum container `migrate` mengeksekusi SQL.
2. **Konfigurasi Kunci VAPID & Secret Production (`MJ-171`, `MJ-180`):** Jika `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` belum terpasang di `.env` VPS Production, endpoint `/api/notifications/public-key` dapat mengembalikan `503`. Harus diverifikasi langsung saat smoke test `MJ-177`.
3. **Beban RAM 6 Container Microservice di VPS:** Penambahan `interaction-service` dan `notification-service` di Production menuntut pemeriksaan `free -m` dan `docker stats --no-stream` oleh DevOps segera setelah deploy.

---

## 6. Handoff Resmi QA (Penutup Minggu 11)

> **Kepada:** Aji (**DevOps**) & Seluruh Role (**Dika**, **Syafii**, **Ryan**, **Ichsan**)  
> **Dari:** Nadia (**QA**)  
> **Tiket Terkait:** `MJ-160` $\rightarrow$ `MJ-163` (Tag Release Candidate), `MJ-177` (Smoke Test Publik Minggu 12)  
> **Pesan Handoff:**  
> *"Seluruh rangkaian pengujian Sprint 2 (`MJ-123` s.d. `MJ-159`) telah selesai dijalankan di Staging dengan **0 bug blocker**. Berdasarkan hasil pengujian `MJ-154` dan `MJ-158`, QA merekomendasikan fitur **Reminder (`US-006`) LANJUT** ke rilis Production. Silakan Aji lanjutkan penandaan tag Release Candidate (`MJ-163`) dan persiapan deploy Production (`MJ-180`), lalu informasikan ke QA saat URL Production siap untuk Smoke Test (`MJ-177`)."*
