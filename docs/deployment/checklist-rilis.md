---
title: "Checklist Kesiapan Rilis Final & Success Criteria"
sidebar_position: 16
tags: [infrastruktur, devops, release, checklist, success-criteria, final-sprint]
---

# Checklist Kesiapan Rilis Final & Success Criteria

Dokumen ini disusun sebagai bahan evaluasi bersama tim pada akhir **Final Sprint (Minggu 13)** berdasarkan **9 Success Criteria PRD (Bagian 20)** serta empat gerbang rilis wajib DevOps: **status tiket Done**, **kelengkapan dokumen**, **kebersihan secret**, dan **kesiapan backup/rollback**.

---

## 1. Gerbang Kesiapan Rilis Utama

### A. Status Tiket & Stabilitas Sistem
- [x] Seluruh 11 User Story (`US-001` s.d. `US-011`, termasuk `US-006` Manual Reminder) diverifikasi **LULUS** oleh QA pada [`verifikasi-ac-final-nfr.md`](../qa/verifikasi-ac-final-nfr.md) (`MJ-195`).
- [x] Regression penuh Final RC (`MJ-194`), verifikasi AC/NFR (`MJ-195`), serta smoke test & laporan QA final (`MJ-211`–`MJ-213`, `PR #496`–`#498`) mencatat **0 bug blocker terbuka**; perbaikan hardening rendah `OBS-PROD-01` (pencabutan token JWT di Redis saat logout, `MJ-189` / `PR #484`) sudah lulus di Staging dan akan tersinkron ke Production saat merge `MJ-214`.
- [x] Rilis lengkap `v1.1.0` (`MJ-180`) sudah live dan sehat pada Production (`https://mojiji.web.id`) maupun Staging (`https://staging.mojiji.web.id`).
- [x] **Final RC Tag (`MJ-197`):** Tag **`v1.2.0-rc`** ditetapkan pada `develop` (`89e07e6`), Staging Pipeline (`#188`, `#189`, `#197`) & Health Monitor (`#26`) hijau, dan seluruh `/health` Staging & Production (`200 OK`) terverifikasi.
- [x] **Rilis Final Product (`MJ-214`):** `develop` telah dipromosikan ke `main` (`PR #506`, `9778576`), `Production Pipeline #8` selesai hijau, tag **`v1.2.0`** ditetapkan, `10/10` endpoint live smoke test `https://mojiji.web.id` lulus `200 OK` (termasuk pencarian ter-cache `257 ms` dan aktifnya pencabutan JWT Redis `MJ-189` di Production).
- [x] **Audit Akhir Repositori & Board (`MJ-215`):** Audit menyeluruh (`docs/deployment/audit-akhir-repo-board.md`) memastikan `0` secret leak, `.env.example` lengkap, `README.md` valid (`30/30` tautan lokal), Plan vs Actual terisi penuh hingga `v1.2.0`, dan status `27` issue terbuka tercatat transparan (QA, Backend, DevOps 100% closed).
- [x] **Retrospektif Tim & Arsip Board Kanban (`MJ-216`):** Hasil retrospektif lintas-peran (`docs/prd/retrospektif-dan-arsip-kanban.md`) dan ekspor lengkap `237` tiket Kanban (`docs/prd/arsip-board-kanban.csv`) beserta bukti kontribusi `6/6` anggota tim (`260` PR, `513` commits) telah tersimpan dan disinkronkan pasca-`MJ-206` (`PR #510`).
- [ ] **Tindak Lanjut Pasca-Rilis Non-DevOps:** Penutupan administratif 10 issue lama yang sudah selesai (DBA `8`, FE `2`), cek akhir pasca-rilis (`MJ-203` FE, `MJ-209` DBA), serta penyelesaian materi presentasi UI/UX (`docs/ui-ux/`).

