---
title: "Aturan Migration, Pengujian Lokal, & Alur Deployment Database (MJ-027, MJ-193)"
sidebar_position: 4
tags: [database, migration, dbmate, workflow, rollback, docusaurus, mj-193]
---

# Aturan Migration Database, Uji Lokal, & Alur Pipeline Otomatis (`MJ-027`, `MJ-193`)

Dokumen ini menetapkan standar final pengelolaan, pengujian lokal, dan eksekusi otomatis migrasi basis data **Mojiji AnimeList** di seluruh lingkungan (*local development*, *staging*, dan *production*) menggunakan **Dbmate** (`amacneil/dbmate`).

---

## 1. Penamaan & Struktur File Migrasi

* **Lokasi Resmi:** Seluruh skrip DDL migrasi disimpan di `database/migrations/`.
* **Format Penamaan:** Menggunakan angka tiga digit berurutan di awal nama berkas (contoh: `001_create_user_schema.sql` hingga `008_add_user_profile_and_tracker_activities.sql`).
* **Blok Wajib:** Setiap file wajib memiliki dua bagian simetris:
  * `-- migrate:up` — perubahan skema maju yang bersifat idempoten (`IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS`, dsb.).
  * `-- migrate:down` — prosedur pemulihan skema lokal ke kondisi sebelum migrasi tersebut.
* **Pemisahan Schema Layanan:** Setiap microservice ber-database memiliki schema tersendiri (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) tanpa *Foreign Key* fisik lintas schema.

---

## 2. Immutability & Larangan Perubahan Manual

1. **Dilarang Mengubah File Migrasi Lama:** File migrasi yang sudah dijalankan di *Staging* atau *Production* dilarang keras diedit atau dihapus.
2. **Perubahan/Perbaikan Wajib File Baru:** Jika diperlukan perbaikan struktur atau constraint skema setelah deploy, buat file migrasi baru bernomor urut berikutnya (`009_...sql`).
3. **Dilarang Mengubah Skema via Dashboard UI:** Tidak boleh menambah, mengubah, atau menghapus tabel/kolom/constraint langsung melalui Table Editor Supabase di Staging maupun Production agar riwayat `public.schema_migrations` tetap sinkron dengan repositori Git.
4. **Kebijakan Rollback Aplikasi:** Saat pipeline atau DevOps melakukan rollback aplikasi (`PREV_TAG` / `infra/scripts/rollback.sh`), sistem **tidak pernah menjalankan `dbmate down` secara otomatis** di Staging/Production untuk mencegah penghapusan kolom atau kehilangan data produksi. Oleh karena itu, setiap migrasi maju wajib menjaga kompatibilitas mundur (*backward-compatible*).

---

## 3. Cara Menguji Migrasi (`up` & `down`) di PostgreSQL Lokal

Pengujian `down` lalu `up` hanya boleh dilakukan pada **database Docker lokal yang dapat dibuang (*disposable*)**, menggunakan berkas `.env` lokal dari `.env.example`:

```bash
# 1. Nyalakan PostgreSQL lokal dari compose dev
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d db

# 2. Periksa status migrasi saat ini (Applied vs Pending)
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate status

# 3. Jalankan seluruh migrasi pending
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate --no-dump-schema up

# 4. Uji rollback 1 langkah terakhir lalu naikkan kembali (khusus database lokal!)
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate --no-dump-schema down
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate --no-dump-schema up

# 5. (Opsional) Isi data demo lengkap & reset ulang jika diperlukan
docker exec -i mojiji_db_dev psql -U postgres -d mojiji -v ON_ERROR_STOP=1 < database/seeds/001_development_seeds.sql
docker exec -i mojiji_db_dev psql -U postgres -d mojiji -v ON_ERROR_STOP=1 < database/seeds/reset_demo_seeds.sql
```

*(Catatan: Untuk membersihkan volume lokal dan mengulang migrasi dari nol, jalankan `docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down -v` lalu ulangi langkah 1–3.)*

---

## 4. Alur Deployment Otomatis Staging & Production

```mermaid
flowchart LR
    Local["1. Uji Lokal (down/up + seed)\ndi Postgres Docker dev"] --> PR_Dev["2. PR ke branch develop\n(CI api-test jalankan dbmate up)"]
    PR_Dev --> Staging["3. Merge ke develop\nstaging.yml otomatis dbmate up\n(Bootstrap awal: MJ-066)"]
    Staging --> QA["4. Verifikasi QA Final\n(MJ-194 / MJ-195)"]
    QA --> Prod["5. Merge ke main\nproduction.yml otomatis:\npg_dump > dbmate up > deploy"]
```

