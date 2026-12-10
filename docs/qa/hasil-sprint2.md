---
title: "Laporan Pengujian Sprint 2 (Komentar, Profil, Dark/Light Mode)"
sidebar_position: 9
tags: [qa, sprint-2, testing, komentar, profil, dark-mode, staging]
---

# Laporan Pengujian MJ-141 — Komentar, Profil, dan Dark/Light Mode

> **Tiket:** `MJ-141` — Tes Komentar, Profil, dan Dark/Light sesuai AC  
> **Minggu:** 10 (Sprint 2) | **Role:** QA (Nadia)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tools:** Browser (Chrome Desktop & Mobile Viewport), API Verification Script / Postman  
> **Referensi:** `docs/qa/skenario-sprint2.md`, `docs/architecture/ac-sprint-2-frontend.md`, `docs/api/interaction.md`  
> **Status:** **DONE / ALL TESTED PASS**  
> **Tanggal Eksekusi:** 9–10 Desember 2026  

---

## 1. Ringkasan Eksekusi

Pengujian fitur Sprint 2 mencakup **US-005 (Komentar)**, **US-010 (Halaman Profil)**, dan **US-011 (Dark/Light Mode)** pada lingkungan Staging (`https://staging.mojiji.web.id`), meliputi pengujian UI di Desktop & Mobile serta verifikasi langsung endpoint API (`interaction-service` & `user-service`).

| Area Pengujian | Cakupan Skenario | Hasil Akhir |
|---|---|:---:|
| **US-005 — Komentar (UI & API)** | `TC-S2-01` s.d. `TC-S2-06` | **PASS** |
| **US-010 — Halaman Profil (UI & Security)** | `TC-S2-07` s.d. `TC-S2-09` | **PASS** |
| **US-011 — Dark/Light Mode (UI)** | `TC-S2-10` s.d. `TC-S2-12` | **PASS** |

---

## 2. Matriks Pengujian Sprint 2 (`TC-S2-01` s.d. `TC-S2-12`)

| ID | User Story | Skenario | Tipe | Hasil Desktop / API | Hasil Mobile (HP) | Status |
|:--:|---|---|---|:---:|:---:|:---:|
| **TC-S2-01** | US-005 Komentar | Tulis komentar valid pada halaman detail & persistensi | Manual UI | Komentar berhasil dikirim & tampil | Tampil rapi, responsif tanpa overflow | **PASS** |
| **TC-S2-02** | US-005 Komentar | Kirim & ambil komentar via API (`POST` & `GET /api/comments/anime/20`) | API / Postman | `POST` **201 Created**; `GET` **200 OK** (komentar tersimpan muncul; cleanup `DELETE` **204**) | — | **PASS** |
| **TC-S2-03** | US-005 Komentar | Pengunjung belum login melihat komentar publik & banner ajakan login | Manual UI | Komentar terbaca, form diganti ajakan login | Tampilan banner rapi di layar HP | **PASS** |
| **TC-S2-04** | US-005 Komentar | Kirim komentar via API tanpa sesi login | API / Postman | **401 Unauthorized** (`code: "UNAUTHORIZED"`) | — | **PASS** |
| **TC-S2-05** | US-005 Komentar | Validasi komentar kosong / hanya spasi (UI & API) | UI & API | UI tombol nonaktif; API `POST` `"   "` $\rightarrow$ **400** (`VALIDATION_ERROR`) | Tombol nonaktif | **PASS** |
| **TC-S2-06** | US-005 Komentar | Batasan panjang komentar > 500 karakter / 501 karakter (UI & API) | UI & API | UI lolos cek QA; API `POST` 501 karakter $\rightarrow$ **400** (`VALIDATION_ERROR`) | Tampilan tetap rapi | **PASS** |
| **TC-S2-07** | US-010 Profil | Buka `/profile/` saat login (username, email, tanggal gabung, statistik tracker) | Manual UI | Username, email, dan statistik tampil rapi | Layout kartu profil & statistik rapi | **PASS** |
| **TC-S2-08** | US-010 Profil | Akses langsung `/profile/` tanpa login dialihkan ke `/login/` | Manual UI | Dialihkan aman ke `/login/` | Dialihkan aman ke `/login/` | **PASS** |
| **TC-S2-09** | US-010 Profil | Audit payload `GET /api/users/me` bebas `password_hash` | API / Security | **200 OK**, hanya mengembalikan `id`, `username`, `email`, `createdAt`; `password_hash` tidak ada | — | **PASS** |
| **TC-S2-10** | US-011 Tema | Toggle tema Terang & Gelap berganti instan di semua halaman tanpa reload | Manual UI | Tema berubah seketika di semua halaman, kontras terbaca | Toggle & kontras tema berjalan baik | **PASS** |
| **TC-S2-11** | US-011 Tema | Pilihan tema tersimpan di `localStorage` (`mojiji_theme`) setelah refresh | Manual UI | Tema Light tetap bertahan setelah refresh | Pilihan tema tetap bertahan | **PASS** |
| **TC-S2-12** | US-011 Tema | Kondisi awal tanpa `localStorage` (fallback default Dark Mode sesuai `AC-011-N01`) | UI & Code Check | Sesuai `apps/web/store/themeStore.js`: fallback default `"dark"` tanpa error | Sesuai | **PASS** |

