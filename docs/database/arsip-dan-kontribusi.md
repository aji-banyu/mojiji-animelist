---
title: "Arsip Dokumen Skema & Ringkasan Kontribusi DBA (MJ-210)"
sidebar_position: 17
tags: [database, archive, contribution, schema, migration, mj-210, docusaurus]
---

# Arsip Dokumen Skema Final & Ringkasan Kontribusi DBA (`MJ-210`)

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Tiket** | `MJ-210` — Arsip dokumen skema dan ringkasan kontribusi DBA |
| **Pemilik** | Ryan (DBA) |
| **Prasyarat** | `MJ-193` (Dokumentasi skema final dan cara migrasi — Done) |
| **Lokasi Arsip Resmi** | `docs/database/` *(seluruh dokumen skema telah dipindahkan dari `database/docs/` ke `docs/database/` untuk portal Docusaurus)* |
| **Tanggal Penyusunan** | 23 Desember 2026 |

---

## 2. Kelengkapan Berkas Migrasi & Seed di Repositori (`database/`)

Pemeriksaan langsung pada direktori `database/` mengonfirmasi seluruh skrip migrasi Dbmate (`001` s.d. `008`) beserta skrip seed demo tersedia lengkap di repositori dan masing-masing memuat blok `-- migrate:up` serta `-- migrate:down` yang simetris:

| Kategori | Berkas | Schema / Cakupan | Status `-- migrate:up` & `down` / Idempotensi |
| :--- | :--- | :--- | :---: |
| Migrasi `001` | `database/migrations/001_create_user_schema.sql` | `user_service.users` | Lengkap (`up` & `down`) |
| Migrasi `002` | `database/migrations/002_create_tracker_schema.sql` | `tracker_service.trackers` | Lengkap (`up` & `down`) |
| Migrasi `003` | `database/migrations/003_add_tracker_constraints.sql` | Constraint & index dashboard tracker | Lengkap (`up` & `down`) |
| Migrasi `004` | `database/migrations/004_schema_interaction_dan_tabel_komen.sql` | Skema awal komentar publik | Lengkap (`up` & `down`) |
| Migrasi `005` | `database/migrations/005_update_tracker_status_constraint.sql` | Normalisasi status canonical lowercase | Lengkap (`up` & `down`) |
| Migrasi `006` | `database/migrations/006_update_interaction_schema_and_comments.sql` | Penyatuan `interaction_service`, `updated_at`, & trigger | Lengkap (`up` & `down`) |
| Migrasi `007` | `database/migrations/007_create_notification_schema.sql` | `notification_service.reminders` & `push_subscriptions` | Lengkap (`up` & `down`) |
| Migrasi `008` | `database/migrations/008_add_user_profile_and_tracker_activities.sql` | Profil `users`, `user_media`, `tracker_activities`, & `comments.parent_id` | Lengkap (`up` & `down`) |
| Seed Demo | `database/seeds/001_development_seeds.sql` | Akun demo (`@example.com`), tracker, aktivitas, komentar + balasan, & reminder | Idempoten (`WHERE NOT EXISTS` / `ON CONFLICT`) |
| Reset Seed | `database/seeds/reset_demo_seeds.sql` | Pembersihan terfokus hanya data 3 akun demo | Aman & transaksional |

---

## 3. Indeks Arsip Dokumen Database (`docs/database/`)

Seluruh dokumen perancangan, review constraint/index, dan panduan operasional basis data terindeks terpusat pada `docs/database/`:

### A. Fondasi, Konvensi, & Fase MVP
1. [`koneksi.md`](./koneksi.md) (`MJ-010`) — Konfigurasi koneksi PostgreSQL lokal Docker dan Supabase Staging.
2. [`kamus-data.md`](./kamus-data.md) (`MJ-011`, `MJ-193`) — Kamus data final seluruh 4 schema (`user_service`, `tracker_service`, `interaction_service`, `notification_service`).
3. [`database-guidelines.md`](./database-guidelines.md) (`MJ-027`) — Panduan pemisahan schema logis (*no cross-service FK*) & standar query berparameter.
4. [`aturan-migration.md`](./aturan-migration.md) (`MJ-027`, `MJ-193`) — Aturan Dbmate, uji lokal `down`/`up`, pipeline CI/CD otomatis, tinjauan log workflow, dan kebijakan rollback aman.
5. [`review-user.md`](./review-user.md) (`MJ-046`) — Audit constraint & index tabel `user_service.users`.
6. [`staging-setup.md`](./staging-setup.md) (`MJ-047`) — Persiapan project Supabase Staging dan verifikasi Session Pooler.
7. [`staging.md`](./staging.md) (`MJ-066`) — Laporan bootstrap & eksekusi migrasi pertama ke Supabase Staging.
8. [`review-tracker.md`](./review-tracker.md) (`MJ-067`) — Audit constraint & index tabel `tracker_service.trackers`.
9. [`performa.md`](./performa.md) (`MJ-082`) — Evaluasi performa query dashboard dan efektivitas index `idx_trackers_user_status`.
10. [`skema-mvp.md`](./skema-mvp.md) (`MJ-084`) — Arsip skema basis data fase MVP (`001`–`003`).

