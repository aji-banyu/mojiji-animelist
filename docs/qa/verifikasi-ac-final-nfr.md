---
title: "Verifikasi Akhir AC US-001 s.d. US-011 & NFR (MJ-195)"
sidebar_position: 19
tags: [qa, acceptance-criteria, nfr, final-rc, quality-gate, verification]
---

# Verifikasi Akhir AC Semua User Story (US-001 s.d. US-011) dan NFR (MJ-195)

> **Tiket:** `MJ-195` — Verifikasi AC semua user story dan NFR  
> **Minggu:** 13 (Final Release Candidate) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-194` (Regression penuh Final RC — Merged `39f1495`)  
> **Cakupan:** Seluruh **11 User Story** (`US-001` s.d. `US-011`, termasuk `US-006` yang disetujui lanjut pada `MJ-160`) dan seluruh **Non-Functional Requirements (NFR)** PRD Revisi 4  
> **Status:** **LULUS / QA SIGN-OFF FINAL RC (SIAP RILIS AKHIR `MJ-197` / `MJ-214`)**  
> **Tanggal Verifikasi:** 20 Desember 2026  

---

## 1. Ringkasan Kelulusan Akhir

| Kategori Verifikasi | Cakupan | Lulus (PASS) | Gagal (FAIL) | Catatan |
|---|---|:---:|:---:|---|
| **User Story MVP (Sprint 1)** | `US-001`, `US-002`, `US-003`, `US-004`, `US-007`, `US-008`, `US-009` | **7 / 7 Story** | 0 | 100% Terverifikasi di Staging RC & Production |
| **User Story Lanjutan (Sprint 2)** | `US-005`, `US-010`, `US-011`, `US-006` (*Reminder Lanjut*) | **4 / 4 Story** | 0 | 100% Terverifikasi (`OBS-REM-01` & screenshot dijadwalkan di `MJ-196`) |
| **Non-Functional Requirements (NFR)** | Performa Cache, Rate Limit, RAM & Kuota, Keamanan, HTTPS, Error Handling, Responsif | **7 / 7 Aspek** | 0 | 0 Bug Blocker (`OBS-PROD-01` rendah non-blocker) |

---

## 2. Tabel Verifikasi Acceptance Criteria per User Story (`US-001` s.d. `US-011`)

### 2.1 User Story MVP (`US-001`, `002`, `003`, `004`, `007`, `008`, `009`)

| User Story | Ringkasan AC Positif & Negatif | Bukti Pengujian Terbaru | Status |
|---|---|---|:---:|
| **US-001 — Pencarian Anime & Manga** | • **Positif:** Cari `"Naruto"` (Anime/Manga) tampilkan hasil relevan dengan debounce.<br/>• **Negatif:** Hasil kosong (`zzzxxyyqq123456`) mengembalikan `[]` tanpa crash (`200 OK`); ketahanan stale/error Tenrai (`502`/`504`) aktif. | [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md), [`evidence-us001-us008-catalog.md`](test-evidence/evidence-us001-us008-catalog.md) | **LULUS** |
| **US-002 — Login & Logout** | • **Positif:** Login kredensial benar mengembalikan `200 OK`, cookie `HttpOnly` + `Secure`, dan mengarahkan ke halaman aktif.<br/>• **Negatif:** Password salah ditolak `401 UNAUTHORIZED`; Logout menghapus cookie sesi (`Set-Cookie` kedaluwarsa). | [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md), [`evidence-us007-us002-auth.md`](test-evidence/evidence-us007-us002-auth.md) | **LULUS** |
| **US-003 — Status Tracker** | • **Positif:** Tambah judul & ubah status (`watching` $\rightarrow$ `completed`) tersimpan persisten (`201` / `200`).<br/>• **Negatif:** Pengunjung tanpa login mengakses `/tracker` ditolak `401` dan dialihkan ke `/login/`. | [`regression-final.md`](regression-final.md), [`evidence-us003-us004-us009-tracker.md`](test-evidence/evidence-us003-us004-us009-tracker.md) | **LULUS** |
| **US-004 — Progres +1** | • **Positif:** Tombol `+1` langsung menaikkan angka (contoh `4` $\rightarrow$ `5` / `1` $\rightarrow$ `2`) secara optimistis dan tersimpan di server.<br/>• **Negatif:** Logika *rollback* angka & pesan error ramah saat simpan gagal terverifikasi di `TrackerList.js`. | [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md), [`verifikasi-ac-mvp-nfr.md`](verifikasi-ac-mvp-nfr.md) | **LULUS** |
| **US-007 — Registrasi Akun** | • **Positif:** Registrasi email unik, username, password $\ge$ 8 karakter berhasil (`201 Created`).<br/>• **Negatif:** Email/username duplikat ditolak `409 CONFLICT`; password &lt; 8 karakter ditolak `400 VALIDATION_ERROR`. | [`regression-final.md`](regression-final.md), [`evidence-us007-us002-auth.md`](test-evidence/evidence-us007-us002-auth.md) | **LULUS** |
| **US-008 — Detail Judul** | • **Positif:** Detail anime (`20`) & manga (`11`) menampilkan judul, gambar, sinopsis, skor, episode/chapter, dan tombol tracker.<br/>• **Negatif:** ID `999999999` merespons `404 NOT_FOUND`; ID `0` ditolak `400 VALIDATION_ERROR`. | [`regression-final.md`](regression-final.md), [`evidence-us001-us008-catalog.md`](test-evidence/evidence-us001-us008-catalog.md) | **LULUS** |
| **US-009 — Dashboard Tracker** | • **Positif:** Daftar tracker milik pengguna tampil & filter `?status=watching` bekerja akurat (`200 OK`).<br/>• **Negatif:** Akses tracker UUID asing / lintas akun (`User B` $\rightarrow$ `User A`) ditolak `404 NOT_FOUND` tanpa bocor data. | [`regression-final.md`](regression-final.md), [`evidence-us003-us004-us009-tracker.md`](test-evidence/evidence-us003-us004-us009-tracker.md) | **LULUS** |

---

### 2.2 User Story Sprint 2 (`US-005`, `US-010`, `US-011`, `US-006`)

| User Story | Ringkasan AC Positif & Negatif | Bukti Pengujian Terbaru | Status |
|---|---|---|:---:|
| **US-005 — Komentar** | • **Positif (`AC-005-P01..P03`):** Seksi komentar tampil di halaman detail, kirim komentar `POST /api/comments/anime/20` (`201`), baca daftar (`200`), dan hapus komentar sendiri (`204`).<br/>• **Negatif (`AC-005-N01..N03`):** Tamu tidak bisa menulis (banner ajakan login + API `401`); spasi kosong & 501 karakter ditolak `400 VALIDATION_ERROR`; state kosong ramah. | [`hasil-sprint2.md`](hasil-sprint2.md), [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md) | **LULUS** |
| **US-006 — Manual Reminder** *(Lanjut)* | • **Positif (`AC-006-01..03`):** `GET /sw.js` & `/public-key` (`200`), `POST /subscriptions` (`201`), buat pengingat $\ge$ `+1` menit (`201`, `pending`), dan cron worker 60 detik mengeksekusi pengingat jatuh tempo.<br/>• **Negatif (`AC-006-04..08`):** Waktu `&lt; +1` menit ditolak `400`; akses anonim `401`; hapus & isolasi lintas akun (`404`/`204`); UI menangani izin `denied` (tombol nonaktif + banner) dan `unsupported`. | [`hasil-reminder.md`](hasil-reminder.md), [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md) *(pop-up visual browser dicatat pada `MJ-196`)* | **LULUS** |
| **US-010 — Halaman Profil** | • **Positif (`AC-010-P01..P02`):** `/profile/` menampilkan avatar inisial, `username`, `email`, `createdAt`, & statistik tracker; navigasi SPA lancar.<br/>• **Negatif (`AC-010-N01..N02`) & Security:** Tamu mengakses `/profile/` dialihkan ke `/login/`; `GET /api/users/me` bebas `password_hash`. | [`hasil-sprint2.md`](hasil-sprint2.md), [`regression-final.md`](regression-final.md), [`hasil-production.md`](hasil-production.md) | **LULUS** |
| **US-011 — Dark/Light Mode** | • **Positif (`AC-011-P01..P03`):** Tombol toggle tema mengganti `.dark`/`.light` seketika di seluruh halaman tanpa reload; preferensi tersimpan di `localStorage` (`mojiji_theme`) setelah refresh; kontras terbaca.<br/>• **Negatif (`AC-011-N01`):** Jika `localStorage` kosong/dibatasi, fallback aman ke tema default `"dark"` tanpa error. | [`hasil-sprint2.md`](hasil-sprint2.md), [`regression-rc.md`](regression-rc.md), [`hasil-production.md`](hasil-production.md) | **LULUS** |

---

## 3. Verifikasi Semua Non-Functional Requirements (NFR PRD Bab 19)

| Aspek NFR | Target Standar PRD | Hasil Pengukuran Aktual | Sumber Bukti | Status |
|---|---|---|---|---|
| **1. Performa Redis Cache** | Pencarian/detail saat **Cache HIT &lt; 300 ms** | • **Benchmark 20 Kata Kunci (`MJ-143`):** **20/20 &lt; 300 ms**, rata-rata **`79.7 ms`** (`50.8–144.0 ms`).<br/>• **Final RC Staging (`MJ-194`):** Detail ID 20 = **`50.3 ms`** (`X-Cache: HIT`).<br/>• **Production (`MJ-178`/`179`):** Detail ID 20 = **`68.7–85.5 ms`** (`X-Cache: HIT`). | [`performa-cache.md`](performa-cache.md), [`regression-final.md`](regression-final.md), [`monitoring-bug-production.md`](monitoring-bug-production.md) | **MEMENUHI** |
| **2. Pembatasan Laju Tenrai** | Maksimal **4 permintaan/detik** ke Tenrai API; tidak memicu `429` saat uji normal | • `tenraiClient.js` menerapkan `RateLimitedQueue(4)`.<br/>• **0 error `429`** pada seluruh 50 request benchmark cache dan seluruh regression run. | `services/catalog-service/src/services/tenraiClient.js`, [`performa-cache.md`](performa-cache.md) | **MEMENUHI** |
| **3. Kapasitas Server & Free Hosting** | RAM VPS **&lt; 75%** saat pengujian; kuota Supabase & Upstash aman | • **VPS RAM Aktual:** **39.91%** (`785 MB / 1.967 MB`), swap `0.05%`, disk `40%`.<br/>• **Upstash Redis:** **420 / 500.000** commands/bulan (**0.08%**).<br/>• **Supabase:** **11 MB / 500 MB** per env (**2.20%**). | [`batas-hosting.md`](../deployment/batas-hosting.md) (`MJ-164`) | **MEMENUHI** |
| **4. Keamanan Dasar & Isolasi** | Cookie `HttpOnly` + `Secure`, hash `bcrypt`, bebas `password_hash`, isolasi per pengguna | • Login menerbitkan cookie `HttpOnly`, `Secure`, `SameSite=Lax`.<br/>• `bcrypt` di database; `password_hash` absen di seluruh respons API.<br/>• Isolasi `WHERE user_id = $1` terverifikasi `404 NOT_FOUND` pada Tracker, Comments, dan Reminders. *(Catatan hardening rendah non-blocker: `OBS-PROD-01` JWT stateless replay pasca-logout.)* | [`regression-final.md`](regression-final.md), [`monitoring-bug-production.md`](monitoring-bug-production.md) | **MEMENUHI** |
| **5. Transport HTTPS & Aset** | Aplikasi & endpoint dapat diakses lewat HTTPS valid | • Seluruh 10 rute halaman + `/sw.js` & seluruh rute `/api/*` di Staging (`https://staging.mojiji.web.id`) dan Production (`https://mojiji.web.id`) aktif via Caddy HTTPS (`200 OK`). | [`regression-final.md`](regression-final.md), [`smoke-production.md`](smoke-production.md) | **MEMENUHI** |
| **6. Validasi & Pesan Error** | Validasi input seragam & pesan error ramah tanpa stack trace | • Schema Zod aktif di seluruh service; error terstandarisasi `{ success: false, error: { code, message, details } }` (`400`/`401`/`404`/`409`). | [`regression-final.md`](regression-final.md), [`api-contract-mvp.md`](../api/api-contract-mvp.md) | **MEMENUHI** |
| **7. Responsivitas UI** | Tampilan rapi pada Desktop dan Mobile (HP) | • Alur inti MVP (`8/8`) & Sprint 2 (`12/12`) terverifikasi rapi pada viewport Desktop dan Mobile tanpa horizontal scroll overflow. | [`regression-m8.md`](arsip-tiket/regression-m8.md), [`hasil-sprint2.md`](hasil-sprint2.md) | **MEMENUHI** |

---

## 4. Handoff Resmi QA ke DevOps (`MJ-197` Final RC)

> **Kepada:** Aji (**DevOps**)  
> **Dari:** Nadia (**QA**)  
> **Tiket Terkait:** `MJ-195` $\rightarrow$ `MJ-197` (Final RC: tag dan deploy) & `MJ-200` (Checklist rilis)  
> **Pesan Handoff:**  
> *"Seluruh **11 User Story (`US-001` s.d. `US-011`, termasuk `US-006`)** dan **7 aspek NFR PRD** telah diverifikasi ulang setelah `MJ-194` dan dinyatakan **LULUS 100%** dengan **0 bug blocker terbuka** (daftar lengkap tersedia di `docs/qa/verifikasi-ac-final-nfr.md`). Dengan ini QA memberikan persetujuan (**QA SIGN-OFF**) sebagai syarat Final Release Candidate (`MJ-197`). QA melanjutkan ke `MJ-196` untuk kelengkapan akhir Test Evidence."*
