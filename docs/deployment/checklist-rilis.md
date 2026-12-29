---
title: "Checklist Kesiapan Rilis Final & Success Criteria"
sidebar_label: "Checklist Rilis Final"
sidebar_position: 16
description: "Verifikasi 4 gerbang kesiapan rilis DevOps dan pemenuhan 9 Success Criteria PRD (Bagian 20) untuk rilis final v1.2.0 Mojiji AnimeList."
tags: [infrastruktur, devops, release, checklist, success-criteria, final-sprint]
---

# Checklist Kesiapan Rilis Final & Success Criteria

Dokumen ini disusun sebagai bahan evaluasi bersama tim pada akhir **Final Sprint (Minggu 13)** berdasarkan **9 Success Criteria PRD (Bagian 20)** serta empat gerbang rilis wajib DevOps: **status tiket Done**, **kelengkapan dokumen**, **kebersihan secret**, dan **kesiapan backup/rollback**.

---

## 1. Gerbang Kesiapan Rilis Utama

### A. Status Kualitas & Stabilitas Sistem
- [x] Seluruh 11 User Story (`US-001` s.d. `US-011`, termasuk `US-006` Manual Reminder) diverifikasi **LULUS** oleh QA pada [`verifikasi-ac-final-nfr.md`](../qa/verifikasi-ac-final-nfr.md).
- [x] Regression penuh Final RC, verifikasi AC/NFR, serta smoke test & laporan QA final mencatat **0 bug blocker terbuka**; perbaikan hardening `OBS-PROD-01` (pencabutan token JWT di Redis saat logout) telah aktif di Production sejak rilis final `v1.2.0` (`PR #506`).
- [x] **Final RC Tag:** Tag **`v1.2.0-rc`** ditetapkan pada `develop` (`89e07e6`), Staging Pipeline (`#188`, `#189`, `#197`) & Health Monitor (`#26`) hijau, dan seluruh `/health` Production & Staging (`200 OK`) terverifikasi.
- [x] **Rilis Final Product (`v1.2.0`):** `develop` telah dipromosikan ke `main` (`PR #506`, `9778576`), `Production Pipeline #8` selesai hijau, tag **`v1.2.0`** ditetapkan, `10/10` endpoint live smoke test `https://mojiji.web.id` lulus `200 OK` (termasuk pencarian ter-cache `257 ms` dan aktifnya pencabutan JWT Redis di Production).
- [x] **Audit Akhir Repositori & Board:** Audit menyeluruh ([`audit-akhir-repo-board.md`](audit-akhir-repo-board.md)) memastikan `0` secret leak, `.env.example` lengkap, `README.md` valid (`30/30` tautan lokal), Plan vs Actual terisi penuh hingga `v1.2.0`, dan status `27` issue terbuka tercatat transparan (QA, Backend, DevOps 100% closed).
- [x] **Retrospektif Tim & Arsip Board Kanban:** Hasil retrospektif lintas-peran ([`retrospektif-dan-arsip-kanban.md`](../prd/retrospektif-dan-arsip-kanban.md)) dan ekspor lengkap `237` tiket Kanban (`docs/prd/arsip-board-kanban.csv`) beserta bukti kontribusi `6/6` anggota tim (`260` PR, `513` commits) telah tersimpan dan disinkronkan.
- [ ] **Tindak Lanjut Pasca-Rilis Non-Blocker:** Penutupan administratif 10 issue lama yang artefaknya sudah selesai (DBA `8`, FE `2`), cek akhir publik Frontend & DBA, serta penyelesaian materi presentasi UI/UX (`docs/ui-ux/`).

### B. Kelengkapan Dokumentasi
- [x] **README & Status CI/CD:** Badge workflow CI, Staging, Production, Health Monitor, dan tabel alur kerja tersedia di `README.md`.
- [x] **API & Arsitektur:** Dokumentasi `docs/api/` dan `docs/architecture/` selaras dengan kode final 6 microservices.
- [x] **Database & Verifikasi Data:** Panduan ekspor data, seed demo, dokumentasi skema final, verifikasi konsistensi Production (`8/8` migrasi, `30` constraint, `11.36 MB`), serta arsip kontribusi DBA selesai.
- [x] **Deployment & Operasional:** `docs/deployment/` memuat panduan indeks (`README.md`), arsitektur topologi (`architecture.md`), peta URL, variabel env tanpa nilai, RAM aktual 13 kontainer, pemantauan 6 jam (`check-health.sh`), TLS/domain, dan runbook lengkap yang dipublikasikan live di **`https://docs.mojiji.web.id`**.
- [x] **Quality Assurance:** Laporan regresi akhir, matriks AC/NFR, Test Evidence, smoke post-release, laporan QA final, dan ringkasan kontribusi QA tersedia lengkap di `docs/qa/`.
- [x] **PRD Plan vs Actual:** Kolom *Actual* dan *Reason* untuk Sprint 1, Sprint 2, dan Final Sprint terisi lengkap dan sinkron pada [`docs/prd/README.md`](../prd/README.md) serta [`docs/prd/Mini_PRD_MOJIJI.docx`](../prd/Mini_PRD_MOJIJI.docx).
- [ ] **Dokumentasi Presentasi Non-Blocker UI/UX:** Penyelesaian aset demo final, arsip desain, dan materi presentasi UI/UX di `docs/ui-ux/`.