### B. Kelengkapan Dokumentasi
- [x] **README & Status CI/CD (`MJ-198`):** Badge workflow CI, Staging, Production, Health Monitor, dan tabel 6 alur kerja tersedia di `README.md`.
- [x] **API & Arsitektur (`MJ-191`, `MJ-208`):** Dokumentasi `docs/api/` dan `docs/architecture/` selaras dengan kode final 6 microservices.
- [x] **Database & Verifikasi Data (`MJ-174`–`176`, `MJ-192`–`193`, `MJ-210`):** Panduan ekspor data, seed demo, dokumentasi skema final, verifikasi konsistensi Production (`8/8` migrasi, `30` constraint, `11.36 MB`), serta arsip kontribusi DBA selesai (`PR #491`–`#495`).
- [x] **Deployment & Operasional (`MJ-181` – `MJ-183`, `MJ-199`):** `docs/deployment/` memuat arsitektur topologi (`architecture.md`), peta URL, variabel env tanpa nilai, RAM aktual 13 kontainer, pemantauan 6 jam (`check-health.sh`), TLS/domain, dan runbook lengkap.
- [x] **Quality Assurance (`MJ-194` – `MJ-196`, `MJ-211` – `MJ-213`):** Laporan regresi akhir, matriks AC/NFR, Test Evidence, smoke post-release, laporan QA final, dan ringkasan kontribusi QA tersedia lengkap di `docs/qa/`.
- [x] **PRD Plan vs Actual (`MJ-200`):** Kolom *Actual* dan *Reason* untuk Sprint 1, Sprint 2, dan Final Sprint terisi lengkap dan sinkron pada [`docs/prd/README.md`](../prd/README.md) serta [`docs/prd/Mini_PRD_MOJIJI.docx`](../prd/Mini_PRD_MOJIJI.docx).
- [ ] **Tiket Dokumentasi/Presentasi Non-Blocker UI/UX:** Penyelesaian aset demo final, arsip desain, dan materi presentasi UI/UX (`MJ-165`–`167`, `MJ-184`–`185`, `MJ-201`–`202`) di `docs/ui-ux/`.

### C. Kebersihan Rahasia (*Zero Secret Leak*)
- [x] Tidak ada berkas `.env` riil, private key SSH, string koneksi Supabase/Upstash, `JWT_SECRET`, `INTERNAL_KEY`, atau `VAPID_PRIVATE_KEY` yang tersimpan di kode sumber maupun dokumen repositori.
- [x] Seluruh rahasia Staging (`STAGING_*`, `INTERNAL_KEY`) dan Production (`PROD_*`, `PROD_INTERNAL_KEY`) tersimpan terenkripsi di **GitHub Actions Secrets** serta ditulis dengan izin `chmod 600` pada `.env` VPS.
- [x] Pasangan kunci VAPID Staging dan Production terpisah (`get /api/notifications/public-key` mengembalikan kunci berbeda antar-lingkungan).

### D. Kesiapan Backup & Pemulihan (*Disaster Recovery*)
- [x] Pipeline `.github/workflows/production.yml` dan skrip `infra/scripts/deploy.sh` otomatis menjalankan `pg_dump` (`postgres:17-alpine`) sebelum `dbmate up` dan membatalkan deploy jika berkas backup gagal atau kosong.
- [x] Mekanisme auto-rollback (`PREV_TAG` / `.last_good_tag`) dan skrip pemulihan manual `infra/scripts/rollback.sh` serta SOP restore [`runbook.md`](runbook.md) tersedia dan tidak pernah menjalankan `dbmate down` otomatis.

---

## 2. Verifikasi 9 Success Criteria PRD (Bagian 20)

