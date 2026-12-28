---
title: "Indeks Test Evidence Akhir (11 User Story & NFR)"
sidebar_position: 1
tags: [qa, test-evidence, traceability, mvp, sprint-2, audit]
---

# Indeks Test Evidence Akhir MOJIJI (US-001 s.d. US-011)

> **Tiket:** `MJ-142` (Evidence MVP) & **`MJ-196` (Lengkapi Test Evidence Akhir)**  
> **Minggu:** 13 (Final Release Candidate) | **Role:** QA (Nadia)  
> **Prasyarat Terpenuhi:** `MJ-103`, `MJ-194`, `MJ-195` (`3f058cf`)  
> **Environment Verifikasi:** Staging (`https://staging.mojiji.web.id`) & Production (`https://mojiji.web.id`)  
> **Tanggal Finalisasi:** 20 Desember 2026  

---

## 1. Peta Keterlacakan Test Evidence Lengkap

```mermaid
flowchart LR
    Indeks["Indeks Test Evidence Akhir (MJ-196)"] --> Auth["MVP: Auth US-007 & US-002<br/>evidence-us007-us002-auth.md"]
    Indeks --> Catalog["MVP: Catalog US-001 & US-008<br/>evidence-us001-us008-catalog.md"]
    Indeks --> Tracker["MVP: Tracker US-003, 004 & 009<br/>evidence-us003-us004-us009-tracker.md"]
    Indeks --> Sprint2["Sprint 2: US-005, 010, 011 & 006<br/>evidence-sprint2-fitur.md"]
    Indeks --> NfrBug["NFR & Penutupan Bug<br/>evidence-nfr-dan-bug.md"]
    Indeks --> Postman["Bukti Postman Staging & Prod<br/>../bukti-postman/"]
```

> [!IMPORTANT]
> **Kepatuhan Keamanan Bukti:** Seluruh bukti API menggunakan akun dummy sementara (`qa.*@example.com`) yang dibersihkan di akhir sesi. Tidak ada password asli, nilai cookie/token JWT, API key, atau data pribadi pengguna nyata yang tersimpan di repositori.

---

## 2. Matriks Bukti Lengkap per User Story (`US-001` s.d. `US-011`)

### 2.1 User Story MVP (Sprint 1)

