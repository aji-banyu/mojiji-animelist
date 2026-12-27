---
title: "Arsip Test Evidence & Ringkasan Kontribusi QA (MJ-213)"
sidebar_position: 22
tags: [qa, test-evidence, arsip, kontribusi, docusaurus, uas]
---

# Arsip Test Evidence dan Ringkasan Kontribusi QA (MJ-213)

> **Tiket:** `MJ-213` — Arsip Test Evidence dan ringkasan kontribusi  
> **Minggu:** 14 (Penutup Proyek & Persiapan Evaluasi UAS) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-212` (Laporan QA final — `0ec89d3`, Merged `#497`)  
> **Status Arsip:** **LENGKAP & TERVERIFIKASI (`42` Berkas Markdown `docs/qa/` + `8` Berkas Koleksi/Env JSON `tests/api/`, `0` Broken Link)**  
> **Tanggal Finalisasi:** 27 Desember 2026

---

## 1. Ringkasan Peran & Statistik Kontribusi QA (Minggu 3 – Minggu 14)

Selama pelaksanaan proyek **MOJIJI AnimeList** (Minggu 3 s.d. Minggu 14), **Nadia (Role: Quality Assurance)** bertanggung jawab memastikan kualitas produk dari tahap analisis kebutuhan hingga pasca-rilis Production:

