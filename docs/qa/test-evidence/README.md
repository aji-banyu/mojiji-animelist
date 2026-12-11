---
title: "Indeks Test Evidence MVP (7 User Story)"
sidebar_position: 1
tags: [qa, test-evidence, mvp, traceability, audit]
---

# Indeks Test Evidence MVP MOJIJI

> **Tiket:** `MJ-142` — Kumpulkan Test Evidence MVP  
> **Minggu:** 10 (Sprint 2) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-103` (Verifikasi AC MVP dan NFR)  
> **Environment Bukti API Terbaru:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tanggal Konsolidasi:** 11 Desember 2026  

---

## 1. Peta Keterlacakan Test Evidence MVP

```mermaid
flowchart LR
    Indeks["Indeks Test Evidence (MJ-142)"] --> Auth["US-007 & US-002<br/>evidence-us007-us002-auth.md"]
    Indeks --> Catalog["US-001 & US-008<br/>evidence-us001-us008-catalog.md"]
    Indeks --> Tracker["US-003, US-004 & US-009<br/>evidence-us003-us004-us009-tracker.md"]
    Indeks --> Postman["Bukti Postman Staging & Prod<br/>../bukti-postman/"]
    Indeks --> Laporan["Laporan Sprint 1 & Regresi<br/>../laporan-sprint1.md"]