1. **Bootstrap Awal Staging (`MJ-066`):** Inisialisasi pertama ke Supabase Staging dilakukan satu kali via **Session Pooler** sebelum pipeline otomatis berjalan (`docs/database/staging.md`).
2. **Continuous Integration (`.github/workflows/ci.yml`):** Setiap PR dan push ke `develop` menguji seluruh file migrasi di container `db` bersih lewat `dbmate --no-dump-schema up` sebelum suite regression Postman/Newman dijalankan.
3. **Staging Otomatis (`.github/workflows/staging.yml`):** Saat PR di-merge ke `develop`, step `[4/6] Menjalankan migrasi database staging (dbmate up)` otomatis menerapkan migrasi terbaru ke Supabase Staging sebelum container backend diperbarui.
4. **Production Otomatis (`.github/workflows/production.yml`):** Setelah lolos pengujian QA dan di-merge ke `main`, pipeline Production terlebih dahulu mengeksekusi backup **`pg_dump`** (`postgres:17-alpine`) dan memastikan berkas backup tidak kosong (*fail-closed*), lalu menjalankan `migrate --migrations-dir /db/migrations --no-dump-schema up`.

---

## 5. Cara Meninjau Log Workflow Migrasi di GitHub Actions

Untuk memastikan migrasi Staging/Production berjalan sukses tanpa menjalankan perintah dari laptop pribadi:

1. Buka tab **Actions** pada repositori GitHub `aji-banyu/mojiji-animelist`.
2. Pilih workflow **`Staging Pipeline (Build & Transfer)`** (untuk merge `develop`) atau **`Production Pipeline (Deploy to VPS)`** (untuk merge `main`).
3. Klik run terbaru yang sesuai dengan commit merge target, lalu buka job **`deploy`** -> langkah SSH deploy (`Execute Deployment via SSH` / `Deploy to Production`).
4. Verifikasi baris log berikut:
   * **Staging:** Pastikan muncul `[4/6] Menjalankan migrasi database staging (dbmate up)...` diikuti daftar `Applying: 00x_....sql` (atau tidak ada baris error `Error: pq:`) hingga step `[6/6]` seluruh healthcheck lulus.
   * **Production:** Pastikan muncul `Backup tersimpan: backups/mojiji_prod_backup_<TIMESTAMP>.sql (... bytes)` dan diikuti eksekusi `Menjalankan migrasi database production (dbmate up)...` sebelum layanan Production selesai restart.

---

## 6. Daftar Migrasi Resmi (`001` s.d. `008`)

| Versi | Berkas | Schema / Objek Utama | Tiket |
| :---: | :--- | :--- | :---: |
| `001` | `001_create_user_schema.sql` | Schema `user_service`, tabel `users` | `MJ-012` |
| `002` | `002_create_tracker_schema.sql` | Schema `tracker_service`, tabel `trackers`, `unique_user_media_mal` | `MJ-028` |
| `003` | `003_add_tracker_constraints.sql` | Constraint `progress >= 0`, status awal, index `(user_id, status)` | `MJ-067` |
| `004` | `004_schema_interaction_dan_tabel_komen.sql` | Schema awal komentar & tabel `comments` | `MJ-120` |
| `005` | `005_update_tracker_status_constraint.sql` | Normalisasi status tracker ke canonical lowercase | `MJ-067` |
| `006` | `006_update_interaction_schema_and_comments.sql` | Penyatuan schema `interaction_service`, `updated_at` + trigger, index `user_id` | `MJ-138` |
| `007` | `007_create_notification_schema.sql` | Schema `notification_service`, `reminders` (+ trigger), `push_subscriptions` | `MJ-138` |
| `008` | `008_add_user_profile_and_tracker_activities.sql` | Profil `users`, `user_media`, `tracker_activities`, `comments.parent_id` | `MJ-168` |

---

## 7. Rujukan Dokumentasi Terkait

* Kamus Data Final: [`kamus-data.md`](./kamus-data.md)
* Dokumentasi Skema Lengkap & ERD: [`skema-sprint2.md`](./skema-sprint2.md)
* Panduan Ekspor `pg_dump`, Restore Lokal, & Batas Free Tier: [`ekspor-data.md`](./ekspor-data.md)
* Review Migrasi Production (`004`–`008`): [`review-migrasi-production.md`](./review-migrasi-production.md)