| Dimensi Kontribusi | Capaian Terverifikasi | Lokasi Artefak di Repositori |
|---|---|---|
| **Total Tiket QA Diselesaikan** | **36 Tiket (`MJ-013` s.d. `MJ-213`)** sepanjang Minggu 3–14 | Daftar lengkap pada [Bagian 4](#4-daftar-lengkap-kontribusi-qa-per-minggu-mj-013-sd-mj-213) |
| **Dokumentasi & Laporan QA** | **42 berkas Markdown** terstruktur (induk, subdirektori evidence, bukti Postman, arsip Sprint 1) | [`docs/qa/`](skenario-mvp.md) |
| **Aset Uji API Otomatis** | **2 Koleksi Postman/Newman** (`MOJIJI-MVP` & paket regression `mojiji`) + `6` file environment (`local`, `staging`, `production`) | `tests/api/` & `postman/` |
| **Cakupan Verifikasi Produk** | **11/11 User Stories** (`US-001`–`US-011`) & **7/7 NFR PRD** lulus dengan **0 Bug Blocker** | [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md), [`laporan-qa-final.md`](laporan-qa-final.md) |
| **Kepatuhan Keamanan Arsip** | **0 password asli, 0 token JWT aktif, 0 API key** tersimpan; seluruh uji Production memakai akun dummy sementara yang dibersihkan | [`test-evidence/README.md`](test-evidence/README.md) |

---

## 2. Struktur Arsip Test Evidence & Berkas di `docs/qa/`

Seluruh dokumentasi pengujian dan bukti uji sudah diarsipkan di folder `docs/qa/` mengikuti standar Docusaurus (`_category_.json` + pengelompokan arsip agar sidebar tetap rapi):

```mermaid
flowchart TD
    Root["docs/qa/ (Quality Assurance)"] --> Main["Dokumen Utama (sidebar_position 1–22)<br/>Skenario, Regression, AC/NFR, Laporan Sprint & Final"]
    Root --> Ev["test-evidence/<br/>Indeks & Bukti per US (US-001 s.d. US-011) + NFR/Bug"]
    Root --> PM["bukti-postman/<br/>Laporan Runner Staging & Production (MJ-104)"]
    Root --> Arsip["arsip-tiket/<br/>12 Berkas Pengujian Per Tiket Sprint 1 (M3–M8)"]
    RepoTests["tests/api/ & postman/"] --> Newman["Koleksi JSON & Environment Staging/Prod/Local"]
```

### Direktori Utama & Tautan Arsip
1. **Perencanaan & Standar Mutu (`M3`–`M9`):**
   - [`skenario-mvp.md`](skenario-mvp.md) · [`definition-of-done.md`](definition-of-done.md) · [`skenario-sprint2.md`](skenario-sprint2.md) · [`review-ac-sprint2.md`](review-ac-sprint2.md)
2. **Paket & Bukti Pengujian API Postman (`MJ-049`, `MJ-087`, `MJ-104`, `MJ-125`):**
   - [`paket-regression-postman.md`](paket-regression-postman.md) · [`hasil-postman-mvp.md`](hasil-postman-mvp.md) · [`bukti-postman/README.md`](bukti-postman/README.md) · [`bukti-postman/laporan-postman-staging.md`](bukti-postman/laporan-postman-staging.md) · [`bukti-postman/laporan-postman-production.md`](bukti-postman/laporan-postman-production.md)
   - Koleksi & Environment di repositori: `tests/api/MOJIJI-MVP.postman_collection.json`, `tests/api/mojiji.postman_collection.json`, `tests/api/staging.postman_environment.json`, `tests/api/production.postman_environment.json`, `tests/api/local.postman_environment.json` (plus format YAML di `postman/`).
3. **Laporan Eksekusi, Performa & Keputusan Sprint (`M8`–`M11`):**
   - [`laporan-sprint1.md`](laporan-sprint1.md) · [`hasil-sprint2.md`](hasil-sprint2.md) · [`performa-cache.md`](performa-cache.md) · [`hasil-reminder.md`](hasil-reminder.md) · [`regression-rc.md`](regression-rc.md) · [`laporan-sprint2.md`](laporan-sprint2.md)
4. **Verifikasi Production, Final RC & Pasca-Rilis (`M12`–`M14`):**
   - [`smoke-production.md`](smoke-production.md) · [`hasil-production.md`](hasil-production.md) · [`monitoring-bug-production.md`](monitoring-bug-production.md) · [`regression-final.md`](regression-final.md) · [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md) · [`smoke-final-post-release.md`](smoke-final-post-release.md) · [`laporan-qa-final.md`](laporan-qa-final.md)
5. **Subdirektori Arsip Test Evidence (`docs/qa/test-evidence/`):**
   - [`test-evidence/README.md`](test-evidence/README.md) *(Indeks keterlacakan 11 US & NFR)*
   - [`test-evidence/evidence-us007-us002-auth.md`](test-evidence/evidence-us007-us002-auth.md)
   - [`test-evidence/evidence-us001-us008-catalog.md`](test-evidence/evidence-us001-us008-catalog.md)
   - [`test-evidence/evidence-us003-us004-us009-tracker.md`](test-evidence/evidence-us003-us004-us009-tracker.md)
   - [`test-evidence/evidence-sprint2-fitur.md`](test-evidence/evidence-sprint2-fitur.md)
   - [`test-evidence/evidence-nfr-dan-bug.md`](test-evidence/evidence-nfr-dan-bug.md)
   - Folder `docs/qa/test-evidence/screenshots/` (berisi `.gitkeep` sebagai wadah opsional tangkapan layar UI untuk presentasi; seluruh bukti API tersensor dan status retest telah terdokumentasi di berkas Markdown di atas).
6. **Arsip Berkas Per-Tiket Sprint 1 (`docs/qa/arsip-tiket/`):**
   - [`test-case-template.md`](arsip-tiket/test-case-template.md) · [`review-ac.md`](arsip-tiket/review-ac.md) · [`pertanyaan-ac.md`](arsip-tiket/pertanyaan-ac.md) · [`rencana-environment.md`](arsip-tiket/rencana-environment.md) · [`test-case-auth.md`](arsip-tiket/test-case-auth.md) · [`smoke-skeleton.md`](arsip-tiket/smoke-skeleton.md) · [`template-bug.md`](arsip-tiket/template-bug.md) · [`monitoring-bug.md`](arsip-tiket/monitoring-bug.md) · [`hasil-catalog.md`](arsip-tiket/hasil-catalog.md) · [`hasil-tracker.md`](arsip-tiket/hasil-tracker.md) · [`hasil-regression.md`](arsip-tiket/hasil-regression.md) · [`regression-m8.md`](arsip-tiket/regression-m8.md)

---

## 3. Hasil Audit Kelengkapan Berkas & Validasi Tautan (`MJ-213`)

Sesuai langkah kerja `MJ-213` (*"Pastikan semua berkas ada di docs/qa"* dan *"Cek tautan"*), dilakukan pemindaian otomatis terhadap seluruh **42 berkas `.md`** di dalam `docs/qa/` (termasuk subdirektori `test-evidence/`, `bukti-postman/`, dan `arsip-tiket/`):

| Item Pemeriksaan Arsip | Hasil Audit | Keterangan |
|---|---|---|
| **Keberadaan Berkas di `docs/qa/`** | **42 berkas `.md` lengkap** | Seluruh deliverables Sprint 1, Sprint 2, Production, Final RC, & Penutup tersimpan |
| **Validasi Tautan Internal Markdown** | **0 Broken Links** | Seluruh tautan relatif antar-dokumen QA dan lintas-folder (`../deployment/batas-hosting.md`, `../api/api-contract-mvp.md`) mengarah ke berkas yang valid |
| **Konfigurasi Kategori Docusaurus** | **3 berkas `_category_.json` aktif** | `docs/qa/`, `docs/qa/arsip-tiket/`, `docs/qa/bukti-postman/`, dan `docs/qa/test-evidence/` tertata rapi |
| **Kebersihan Data Uji** | **Aman (Tanpa Secret)** | Tidak ada kredensial asli, token aktif, atau data pengguna nyata di dokumen maupun koleksi `tests/api/` |

---

## 4. Daftar Lengkap Kontribusi QA per Minggu (`MJ-013` s.d. `MJ-213`)

| Minggu | Tiket | Ringkasan Aktivitas & Kontribusi QA | Artefak / Bukti Utama |
|:---:|:---:|---|---|
| **M3** | `MJ-013` | Setup struktur folder `docs/qa/`, template test case, dan fondasi Postman | [`test-case-template.md`](arsip-tiket/test-case-template.md) |
| **M3** | `MJ-014` | Review User Story & Acceptance Criteria PRD serta mencatat celah AC | [`review-ac.md`](arsip-tiket/review-ac.md), [`pertanyaan-ac.md`](arsip-tiket/pertanyaan-ac.md) |
| **M4** | `MJ-030` | Menyusun skenario tes resmi 7 User Story MVP (`US-007`, `002`, `001`, `008`, `003`, `004`, `009`) | [`skenario-mvp.md`](skenario-mvp.md) |
| **M4** | `MJ-031` | Review kejelasan AC & menyusun pedoman *Definition of Done* (DoD) tim | [`definition-of-done.md`](definition-of-done.md) |
| **M4** | `MJ-032` | Menyusun rencana environment uji & aturan data dummy aman | [`rencana-environment.md`](arsip-tiket/rencana-environment.md) |
| **M5** | `MJ-048` | Menyusun test case rinci Register dan Login/Logout mengacu kontrak API | [`test-case-auth.md`](arsip-tiket/test-case-auth.md) |
| **M5** | `MJ-049` | Membuat koleksi Postman awal di `tests/api/` & pengecekan `/health` | `tests/api/MOJIJI-MVP.postman_collection.json` |
| **M5** | `MJ-050` | Menyusun *smoke test skeleton* untuk validasi awal layanan | [`smoke-skeleton.md`](arsip-tiket/smoke-skeleton.md) |
| **M6** | `MJ-068` | Pengujian fungsional Register, Login (`HttpOnly`), dan Logout di Staging | [`test-evidence/evidence-us007-us002-auth.md`](test-evidence/evidence-us007-us002-auth.md) |
| **M6** | `MJ-069` | Pengujian Pencarian & Detail Catalog serta pengukuran awal waktu respons | [`hasil-catalog.md`](arsip-tiket/hasil-catalog.md) |
| **M6** | `MJ-070` | Setup template laporan bug, pelacakan temuan (`BUG-001`–`004`), & prosedur retest | [`template-bug.md`](arsip-tiket/template-bug.md), [`monitoring-bug.md`](arsip-tiket/monitoring-bug.md) |
| **M7** | `MJ-085` | Menguji Tracker (`watching`/`completed`, `+1`, dashboard, isolasi lintas akun) | [`hasil-tracker.md`](arsip-tiket/hasil-tracker.md) |
| **M7** | `MJ-086` | Regression awal Register–Detail dan perbandingan performa Redis Cache | [`hasil-regression.md`](arsip-tiket/hasil-regression.md) |
| **M7** | `MJ-087` | Menjalankan koleksi Postman endpoint inti MVP di Staging (`BUG-001` & `004` ditemukan & ditangani) | [`hasil-postman-mvp.md`](hasil-postman-mvp.md) |
| **M8** | `MJ-102` | Regression penuh 8 tahap alur inti MVP pada Desktop & Mobile HP di Staging/Prod | [`regression-m8.md`](arsip-tiket/regression-m8.md) |
| **M8** | `MJ-103` | Verifikasi formal seluruh AC MVP & NFR sebagai *quality gate* rilis UTS (`16/16 PASS`) | [`verifikasi-ac-mvp-nfr.md`](verifikasi-ac-mvp-nfr.md) |
| **M8** | `MJ-104` | Dokumentasi bukti runner Postman Core API di Staging (`12/12`) & Production (`12/12`) | [`bukti-postman/README.md`](bukti-postman/README.md) |
| **M8** | `MJ-105` | Laporan penutup Sprint 1, status penutupan bug (`0` terbuka), & analisis risiko Sprint 2 | [`laporan-sprint1.md`](laporan-sprint1.md) |
| **M8–9** | *(Docusaurus)* | Standardisasi & konsolidasi folder `docs/qa/` (frontmatter YAML, arsip tiket, kategori sidebar) sesuai handoff DevOps | `docs/qa/_category_.json`, [`arsip-tiket/`](arsip-tiket/regression-m8.md) |
| **M9** | `MJ-123` | Penyusunan 12 skenario tes Sprint 2 (`US-005`, `US-010`, `US-011`) format *Given-When-Then* | [`skenario-sprint2.md`](skenario-sprint2.md) |
| **M9** | `MJ-124` | Review AC Sprint 2 Frontend & Backend + kontrak API (`Q-124-01` s.d. `Q-124-10`) | [`review-ac-sprint2.md`](review-ac-sprint2.md) |
| **M9** | `MJ-125` | Membuat paket regression Postman berulang (`23` request + cleanup otomatis) & environment | [`paket-regression-postman.md`](paket-regression-postman.md), `tests/api/mojiji.postman_collection.json` |
| **M10** | `MJ-141` | Eksekusi tes UI & API Komentar, Profil, dan Dark/Light Mode (`12/12 PASS`) | [`hasil-sprint2.md`](hasil-sprint2.md) |
| **M10** | `MJ-142` | Mengumpulkan & mengindeks Test Evidence MVP per User Story (`US-001`–`009`) | [`test-evidence/README.md`](test-evidence/README.md) |
| **M10** | `MJ-143` | Benchmark 20 kata kunci pencarian Redis Cache (`20/20 &lt; 300 ms`, rata-rata `79.7 ms`, `0` error `429`) | [`performa-cache.md`](performa-cache.md) |
| **M11** | `MJ-158` | Menguji Reminder & Web Push (`US-006`): `/sw.js`, VAPID key, subscription, validasi waktu, & worker 60s | [`hasil-reminder.md`](hasil-reminder.md) |
| **M11** | `MJ-159` | Regression penuh Release Candidate (`v1.1.0-rc1`) di Staging (`10/10` web + `34/34` API PASS) | [`regression-rc.md`](regression-rc.md) |
| **M11** | `MJ-160` | Laporan Sprint 2 & rekomendasi resmi keputusan fitur Reminder: **LANJUT (GO)** | [`laporan-sprint2.md`](laporan-sprint2.md) |
| **M12** | `MJ-177` | Smoke test cepat URL publik Production (`https://mojiji.web.id`) setelah deploy penuh | [`smoke-production.md`](smoke-production.md) |
| **M12** | `MJ-178` | Uji E2E 25 langkah alur lengkap di Production (`24/25 PASS` + observasi `OBS-PROD-01`) | [`hasil-production.md`](hasil-production.md) |
| **M12** | `MJ-179` | Pemantauan & retest bug Production (`OBS-RC-01` & `BUG-002` CLOSED; eskalasi `OBS-PROD-01`) | [`monitoring-bug-production.md`](monitoring-bug-production.md) |
| **M13** | `MJ-194` | Regression penuh Final RC di Staging (`10/10` aset `200` + `36/36` skenario API PASS) | [`regression-final.md`](regression-final.md) |
| **M13** | `MJ-195` | Verifikasi akhir seluruh `11/11` User Stories & `7/7` aspek NFR + *QA Sign-Off* Final RC | [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md) |
| **M13** | `MJ-196` | Melengkapi Test Evidence akhir termasuk bukti Sprint 2 & retest Staging `MJ-189` (`401`) | [`test-evidence/evidence-sprint2-fitur.md`](test-evidence/evidence-sprint2-fitur.md), [`test-evidence/evidence-nfr-dan-bug.md`](test-evidence/evidence-nfr-dan-bug.md) |
| **M14** | `MJ-211` | Smoke test final pasca-rilis di `https://mojiji.web.id` (`10/10` rute + `21/21` alur inti PASS) | [`smoke-final-post-release.md`](smoke-final-post-release.md) |
| **M14** | `MJ-212` | Menyusun Laporan QA Final proyek (cakupan, hasil akhir, status bug, risiko, lampiran) | [`laporan-qa-final.md`](laporan-qa-final.md) |
| **M14** | `MJ-213` | Mengarsipkan seluruh Test Evidence, memvalidasi tautan `docs/qa/`, & merangkum kontribusi QA | [`ringkasan-kontribusi-qa.md`](ringkasan-kontribusi-qa.md) |

---

## 5. Kolaborasi & Handoff Lintas Peran

Selain eksekusi pengujian, kontribusi QA dalam alur kerja tim MOJIJI mencakup titik *handoff* resmi antar-peran:
- **Ke Backend (Syafii) & Frontend (Dika):** Review celah AC dan kontrak API (`MJ-014`, `MJ-031`, `MJ-124`), serta pelaporan bug disertai langkah reproduksi hingga verifikasi ulang (*retest*) pada `BUG-001`, `BUG-002`, `BUG-003`, `OBS-RC-01`, dan `OBS-PROD-01` (`MJ-189`).
- **Ke DevOps (Aji):** Menjadi *quality gate* sebelum rilis penting — *QA Sign-Off* MVP UTS (`MJ-103`), rekomendasi **LANJUT (GO)** fitur Reminder Sprint 2 (`MJ-160`), persetujuan Final Release Candidate (`MJ-194` & `MJ-195`), serta verifikasi smoke test pasca-rilis Production (`MJ-211`).