```

Dokumen ini mengonsolidasikan bukti uji untuk **7 User Story inti MVP** (`US-007`, `US-002`, `US-001`, `US-008`, `US-003`, `US-004`, `US-009`) serta **NFR utama** dari hasil eksekusi Postman, verifikasi API Staging langsung (`11 Desember 2026`), laporan Sprint 1, dan catatan pengisian bukti yang masih perlu dilengkapi (`screenshots/`).

> [!IMPORTANT]
> **Keamanan Data Bukti:** Seluruh bukti API menggunakan akun dummy sementara (`qa.ev.*@example.com`). Tidak ada password asli, nilai cookie/token JWT, API key, atau data pribadi pengguna nyata yang dicantumkan dalam folder ini.

---

## 2. Indeks Bukti per User Story & Acceptance Criteria MVP

| User Story | ID AC / TC | Skenario Ringkas | Bukti Utama (Laporan / Log API) | Tanggal Bukti | Penguji | Status Kelengkapan |
|---|---|---|---|---|---|:---:|
| **US-007 Register** | `TC-001` (Positif) | Daftar akun baru valid (`201 Created`, redirect login) | [Bukti Auth](evidence-us007-us002-auth.md); [Regresi M8](../arsip-tiket/regression-m8.md); [Postman Staging](../bukti-postman/laporan-postman-staging.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-007 Register** | `TC-002` (Negatif) | Email duplikat ditolak (`409 CONFLICT`) & password &lt; 8 karakter (`400`) | [Bukti Auth](evidence-us007-us002-auth.md) | 11 Des 2026 | Nadia (QA) | **Lengkap (API)** |
| **US-002 Login/Logout** | `TC-003` (Positif) | Login valid (`200 OK`, cookie `HttpOnly` & `Secure`, tanpa `password_hash`) | [Bukti Auth](evidence-us007-us002-auth.md); [Regresi M8](../arsip-tiket/regression-m8.md); [Postman Prod](../bukti-postman/laporan-postman-production.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-002 Login/Logout** | `TC-004` (Negatif & Logout) | Password salah (`401 UNAUTHORIZED`) & Logout hapus cookie (`200 OK`) | [Bukti Auth](evidence-us007-us002-auth.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-001 Pencarian** | `TC-005` (Positif) | Cari `"Naruto"` Anime & Manga (`200 OK`, cache `MISS` $\rightarrow$ `HIT` **104,9 ms**) | [Bukti Catalog](evidence-us001-us008-catalog.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-001 Pencarian** | `TC-006` & `TC-007` (Negatif) | Kata kunci tanpa hasil (`data: []`) & proteksi error Tenrai | [Bukti Catalog](evidence-us001-us008-catalog.md); [Hasil Catalog](../arsip-tiket/hasil-catalog.md) | 04 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API; simulasi 429/502 perlu screenshot UI jika diminta)** |
| **US-008 Detail** | `TC-008` (Positif) | Detail Anime ID `20` & Manga ID `11` (`X-Cache: HIT` **61,8 ms**) | [Bukti Catalog](evidence-us001-us008-catalog.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-008 Detail** | `TC-009` & `TC-010` (Negatif) | ID `999999999` (`404 NOT_FOUND`, retest BUG-002 pass) & ID `0` (`400`) | [Bukti Catalog](evidence-us001-us008-catalog.md) | 11 Des 2026 | Nadia (QA) | **Lengkap (API)** |
| **US-003 Status Tracker** | `TC-011` (Positif) | Tambah `watching` (`201 Created`) & ubah ke `completed` (`200 OK`) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-003 Status Tracker** | `TC-012` (Negatif) | Akses tracker tanpa sesi login (`401 UNAUTHORIZED` & redirect `/login`) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-004 Progres +1** | `TC-013` (Positif) | Tombol `+1` menaikkan `progress: 4` $\rightarrow$ `5` (`200 OK`, persisten) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-004 Progres +1** | `TC-014` (Negatif) | Rollback UI saat simpan gagal & proteksi batas total episode | [Verifikasi AC & NFR](../verifikasi-ac-mvp-nfr.md) (`TrackerList.js`) | 07 Nov 2026 | Nadia (QA) | **Perlu Tangkapan Layar Simulasi Offline** |
| **US-009 Dashboard** | `TC-015` (Positif) | Dashboard filter `?status=watching` menampilkan item milik user (`200 OK`) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Regresi M8](../arsip-tiket/regression-m8.md) | 06 Nov – 11 Des 2026 | Nadia (QA) | **Lengkap (API & Catatan UI)** |
| **US-009 Dashboard** | `TC-016` (Negatif) | Isolasi lintas akun: User B `PATCH`/`DELETE` tracker User A ditolak (`404`) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md) | 11 Des 2026 | Nadia (QA) | **Lengkap (API Lintas 2 Akun)** |

---

## 3. Referensi Dokumen Pendukung Lainnya

- [Laporan Akhir Sprint 1 (`laporan-sprint1.md`)](../laporan-sprint1.md) — Ringkasan kualitas UTS & status penutupan bug.
- [Matriks Verifikasi AC & NFR (`verifikasi-ac-mvp-nfr.md`)](../verifikasi-ac-mvp-nfr.md) — Daftar verifikasi seluruh 16 skenario AC dan 5 NFR.
- [Laporan Postman MVP (`hasil-postman-mvp.md`)](../hasil-postman-mvp.md) & [Bukti Postman Staging/Prod](../bukti-postman/README.md) — Bukti uji 12/12 endpoint inti.
- [Arsip Regresi Minggu 8 (`regression-m8.md`)](../arsip-tiket/regression-m8.md) — Pengujian E2E Desktop dan Mobile.

---

## 4. Audit Kekurangan Bukti & Rencana Pelengkapan (`MJ-196`)

Sesuai langkah kerja `MJ-142` poin 4 (*"Tandai AC yang buktinya kurang dan lengkapi"*):

1. **Bukti API yang sebelumnya kurang kini telah dilengkapi pada `11 Desember 2026`:**
   - Bukti respons aktual `TC-002` (`409`), `TC-004` (`401`), retest `TC-009` (`404` setelah fix BUG-002), header `X-Cache: HIT` (< 300 ms) pada `TC-005a` (`104,9 ms`) dan `TC-008a` (`61,8 ms`), serta uji isolasi lintas 2 akun nyata `User B` $\rightarrow$ `User A` pada `TC-016` (`404`).
2. **Bukti visual berupa file gambar (`.png`) di `docs/qa/test-evidence/screenshots/`:**
   - Saat ini belum ada file gambar screenshot UI/Postman yang di-commit ke repositori (folder `docs/qa/test-evidence/screenshots/` sudah disiapkan).
   - **Daftar screenshot yang disarankan untuk dilengkapi pada tiket akhir `MJ-196`:**
     - `[ ]` `01-register-login-ui.png` — Tampilan halaman Register/Login & redirect berhasil (Desktop/HP).
     - `[ ]` `02-search-detail-ui.png` — Hasil pencarian Naruto & halaman Detail (tanpa error).
     - `[ ]` `03-tracker-dashboard-ui.png` — Dashboard tracker dengan filter status & progress `+1`.
     - `[ ]` `04-postman-xcache-hit.png` — Tab Response Headers Postman yang memperlihatkan `X-Cache: HIT` dan waktu `< 300 ms`.
     - `[ ]` `05-tracker-rollback-offline.png` — Simulasi DevTools Offline saat klik `+1` (`TC-014`) menampilkan pesan rollback ramah.
