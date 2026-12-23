---
title: "Checklist Kesiapan Rilis Final & Success Criteria (MJ-200)"
sidebar_position: 15
tags: [infrastruktur, devops, release, checklist, success-criteria, final-sprint, mj-200]
---

# Checklist Kesiapan Rilis Final & Success Criteria (`MJ-200`)

Dokumen ini disusun sebagai bahan evaluasi bersama tim pada akhir **Final Sprint (Minggu 13)** berdasarkan **9 Success Criteria PRD (Bagian 20)** serta empat gerbang rilis wajib DevOps: **status tiket Done**, **kelengkapan dokumen**, **kebersihan secret**, dan **kesiapan backup/rollback**.

---

## 1. Gerbang Kesiapan Rilis Utama (`MJ-200`)

### A. Status Tiket & Stabilitas Sistem
- [x] Seluruh 11 User Story (`US-001` s.d. `US-011`, termasuk `US-006` Manual Reminder) diverifikasi **LULUS** oleh QA pada [`verifikasi-ac-final-nfr.md`](../qa/verifikasi-ac-final-nfr.md) (`MJ-195`).
- [x] Regression penuh Final RC (`MJ-194`) mencatat **0 bug blocker terbuka**; temuan hardening rendah `OBS-PROD-01` (pencabutan token JWT di Redis saat logout) sudah ditutup pada `PR #484` (`MJ-189`).
- [x] Rilis lengkap `v1.1.0` (`MJ-180`) sudah live dan sehat pada Production (`https://mojiji.web.id`) maupun Staging (`https://staging.mojiji.web.id`).
- [x] **Final RC Tag (`MJ-197`):** Tag **`v1.2.0-rc`** ditetapkan pada `develop` (`89e07e6`), Staging Pipeline Run `#188` hijau, dan seluruh `/health` Staging & Production (`200 OK`) terverifikasi.
- [ ] **Rilis Penutup Minggu 14 (`MJ-214` – `MJ-216`):** Sinkronisasi `develop` → `main` untuk rilis final Production dan verifikasi pasca-rilis.

### B. Kelengkapan Dokumentasi
- [x] **README & Status CI/CD (`MJ-198`):** Badge workflow CI, Staging, Production, Health Monitor, dan tabel 6 alur kerja tersedia di `README.md`.
- [x] **API & Arsitektur (`MJ-191`, `MJ-208`):** Dokumentasi `docs/api/` dan `docs/architecture/` selaras dengan kode final 6 microservices.
- [x] **Deployment & Operasional (`MJ-181` – `MJ-183`, `MJ-199`):** `docs/deployment/` memuat peta URL, variabel env tanpa nilai, RAM aktual 13 kontainer, pemantauan 6 jam (`check-health.sh`), TLS/domain, dan runbook.
- [x] **Quality Assurance (`MJ-194` – `MJ-196`):** Laporan regresi akhir, matriks AC/NFR, dan indeks Test Evidence tersedia lengkap di `docs/qa/`.
- [x] **PRD Plan vs Actual (`MJ-200`):** Kolom *Actual* dan *Reason* untuk Sprint 1, Sprint 2, dan Final Sprint terisi pada [`docs/prd/README.md`](../prd/README.md).
- [ ] **Tiket Dokumentasi/Demo Non-Blocker Tim Lain:** Penuntasan dokumentasi ekspor DB & seed demo DBA (`MJ-175`, `MJ-176`) serta aset final & materi presentasi UI/UX (`MJ-165`–`MJ-167`, `MJ-185`, `MJ-201`).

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
| 5 | Aplikasi dapat diakses online lewat URL publik (HTTPS) | `https://mojiji.web.id` (Production `v1.1.0`) dan `https://staging.mojiji.web.id` (Staging) aktif HTTPS Let's Encrypt (`MJ-180`, `MJ-182`) | **Terpenuhi** |
| 6 | Pencarian dengan cache `< 300 ms` dan tidak terkena batas Tenrai saat pengujian | `20/20` kata kunci `< 300 ms` (rata-rata `79.7 ms` pada `MJ-143`; detail Final RC `50.3 ms`; Production `68.7–85.5 ms`), `0` error `429` | **Terpenuhi** |
| 7 | Staging dan production berjalan di VPS dengan RAM terpakai `< 75%` | Beban aktual 13 kontainer bersamaan pasca-`v1.1.0` adalah `257.41 MiB` dengan RAM host **`795 MB` (`40.42%` dari `1.967 MB`)**, di bawah ambang `75%` (`1.536 MB`) | **Terpenuhi** |
| 8 | Dokumentasi tersedia (`README`, API, arsitektur, deployment) | `README.md` (`MJ-198`), `docs/api/` & `docs/architecture/` (`MJ-191`, `MJ-208`), `docs/deployment/` (`MJ-199`), dan `docs/qa/` (`MJ-196`) tersedia | **Terpenuhi** |
| 9 | Setiap anggota memiliki kontribusi yang dapat dibuktikan (tiket dan commit) | Riwayat PR & commit per peran tercatat di GitHub dan selaras dengan `docs/prd/team-breakdown.md` *(tindak lanjut non-blocker sisa tiket Minggu 12–13 dibahas bersama tim)* | **Dalam Finalisasi Tim** |

---

## 3. Catatan Pembahasan Tim Jelang Rilis Akhir (`MJ-197` & Minggu 14)

Hal yang perlu dibahas singkat bersama seluruh anggota tim (Andika, Syafii, Ryan, Nadia, Ichsan):
1. **DBA (Ryan):** Konfirmasi penyelesaian `MJ-175` (panduan ekspor `pg_dump` & batas free tier di `docs/database/`) dan `MJ-176` (seed data demo versi lengkap) sebelum rilis akhir Minggu 14.
2. **UI/UX (Ichsan):** Pastikan aset demo/presentasi (`MJ-166`, `MJ-185`, `MJ-201`) terunggah ke `docs/ui-ux/` untuk kelengkapan presentasi dan portal dokumentasi.
3. **DevOps & QA (Aji & Nadia):** Final RC **`v1.2.0-rc`** (`MJ-197`) sudah diverifikasi pada Staging (`https://staging.mojiji.web.id`); langkah berikutnya di Minggu 14 adalah menuntaskan rilis penutup **`MJ-214`** (`develop` → `main`) setelah seluruh tiket penutup tim lengkap.

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-200** (Minggu 13).*