### C. Kebersihan Rahasia (*Zero Secret Leak*)
- [x] Tidak ada berkas `.env` riil, private key SSH, string koneksi Supabase/Upstash, `JWT_SECRET`, `INTERNAL_KEY`, atau `VAPID_PRIVATE_KEY` yang tersimpan di kode sumber maupun dokumen repositori.
- [x] Seluruh rahasia Production (`PROD_*`, `PROD_INTERNAL_KEY`) dan Staging (`STAGING_*`, `INTERNAL_KEY`) tersimpan terenkripsi di **GitHub Actions Secrets** serta ditulis dengan izin `chmod 600` pada `.env` VPS.
- [x] Pasangan kunci VAPID Production dan Staging terpisah (`GET /api/notifications/public-key` mengembalikan kunci berbeda antar-lingkungan).

### D. Kesiapan Backup & Pemulihan (*Disaster Recovery*)
- [x] Pipeline `.github/workflows/production.yml` dan skrip `infra/scripts/deploy.sh` otomatis menjalankan `pg_dump` (`postgres:17-alpine`) sebelum `dbmate up` dan membatalkan deploy jika berkas backup gagal atau kosong.
- [x] Mekanisme auto-rollback (`PREV_TAG` / `.last_good_tag`) dan skrip pemulihan manual `infra/scripts/rollback.sh` serta SOP restore [`runbook.md`](runbook.md) tersedia dan tidak pernah menjalankan `dbmate down` otomatis.

---

## 2. Verifikasi 9 Success Criteria PRD (Bagian 20)

| No | Success Criteria PRD | Bukti Verifikasi Aktual | Status |
| :---: | :--- | :--- | :---: |
| 1 | Semua fitur MVP berjalan dan lulus Acceptance Criteria | `7/7` User Story MVP (`US-001`–`004`, `US-007`–`009`) + `4/4` User Story lanjutan (`US-005`, `006`, `010`, `011`) dinyatakan **LULUS** pada [`verifikasi-ac-final-nfr.md`](../qa/verifikasi-ac-final-nfr.md) | **Terpenuhi** |
| 2 | Tidak ada blocker bug | **0 bug blocker terbuka** pada laporan regresi & QA final; observasi rendah `OBS-PROD-01` telah diperbaiki dan aktif di Production `v1.2.0` | **Terpenuhi** |
| 3 | Core user flow dapat diselesaikan (`Register → Login → Cari → Detail → Tracker`) | Lulus uji alur lengkap di Production dan Staging Final RC beserta alur Komentar, Profil, Tema, dan Reminder | **Terpenuhi** |
| 4 | Core API telah diuji (Postman) | Koleksi `tests/api/mojiji.postman_collection.json` berjalan otomatis pada `.github/workflows/ci.yml` dan diverifikasi ulang di `docs/qa/test-evidence/` | **Terpenuhi** |
| 5 | Aplikasi dapat diakses online lewat URL publik (HTTPS) | `https://mojiji.web.id` (Production Final **`v1.2.0`**, `PR #506`) dan `https://staging.mojiji.web.id` (Staging) aktif HTTPS Let's Encrypt, ditambah `https://docs.mojiji.web.id` | **Terpenuhi** |
| 6 | Pencarian dengan cache `< 300 ms` dan tidak terkena batas Tenrai saat pengujian | `20/20` kata kunci `< 300 ms` (rata-rata `79.7 ms`; detail Final RC `50.3 ms`; Production `68.7–85.5 ms`; uji live `v1.2.0` `257 ms`), `0` error `429` | **Terpenuhi** |
| 7 | Staging dan production berjalan di VPS dengan RAM terpakai `< 75%` | Beban aktual 13 kontainer bersamaan adalah `257.41 MiB` dengan RAM host **`795 MB` (`40.42%` dari `1.967 MB`)**, di bawah ambang `75%` (`1.536 MB`) | **Terpenuhi** |
| 8 | Dokumentasi tersedia (`README`, API, arsitektur, deployment) | `README.md`, `docs/api/`, `docs/architecture/`, `docs/deployment/`, `docs/database/`, dan `docs/qa/` tersedia dan terpublikasi di `https://docs.mojiji.web.id` | **Terpenuhi** |
| 9 | Setiap anggota memiliki kontribusi yang dapat dibuktikan (tiket dan commit) | **6/6 anggota tim** memiliki bukti commit aktif di GitHub (`aji-banyu` 228, `spycy123` 115, `nadiapatricia101` 65, `andika-as` 64, `Muhammad-RYAN-Alfauzi` 35, `massan19` 6) serta `260` Pull Requests; rincian `27` issue terbuka dicatat transparan pada [`audit-akhir-repo-board.md`](audit-akhir-repo-board.md) | **Terpenuhi & Dijelaskan** |

---

## 3. Catatan Koordinasi Lintas-Peran Pasca-Rilis

1. **DBA (Ryan) & QA (Nadia):** Seluruh laporan verifikasi database Production dan laporan QA final telah selesai dan ter-*merge* ke `develop`.
2. **UI/UX (Ichsan):** Penambahan aset demo/presentasi akhir di `docs/ui-ux/` bersifat non-blocker terhadap operasional Production.
3. **DevOps, Frontend, Backend (Aji, Andika, Syafii):** Rilis Final Product **`v1.2.0`** (`PR #506` / `9778576`) telah live dan terverifikasi pada `https://mojiji.web.id` (termasuk aktifnya pencabutan JWT Redis saat logout), diikuti verifikasi cek akhir Backend ([`cek-akhir-production.md`](../api/cek-akhir-production.md)) dan publikasi portal dokumentasi `https://docs.mojiji.web.id`.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