### B. Pengembangan Sprint 2 & Operasional Production
11. [`rancangan-notification.md`](./rancangan-notification.md) (`MJ-122`) — Perancangan awal schema `notification_service` (`reminders` & `push_subscriptions`).
12. [`review-interaction-notification.md`](./review-interaction-notification.md) (`MJ-140`) — Evaluasi index dan constraint `interaction_service` & `notification_service`.
13. [`technical-review.md`](./technical-review.md) (`MJ-156`) — Technical review basis data lintas migrasi `001`–`007`.
14. [`skema-sprint2.md`](./skema-sprint2.md) (`MJ-157`, `MJ-193`) — Dokumentasi skema final (`001`–`008`), ERD logis lengkap 7 tabel, & daftar migrasi.
15. [`review-migrasi-production.md`](./review-migrasi-production.md) (`MJ-174`) — Review kesiapan transisi Production (`004`–`008`) & perbaikan pre-migration `pg_dump`.
16. [`ekspor-data.md`](./ekspor-data.md) (`MJ-175`) — Panduan ekspor `pg_dump`, pemulihan ke Postgres lokal, & batasan Supabase Free Tier.
17. [`arsip-dan-kontribusi.md`](./arsip-dan-kontribusi.md) (`MJ-210`) — Arsip dokumen skema final & ringkasan kontribusi DBA.
18. [`verifikasi-data-production.md`](./verifikasi-data-production.md) (`MJ-192`) — Laporan verifikasi konsistensi, constraint, & pembersihan data uji Production.

---

## 4. Ringkasan Kontribusi Role DBA (`Ryan`)

| Fase | Tiket Terkait | Ringkasan Kontribusi Utama |
| :--- | :--- | :--- |
| **Minggu 3–5 (Setup & Fondasi)** | `MJ-010`, `MJ-011`, `MJ-012`, `MJ-027`, `MJ-028`, `MJ-029`, `MJ-046`, `MJ-047` | Penyusunan kamus data awal, aturan migrasi & pemisahan schema, migrasi `001` (`user_service`) & `002` (`tracker_service`), seed development awal, review constraint `users`, dan setup Supabase Staging. |
| **Minggu 6–8 (Stabilisasi MVP & Rilis UTS)** | `MJ-066`, `MJ-067`, `MJ-082`, `MJ-084` *(beserta bootstrap/verifikasi staging & prod `v1.0.0-mvp`)* | Bootstrap migrasi pertama ke Supabase Staging, migrasi `003` constraint & index tracker, analisis performa query dashboard, dan dokumentasi skema MVP. |
| **Minggu 9–11 (Sprint 2)** | `MJ-120`, `MJ-121`, `MJ-122`, `MJ-138`, `MJ-139`, `MJ-140`, `MJ-156`, `MJ-157` *(ditambah migrasi `005` & `006`)* | Perancangan & migrasi `004`–`007` (`interaction_service` & `notification_service`), normalisasi status tracker canonical lowercase (`005`), trigger `updated_at` (`006`), verifikasi index & technical review Sprint 2. |
| **Minggu 12–14 (Finalisasi & Stabilisasi Production)** | `MJ-174`, `MJ-175`, `MJ-176`, `MJ-192`, `MJ-193`, `MJ-210` | Audit transisi `004`–`008` & perbaikan pre-migration `pg_dump` di `production.yml` (`MJ-174`), panduan ekspor/restore & batas free tier (`MJ-175`), seed demo lengkap idempoten + skrip reset (`MJ-176`), verifikasi konsistensi & pembersihan sisa uji Production (`MJ-192`), finalisasi dokumentasi skema & aturan migrasi (`MJ-193`), dan arsip akhir DBA (`MJ-210`). |

*(Catatan status akhir: Pemeriksaan akhir pasca-rilis final `MJ-209` dijalankan sesuai otorisasi rilis final `MJ-214`.)*

---

## 5. Pencatatan Salinan Backup di Luar Repositori

Sesuai kebijakan keamanan repositori (`CONTRIBUTING.md`), **berkas dump `.sql` hasil `pg_dump` tidak pernah di-commit ke Git**. Pengamanan cadangan dilakukan melalui dua jalur resmi:

1. **Backup Otomatis Pra-Migrasi VPS:** Setiap workflow `production.yml` mengeksekusi `pg_dump` ke direktori `/home/aji/mojiji-production/backups/` sebelum migrasi berjalan (bukti terverifikasi pada rilis `v1.1.0`: `backups/mojiji_prod_backup_20261219_184407.sql` berukuran `599.314` bytes).
2. **Salinan Backup Offline / Pasca-Rilis Final (`MJ-209`):** Salinan cadangan akhir pasca-rilis final `MJ-214` disimpan terenkripsi/terpisah di penyimpanan aman lokal di luar repositori mengacu prosedur pada [`ekspor-data.md`](./ekspor-data.md) dan [`runbook.md`](../deployment/runbook.md).
