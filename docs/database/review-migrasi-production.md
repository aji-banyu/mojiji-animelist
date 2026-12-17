---
title: "Review Migrasi Sprint 2 & Kesiapan Eksekusi Otomatis Production (MJ-174)"
sidebar_position: 15
tags: [database, production, migration, dbmate, pg_dump, mj-174, docusaurus]
---

# Review Migrasi Sprint 2 & Kesiapan Eksekusi Otomatis Production (`MJ-174`)

* **Tiket:** `MJ-174` — Review migrasi Sprint 2 & verifikasi kesiapan eksekusi otomatis di Production (Minggu 12)
* **Tanggal Review:** 17 Desember 2026
* **Lingkup:** Verifikasi transisi skema Production dari baseline MVP (`001`–`003`) menuju versi lengkap Sprint 2 (`004`–`008`), keamanan data eksisting, kesiapan rollback (`-- migrate:down`), serta audit pipeline `.github/workflows/production.yml`.

---

## 1. Status Baseline Production vs Perubahan Masuk (`004`–`008`)

Saat rilis MVP (`v1.0.0-mvp`), database Supabase Production baru menerima migrasi `001` hingga `003`. Saat `develop` dipromosikan ke `main` (`MJ-180`), container `migrate` (`amacneil/dbmate`) akan mengeksekusi lima file migrasi berikutnya secara berurutan:

| Urutan | Berkas Migrasi | Dampak ke Data Eksisting Production | Keamanan & Idempotensi | Status Review |
| :---: | :--- | :--- | :--- | :---: |
| `004` | `004_schema_interaction_dan_tabel_komen.sql` | Membuat skema baru `interaction_svc` & tabel `comments` (tidak menyentuh tabel MVP) | `CREATE SCHEMA/TABLE/INDEX IF NOT EXISTS` + `-- migrate:down` | **AMAN** |
| `005` | `005_update_tracker_status_constraint.sql` | Menormalisasi kolom `status` pada `tracker_service.trackers` dari format uppercase MVP (`PLAN_TO_WATCH`, `WATCHING`, `PAUSED`, `COMPLETED`, `DROPPED`) ke canonical lowercase (`plan`, `watching`/`reading`, `on_hold`, `completed`, `dropped`) | Constraint lama dilepas dulu (`DROP CONSTRAINT IF EXISTS`), seluruh baris `003` dipetakan deterministik ke nilai yang diterima `chk_trackers_status_valid`, disertai toleransi `'plan_to_watch'` + `-- migrate:down` | **AMAN** |
| `006` | `006_update_interaction_schema_and_comments.sql` | Memindahkan `interaction_svc.comments` ke `interaction_service.comments`, menambah `updated_at`, `idx_comments_user_id`, dan trigger `trg_comments_set_updated_at` | Guard `DO $$ ... IF/ELSIF` non-destruktif, `ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS` + `-- migrate:down` | **AMAN** |
| `007` | `007_create_notification_schema.sql` | Membuat skema baru `notification_service`, tabel `reminders`, `push_subscriptions`, trigger, dan 3 index | `CREATE SCHEMA/TABLE/INDEX IF NOT EXISTS` + `-- migrate:down` | **AMAN** |
| `008` | `008_add_user_profile_and_tracker_activities.sql` | Menambah 4 kolom nullable pada `user_service.users` (`display_name`, `bio`, `avatar_url`, `banner_url`), tabel `user_service.user_media`, tabel `tracker_service.tracker_activities`, dan kolom `parent_id` pada `interaction_service.comments` | Semua kolom tambahan pada tabel eksisting nullable (`IF NOT EXISTS`), FK hanya internal per skema (nol cross-schema FK), tersedia `-- migrate:down` lengkap | **AMAN** |

---

## 2. Temuan & Perbaikan Pipeline Otomatis (`.github/workflows/production.yml`)

Pada audit skrip eksekusi otomatis di [`.github/workflows/production.yml`](../deployment/deployment.md), ditemukan satu celah pada langkah pre-migration backup:

1. **Bug Ekspansi `$DATABASE_URL` pada `pg_dump`:**
   * **Temuan:** Perintah sebelumnya menjalankan `docker run --rm -e DATABASE_URL="..." postgres:17-alpine pg_dump "$DATABASE_URL" > "backups/..." 2>/dev/null || true`. Karena tanda kutip ganda dievaluasi oleh shell VPS sebelum container berjalan (sementara `DATABASE_URL` tidak di-export di shell VPS, hanya ditulis ke `.env`), variabel `$DATABASE_URL` terkirim kosong dan error-nya tertutup oleh `2>/dev/null || true`.
   * **Perbaikan Diterapkan:** Perintah diperbarui dengan me-mount `.env` (`-v "$(pwd)/.env:/tmp/.env:ro"`) dan memuatnya di dalam subshell container (`set -a && . /tmp/.env && set +a && pg_dump "$DATABASE_URL"`) agar tanda kutip ganda pada `.env` terurai bersih (tidak seperti `--env-file` pada `docker run` yang mempertahankan tanda kutip literal), disertai validasi `[ -s "$BACKUP_FILE" ]` agar deploy berhenti aman (*fail-closed*) jika backup gagal.
2. **Flags `dbmate up`:**
   * Menambahkan `--no-dump-schema` pada perintah `migrate` di `production.yml` agar selaras dengan `.github/workflows/ci.yml` dan tidak mencoba menulis `schema.sql` ke volume container.

---

## 3. Verifikasi Kepatuhan Arsitektur & Batas Resource

* **Isolasi Lintas Skema:** Tidak ada Foreign Key lintas skema pada migrasi `001`–`008`. FK hanya digunakan di dalam skema yang sama (`user_media.user_id -> users.id` di `user_service` dan `comments.parent_id -> comments.id` di `interaction_service`).
* **Larangan Runtime DDL:** Pemindaian `services/*/src/**/*.js` mengonfirmasi `0` perintah DDL di runtime aplikasi.
* **Batas Connection Pool (`max: 3`):** Keempat service pengguna database (`user-service`, `tracker-service`, `interaction-service`, `notification-service`) konsisten membatasi `max: 3` koneksi per container (maksimal 12 koneksi aktif Production pada Supabase Session Pooler).
* **Kapasitas Media Profil (`user_media`):** Unggahan avatar dan banner dibatasi maksimal `2 MB` per berkas di API (`userRoutes.js` dan `mediaController.js`) dengan validasi *magic bytes* JPEG/PNG/WebP.

---

## 4. Checklist Kesiapan & Handoff ke DevOps (`MJ-180`)

* [x] Seluruh migrasi `001`–`008` memiliki blok `-- migrate:up` dan `-- migrate:down` yang lengkap serta idempoten.
* [x] Transisi data MVP `003` -> `005` terverifikasi memetakan semua status eksisting tanpa melanggar constraint baru.
* [x] Pipeline pre-migration `pg_dump` dan `dbmate up` pada `.github/workflows/production.yml` diperbaiki agar memverifikasi berkas backup tidak kosong sebelum migrasi berjalan.
* [x] Dokumentasi skema (`skema-sprint2.md`, `kamus-data.md`) selaras hingga migrasi `008`.
* **Status:** **APPROVED (SIAP EKSEKUSI OTOMATIS PRODUCTION)** — Tiket `MJ-180` (DevOps: PR `develop` -> `main`, verifikasi secrets `PROD_*`, dan rollout Production `v1.1.0`) tidak lagi terblokir oleh database.