| No | Success Criteria PRD | Bukti Verifikasi Aktual | Status |
| :---: | :--- | :--- | :---: |
| 1 | Semua fitur MVP berjalan dan lulus Acceptance Criteria | `7/7` User Story MVP (`US-001`–`004`, `US-007`–`009`) + `4/4` User Story Sprint 2 (`US-005`, `006`, `010`, `011`) dinyatakan **LULUS** pada `MJ-195` | **Terpenuhi** |
| 2 | Tidak ada blocker bug | **0 bug blocker terbuka** pada laporan `MJ-194` & `MJ-195`; `OBS-PROD-01` juga sudah diperbaiki di `MJ-189` | **Terpenuhi** |
| 3 | Core user flow dapat diselesaikan (`Register → Login → Cari → Detail → Tracker`) | Lulus uji alur lengkap di Production (`MJ-178`) dan Staging Final RC (`MJ-194`) beserta alur Komentar, Profil, Tema, dan Reminder | **Terpenuhi** |
| 4 | Core API telah diuji (Postman) | Koleksi `tests/api/mojiji.postman_collection.json` berjalan otomatis pada `.github/workflows/ci.yml` dan diverifikasi ulang di `MJ-194` / `MJ-196` | **Terpenuhi** |
| 5 | Aplikasi dapat diakses online lewat URL publik (HTTPS) | `https://mojiji.web.id` (Production Final **`v1.2.0`**, `PR #506`) dan `https://staging.mojiji.web.id` (Staging) aktif HTTPS Let's Encrypt (`MJ-180`, `MJ-182`, `MJ-214`) | **Terpenuhi** |
| 6 | Pencarian dengan cache `< 300 ms` dan tidak terkena batas Tenrai saat pengujian | `20/20` kata kunci `< 300 ms` (rata-rata `79.7 ms` pada `MJ-143`; detail Final RC `50.3 ms`; Production `68.7–85.5 ms`), `0` error `429` | **Terpenuhi** |
| 7 | Staging dan production berjalan di VPS dengan RAM terpakai `< 75%` | Beban aktual 13 kontainer bersamaan pasca-`v1.1.0` adalah `257.41 MiB` dengan RAM host **`795 MB` (`40.42%` dari `1.967 MB`)**, di bawah ambang `75%` (`1.536 MB`) | **Terpenuhi** |
| 8 | Dokumentasi tersedia (`README`, API, arsitektur, deployment) | `README.md` (`MJ-198`), `docs/api/` & `docs/architecture/` (`MJ-191`, `MJ-208`), `docs/deployment/` (`MJ-199`), dan `docs/qa/` (`MJ-196`) tersedia | **Terpenuhi** |
| 9 | Setiap anggota memiliki kontribusi yang dapat dibuktikan (tiket dan commit) | **6/6 anggota tim** memiliki bukti commit aktif di GitHub (`aji-banyu` 228, `spycy123` 115, `nadiapatricia101` 65, `andika-as` 64, `Muhammad-RYAN-Alfauzi` 35, `massan19` 6) serta `260` Pull Requests; QA, Backend (`MJ-206` `PR #510`), dan DevOps (`MJ-214`–`216`) 100% closed, sementara rincian `27` issue terbuka dicatat transparan pada [`audit-akhir-repo-board.md`](audit-akhir-repo-board.md) | **Terpenuhi & Dijelaskan** |

---

## 3. Catatan Pembahasan Tim Jelang Rilis Akhir

Hal yang perlu dikoordinasikan bersama seluruh anggota tim (Andika, Syafii, Ryan, Nadia, Ichsan):
1. **DBA (Ryan) & QA (Nadia):** Seluruh tiket dokumentasi & QA Minggu 12–14 (`MJ-175`–`176`, `MJ-192`–`193`, `MJ-210`, serta `MJ-211`–`213`) telah selesai dan ter-*merge* ke `develop`; Ryan tinggal menjalankan cek akhir `MJ-209` setelah `MJ-214`.
2. **UI/UX (Ichsan):** Pastikan aset demo/presentasi (`MJ-166`, `MJ-185`, `MJ-201`, `MJ-202`) terunggah ke `docs/ui-ux/` untuk kelengkapan presentasi akhir.
3. **DevOps, Frontend, Backend (Aji, Andika, Syafii):** Rilis Final Product **`v1.2.0`** (`MJ-214`, `PR #506` / `9778576`) telah live dan terverifikasi pada `https://mojiji.web.id` (termasuk aktifnya `MJ-189` penutup `OBS-PROD-01`), diikuti penutupan `MJ-206` Backend (`PR #510`) dan seluruh tiket DevOps (`MJ-214`–`216`); sisa penutup non-blocker adalah cek akhir Frontend (`MJ-203`), DBA (`MJ-209`), dan materi presentasi UI/UX.

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-200** (Minggu 13) dan diperbarui pada penutupan Minggu 14 (**MJ-214**, **MJ-215**, **MJ-216**).*