---

## 3. Rincian Bukti Pengujian API Staging (`10 Desember 2026`)

Pengujian langsung terhadap `https://staging.mojiji.web.id` menggunakan akun uji dummy sementara (`qa_mj141_*`, dibersihkan otomatis di akhir run):

| Langkah / Endpoint | Method & URL | HTTP Status | Verifikasi Keamanan & Kontrak |
|---|---|:---:|---|
| Health Check | `GET /api/health` | **200** | `status: "ok"`, `service: "api-gateway"` |
| `TC-S2-04` (Tanpa sesi) | `POST /api/comments/anime/20` | **401** | `error.code: "UNAUTHORIZED"` |
| Setup Akun Dummy | `POST /api/auth/register` | **201** | Akun dibuat, tidak mengembalikan `password_hash` |
| Setup Login Sesi | `POST /api/auth/login` | **200** | Cookie sesi memiliki flag `HttpOnly` & `Secure`, tanpa `password_hash` |
| `TC-S2-09` (Audit Profil) | `GET /api/users/me` | **200** | Field: `["id", "username", "email", "createdAt"]`, bebas `password_hash` |
| `TC-S2-02` (Tulis Komentar) | `POST /api/comments/anime/20` | **201** | Tersimpan dengan `id` & `username` dari sesi |
| `TC-S2-02` (Baca Komentar) | `GET /api/comments/anime/20` | **200** | Mengembalikan daftar komentar termasuk komentar yang baru dibuat |
| `TC-S2-05` (Spasi Kosong) | `POST /api/comments/anime/20` | **400** | `error.code: "VALIDATION_ERROR"` |
| `TC-S2-06` (501 Karakter) | `POST /api/comments/anime/20` | **400** | `error.code: "VALIDATION_ERROR"` |
| Cleanup Data & Sesi | `DELETE /api/comments/:id` + `POST /api/auth/logout` | **204** / **200** | Data komentar uji & sesi dibersihkan |

---

## 4. Catatan Temuan & Observasi

| ID Bug / Catatan | Fitur / TC | Tingkat | Keterangan | Status |
|---|---|:---:|---|:---:|
| **OBS-S2-01** | `TC-S2-12` (US-011) | Info | `themeStore.js` memakai default `"dark"` saat `localStorage` kosong (sesuai `AC-011-N01` di `ac-sprint-2-frontend.md`), bukan deteksi OS `prefers-color-scheme`. | **Sesuai AC** |
| **OBS-S2-02** | `MJ-131` (US-005) | Catatan | Pada snapshot lokal `develop` (`837403b`), `DetailComments.jsx` terlihat masih memakai state lokal dan belum memanggil `/api/comments`, sedangkan backend `interaction-service` di Staging sudah aktif (`201`/`200`/`400`/`401`/`204` PASS). Pastikan sinkronisasi jika ada PR lanjutan dari Frontend. | **Untuk Dipantau** |
