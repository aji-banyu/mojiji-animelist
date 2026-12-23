---
title: "Panduan Ekspor Data (pg_dump), Pemulihan Lokal, & Batasan Free Tier Supabase (MJ-175)"
sidebar_position: 16
tags: [database, backup, pg_dump, restore, supabase, free-tier, mj-175, docusaurus]
---

# Panduan Ekspor Data (`pg_dump`), Pemulihan Lokal, & Batasan Free Tier Supabase (`MJ-175`)

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Tiket** | `MJ-175` — Dokumentasi ekspor data dan batasan free tier |
| **Pemilik** | Ryan (DBA) |
| **Prasyarat** | `MJ-174` (Review migration Sprint 2 dan verifikasi otomatis di production — Done) |
| **Lokasi Dokumen** | `docs/database/ekspor-data.md` *(selaras dengan relokasi `database/docs` ke `docs/database/`)* |
| **Tanggal Pembaruan** | 23 Desember 2026 |

---

## 2. Batasan Free Tier Supabase & Strategi Mitigasi

Karena lingkungan Staging dan Production menggunakan **Supabase Free Plan** (region Singapore `ap-southeast-1`), tim menerapkan rancangan defensif berikut:

| Batasan Free Tier Supabase | Nilai / Ketentuan | Kondisi Aktual Proyek | Mitigasi Proyek Mojiji |
| :--- | :--- | :--- | :--- |
| **Jumlah Project** | Maksimal **2 project aktif** per organisasi | 2/2 terpakai (`mojiji-staging` & `mojiji-production`) | Development memakai PostgreSQL lokal via Docker (`docker-compose.dev.yml`), bukan project Supabase ketiga. |
| **Auto-Pause (*Hibernasi*)** | Project di-pause otomatis jika inaktif selama **7 hari (1 minggu)** | Aktif / Healthy | Workflow `.github/workflows/health-monitor.yml` menjalankan *DB read probe* setiap **6 jam** (`0 */6 * * *`), ditambah *warm query* manual H-1 demo (`docs/deployment/batas-hosting.md`). |
| **Backup Otomatis Harian** | **Tidak tersedia** pada Free Plan (hanya tersedia mulai Pro Plan) | Ditangani pipeline VPS | `.github/workflows/production.yml` dan `infra/scripts/deploy.sh` otomatis menjalankan `pg_dump` sebelum `dbmate up`, plus panduan ekspor manual DBA pada dokumen ini. |
| **Kapasitas Storage DB** | Maksimal **500 MB** per project | Staging **11 MB** (2.20%), Production **11 MB** (2.20%) | Unggahan media profil (`user_service.user_media`) dibatasi maks `2 MB` per berkas di API, dan data uji QA dibersihkan setelah regresi. |
| **Batas Koneksi Pooler** | Terbatas per instance gratis (Session Pooler) | Aman (maks 12 koneksi per env) | Keempat microservice ber-DB (`user`, `tracker`, `interaction`, `notification`) mengunci pool `max: 3` koneksi dengan `keepAlive` dan retry transien 1x. |

> [!CAUTION]
> **Aturan Keamanan Kredensial & Lingkungan:**
> * Jangan pernah menyimpan string `DATABASE_URL` Staging maupun Production (termasuk password Supabase) di dalam repositori atau berkas dokumen.
> * Gunakan **Session Pooler** (bukan direct host IPv6-only) dari variabel environment lokal sementara di sesi terminal untuk ekspor Staging, dan **jangan menjalankan migrasi atau restore langsung ke Production dari laptop pribadi**.

---

## 3. Cara Ekspor Data (`pg_dump`)

Gunakan container **`postgres:17-alpine`** agar versi klien `pg_dump` kompatibel dengan PostgreSQL Supabase terbaru (mengacu perbaikan `MJ-174` dan SOP `docs/deployment/runbook.md`).

### A. Ekspor dari Supabase Staging (Uji DBA)

Pastikan variabel `STAGING_DATABASE_URL` disiapkan hanya di terminal sesi (tidak disimpan ke Git):

```bash
# Linux / macOS / Git Bash
mkdir -p ./tmp-backups
docker run --rm postgres:17-alpine \
  pg_dump "$STAGING_DATABASE_URL" \
  --no-owner --no-privileges \
  > "./tmp-backups/mojiji_staging_$(date +%Y%m%d_%H%M%S).sql"
```

```powershell
# Windows PowerShell (menggunakan nilai env sementara pada sesi shell)
New-Item -ItemType Directory -Force -Path ".\tmp-backups" | Out-Null
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
docker run --rm -e PG_SRC="$env:STAGING_DATABASE_URL" postgres:17-alpine `
  sh -c 'pg_dump "$PG_SRC" --no-owner --no-privileges' > ".\tmp-backups\mojiji_staging_$ts.sql"
```

*Verifikasi hasil dump tidak kosong dan berisi definisi schema proyek (`user_service`, `tracker_service`, `interaction_service`, `notification_service`):*

```bash
ls -lh ./tmp-backups/mojiji_staging_*.sql
grep -E "CREATE SCHEMA|COPY " ./tmp-backups/mojiji_staging_*.sql | head -n 20
```

### B. Ekspor Otomatis Sebelum Migrasi Production (Pipeline CI/CD)

Pada Production (`https://mojiji.web.id`), `.github/workflows/production.yml` dan `infra/scripts/deploy.sh` menjalankan `pg_dump` secara otomatis sebelum `dbmate up` dan **membatalkan deployment (*fail-closed*)** jika berkas backup gagal atau berukuran 0 byte:

```bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backups/mojiji_prod_backup_${TIMESTAMP}.sql"
docker run --rm -v "$(pwd)/.env:/tmp/.env:ro" postgres:17-alpine \
  sh -c 'set -a && . /tmp/.env && set +a && pg_dump "$DATABASE_URL"' > "$BACKUP_FILE"
```

* **Bukti Eksekusi Terverifikasi di Production (`MJ-180` — 20 Desember 2026):**
  * Saat rilis penuh **`v1.1.0`** (`5b537d6` / migrasi `004`–`008`), pipeline berhasil menyimpan cadangan pra-migrasi **`backups/mojiji_prod_backup_20261219_184407.sql`** berukuran **`599.314` bytes** di VPS sebelum `dbmate --no-dump-schema up` berjalan (`docs/deployment/release-notes.md`).

---

## 4. Cara Memulihkan (*Restore*) ke PostgreSQL Lokal untuk Verifikasi

Selalu uji pemulihan berkas `.sql` di **PostgreSQL Docker lokal yang dapat dibuang (*disposable*)** sebelum dipakai sebagai cadangan resmi maupun prosedur darurat.

### Langkah 1 — Siapkan Instance PostgreSQL Lokal yang Bersih

Siapkan `.env` lokal dari `.env.example` (menggunakan `DATABASE_URL` lokal menuju container `db:5432`), lalu nyalakan container `db`:

```bash
# Jika ingin reset bersih volume lokal sebelum uji restore:
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down -v
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d db

# Tunggu Postgres siap menerima koneksi
docker exec mojiji_db_dev pg_isready -U postgres -d mojiji
```

### Langkah 2 — Pulihkan Berkas Backup SQL ke PostgreSQL Lokal

Karena berkas dump dari Supabase / `production.yml` berupa *plain SQL* (`.sql`), pulihkan menggunakan `psql` dengan `-v ON_ERROR_STOP=1`:

```bash
# Melalui container PostgreSQL lokal mojiji_db_dev (lintas OS: Windows/Linux/macOS):
docker exec -i mojiji_db_dev psql -U postgres -d mojiji \
  -v ON_ERROR_STOP=1 < ./tmp-backups/mojiji_staging_<TIMESTAMP>.sql
```

*(Catatan: Jika dump berasal dari Supabase penuh tanpa `--no-owner --no-privileges`, Supabase menyertakan role internal seperti `postgres`, `anon`, `authenticated`, `service_role`. Untuk uji pemulihan skema aplikasi ke Docker lokal tanpa error role Supabase, ekspor dengan `--schema=user_service --schema=tracker_service --schema=interaction_service --schema=notification_service --schema=public --no-owner --no-privileges` atau hilangkan pernyataan `OWNER TO`/`GRANT` spesifik Supabase sebelum diimpor ke Postgres vanilla.)*

```bash
# Ekspor terfokus khusus schema aplikasi + riwayat Dbmate agar 100% portabel ke Postgres lokal:
docker run --rm -e PG_SRC="$STAGING_DATABASE_URL" postgres:17-alpine \
  sh -c 'pg_dump "$PG_SRC" \
    --schema=user_service \
    --schema=tracker_service \
    --schema=interaction_service \
    --schema=notification_service \
    --schema=public \
    --no-owner --no-privileges' > "./tmp-backups/mojiji_app_portable.sql"
```

### Langkah 3 — Verifikasi Hasil Pemulihan di Lokal

Periksa apakah seluruh migrasi (`001`–`008`), constraint, dan jumlah baris data berhasil dipulihkan:

```bash
docker exec -i mojiji_db_dev psql -U postgres -d mojiji -c "
SELECT version FROM public.schema_migrations ORDER BY version;
SELECT 'users' AS tabel, COUNT(*) FROM user_service.users
UNION ALL SELECT 'user_media', COUNT(*) FROM user_service.user_media
UNION ALL SELECT 'trackers', COUNT(*) FROM tracker_service.trackers
UNION ALL SELECT 'tracker_activities', COUNT(*) FROM tracker_service.tracker_activities
UNION ALL SELECT 'comments', COUNT(*) FROM interaction_service.comments
UNION ALL SELECT 'reminders', COUNT(*) FROM notification_service.reminders
UNION ALL SELECT 'push_subscriptions', COUNT(*) FROM notification_service.push_subscriptions;
"
```

### Langkah 4 — Pembersihan File Sementara

Setelah uji restore selesai, hapus seluruh file dump dari folder kerja agar berkas `.sql` berisi data lingkungan Staging tidak pernah ikut ter-commit ke repositori:

```bash
rm -rf ./tmp-backups
```

---

## 5. Rujukan Prosedur Terkait

* Audit Batas Free Hosting & Kuota Aktual: [`docs/deployment/batas-hosting.md`](../deployment/batas-hosting.md)
* Runbook Restore Darurat Production di VPS: [`docs/deployment/runbook.md`](../deployment/runbook.md)
* Review Migrasi Production (`004`–`008`) & Perbaikan `pg_dump`: [`docs/database/review-migrasi-production.md`](./review-migrasi-production.md)
* Catatan Rilis `v1.1.0` & Bukti Backup Production: [`docs/deployment/release-notes.md`](../deployment/release-notes.md)