| User Story | Cakupan AC / TC | Bukti Uji Utama | Tanggal Bukti | Penguji | Status |
|---|---|---|---|---|:---:|
| **US-001 Pencarian** | `TC-005`, `006`, `007` (Positif, Kosong, Fallback) | [Bukti Catalog](evidence-us001-us008-catalog.md); [Performa Cache](../performa-cache.md); [Final RC](../regression-final.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-002 Login/Logout** | `TC-003`, `004` (`HttpOnly`, `401`, Logout + `MJ-189`) | [Bukti Auth](evidence-us007-us002-auth.md); [NFR & Bug](evidence-nfr-dan-bug.md); [Production](../hasil-production.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-003 Status Tracker** | `TC-011`, `012` (`watching` $\rightarrow$ `completed`, `401` anonim) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Final RC](../regression-final.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-004 Progres +1** | `TC-013`, `014` (`+1` optimistis, rollback offline) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Verifikasi AC Final](../verifikasi-ac-final-nfr.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-007 Registrasi** | `TC-001`, `002` (`201`, `409` duplikat, `400` password) | [Bukti Auth](evidence-us007-us002-auth.md); [Final RC](../regression-final.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-008 Detail Judul** | `TC-008`, `009`, `010` (`200` `HIT`, `404` `999999999`, `400` `0`) | [Bukti Catalog](evidence-us001-us008-catalog.md); [Production](../hasil-production.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-009 Dashboard** | `TC-015`, `016` (Filter status & isolasi lintas 2 akun `404`) | [Bukti Tracker](evidence-us003-us004-us009-tracker.md); [Final RC](../regression-final.md) | 06 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |

### 2.2 User Story Sprint 2 (`US-005`, `006`, `010`, `011`) & NFR

| User Story / Aspek | Cakupan AC / TC | Bukti Uji Utama | Tanggal Bukti | Penguji | Status |
|---|---|---|---|---|:---:|
| **US-005 Komentar** | `AC-005-P01..03`, `N01..03`, `TC-S2-01..06` (`201`/`200`/`400`/`401`/`404`/`204`) | [Bukti Sprint 2](evidence-sprint2-fitur.md); [Hasil Sprint 2](../hasil-sprint2.md); [Final RC](../regression-final.md) | 09 – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-006 Reminder** *(Lanjut)* | `AC-006-01..08` (`/sw.js`, `/public-key`, `>= +1m`, worker 60s, isolasi `404`) | [Bukti Sprint 2](evidence-sprint2-fitur.md); [Hasil Reminder](../hasil-reminder.md); [Laporan Sprint 2](../laporan-sprint2.md) | 12 – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-010 Profil** | `AC-010-P01..02`, `N01..02`, `TC-S2-07..09` (`/api/users/me`, `/profile/`, redirect tamu) | [Bukti Sprint 2](evidence-sprint2-fitur.md); [Hasil Sprint 2](../hasil-sprint2.md) | 09 – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **US-011 Dark/Light Mode** | `AC-011-P01..03`, `N01`, `TC-S2-10..12` (`.dark`/`.light`, `mojiji_theme`, fallback) | [Bukti Sprint 2](evidence-sprint2-fitur.md); [Hasil Sprint 2](../hasil-sprint2.md) | 09 – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |
| **NFR & Penutupan Bug** | Cache `&lt; 300 ms`, `4 req/s`, RAM `39.91%`, HTTPS, `BUG-001..004`, `OBS-PROD-01` (`MJ-189`) | [Bukti NFR & Bug](evidence-nfr-dan-bug.md); [Verifikasi AC Final](../verifikasi-ac-final-nfr.md) | 04 Nov – 20 Des 2026 | Nadia (QA) | **LULUS & Lengkap** |

---

## 3. Daftar Laporan Lengkap & Rujukan Arsip di `docs/qa/`

1. **Perencanaan & Standar:** [`skenario-mvp.md`](../skenario-mvp.md), [`skenario-sprint2.md`](../skenario-sprint2.md), [`review-ac-sprint2.md`](../review-ac-sprint2.md), [`definition-of-done.md`](../definition-of-done.md).
2. **Paket & Bukti Postman:** [`paket-regression-postman.md`](../paket-regression-postman.md), [`hasil-postman-mvp.md`](../hasil-postman-mvp.md), [`bukti-postman/README.md`](../bukti-postman/README.md).
3. **Laporan Eksekusi & Performa:** [`laporan-sprint1.md`](../laporan-sprint1.md), [`hasil-sprint2.md`](../hasil-sprint2.md), [`performa-cache.md`](../performa-cache.md), [`hasil-reminder.md`](../hasil-reminder.md), [`laporan-sprint2.md`](../laporan-sprint2.md).
4. **RC, Production & Penutup Final (`M11`–`M14`):** [`regression-rc.md`](../regression-rc.md), [`smoke-production.md`](../smoke-production.md), [`hasil-production.md`](../hasil-production.md), [`monitoring-bug-production.md`](../monitoring-bug-production.md), [`regression-final.md`](../regression-final.md), [`verifikasi-ac-final-nfr.md`](../verifikasi-ac-final-nfr.md), [`smoke-final-post-release.md`](../smoke-final-post-release.md), [`laporan-qa-final.md`](../laporan-qa-final.md), dan [`ringkasan-kontribusi-qa.md`](../ringkasan-kontribusi-qa.md).
5. **Status Folder `screenshots/`:** Folder `docs/qa/test-evidence/screenshots/` disediakan untuk tangkapan layar UI opsional saat presentasi UAS; seluruh verifikasi AC, log JSON API tersensor, status penutupan bug, serta rekap arsip kontribusi (`MJ-213`) untuk ke-11 User Story sudah terdokumentasi lengkap dalam berkas bukti Markdown di atas.
