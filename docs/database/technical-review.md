---
title: "Technical Review Database Sprint 2 (MJ-156)"
sidebar_position: 13
tags: [database, technical-review, migration, constraint, index, sprint-2, docusaurus]
---

# Technical Review Database Sprint 2 (MJ-156)

* **Tiket:** `MJ-156` — Technical Review Database (Minggu 11)
* **Tanggal Review:** 9 Desember 2026
* **Cakupan Audit:** Seluruh berkas migrasi `001` s.d. `007`, `database/seeds/001_development_seeds.sql`, konfigurasi koneksi pool seluruh service di `services/*/src/config/db.js`, serta keselarasan dengan aturan `docs/database/aturan-migration.md` dan `docs/database/database-guidelines.md`.

---

## 1. Ringkasan Hasil Audit

| Aspek Pemeriksaan | Status | Hasil Verifikasi Aktual |
| :--- | :---: | :--- |
| **Urutan & Immutability Migrasi (`001`–`007`)** | **LULUS** | 7 berkas migrasi berurutan tanpa celah nomor (`001` s.d. `007`). Tidak ada edit pada file migrasi lama yang sudah berjalan. |
| **Kelengkapan `-- migrate:up` & `-- migrate:down`** | **LULUS** | 7/7 berkas memiliki blok `-- migrate:up` dan `-- migrate:down` lengkap untuk rollback darurat. |
| **Konsistensi Penamaan Schema (`*_service`)** | **LULUS** | Seluruh 4 layanan basis data kini seragam: `user_service`, `tracker_service`, `interaction_service` (diseragamkan via `006`), dan `notification_service`. |
| **No Cross-Service Foreign Key** | **LULUS** | Tidak ada hard FK lintas skema; seluruh kolom `user_id` di luar `user_service` merupakan referensi logis. |
| **Larangan Runtime DDL di Kode Aplikasi** | **LULUS** | Pemindaian `services/*/src/**/*.js` mengonfirmasi **0** pernyataan `CREATE SCHEMA`, `CREATE TABLE`, `ALTER TABLE`, atau `DROP TABLE`. |
| **Batas Connection Pool VPS (`max: 3`)** | **LULUS** | 4/4 service DB (`user`, `tracker`, `interaction`, `notification`) mengunci `max: 3` koneksi (total maksimal 12 koneksi aktif pada Session Pooler Supabase). |
| **Standar Waktu (`TIMESTAMPTZ`)** | **LULUS** | 100% kolom waktu (`created_at`, `updated_at`, `remind_at`, `sent_at`) menggunakan `TIMESTAMPTZ`. |
| **Kesesuaian Seed Data Lokal** | **LULUS** | `001_development_seeds.sql` sudah menggunakan status tracker canonical lowercase dan skema `interaction_service.comments`, seluruhnya idempoten (`ON CONFLICT DO NOTHING`). |

---

## 2. Audit Rinci per Berkas Migrasi

| No | Nama Berkas | Target Schema & Tabel | `-- migrate:up` | `-- migrate:down` | Catatan Review |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `001` | `001_create_user_schema.sql` | `user_service.users` | Ada | Ada | Primary key UUID, unik `username` & `email`, `TIMESTAMPTZ`. |
| `002` | `002_create_tracker_schema.sql` | `tracker_service.trackers` | Ada | Ada | Unique `(user_id, media_type, mal_id)` terpasang. |
| `003` | `003_add_tracker_constraints.sql` | `tracker_service.trackers` | Ada | Ada | Check `progress >= 0`, check status awal, index `(user_id, status)`. |
| `004` | `004_schema_interaction_dan_tabel_komen.sql` | `interaction_svc.comments` | Ada | Ada | Check `media_type`, `mal_id > 0`, panjang `content` 1–500, index `(media_type, mal_id, created_at DESC)`. |
| `005` | `005_update_tracker_status_constraint.sql` | `tracker_service.trackers` | Ada | Ada | Normalisasi data lama (termasuk manga `WATCHING` $\rightarrow$ `reading`) + constraint canonical lowercase (Opsi 1). Terverifikasi di Staging. |
| `006` | `006_update_interaction_schema_and_comments.sql` | `interaction_service.comments` | Ada | Ada | Migrasi non-destruktif `interaction_svc` $\rightarrow$ `interaction_service`, tambah `updated_at` + trigger + `idx_comments_user_id` + guard `idx_comments_media_mal_created`. Terverifikasi di Staging. |
| `007` | `007_create_notification_schema.sql` | `notification_service.reminders`, `push_subscriptions` | Ada | Ada | `message` nullable, `sent_at`, `updated_at` + trigger, 3 index performa polling & lookup user. Terverifikasi di Staging. |

---

## 3. Catatan Temuan Minor (Non-Blocker)

1. **Case-Insensitive Uniqueness pada `user_service.users.email` (Prioritas Rendah):**
   * Constraint `UNIQUE` pada `email` di `001` bersifat *case-sensitive* di level PostgreSQL. Saat ini validasi duplikasi dan normalisasi ditangani di layer aplikasi `user-service`. Tidak memerlukan migrasi mendesak di Sprint 2.
2. **Check Constraint `media_type` pada `tracker_service.trackers` (Prioritas Rendah):**
   * Berbeda dengan `comments` (`004`) dan `reminders` (`007`), tabel `trackers` (`002`) belum memiliki `CHECK (media_type IN ('anime', 'manga'))` di level DB. Validasi saat ini ditegakkan ketat oleh Zod (`trackerValidator.js`) pada `tracker-service`.
3. **Alias Transisi `'plan_to_watch'` pada `005` (Disengaja):**
   * Nilai `'plan_to_watch'` dipertahankan pada `chk_trackers_status_valid` sebagai pengaman *backward-compatibility* dan tidak mengganggu data baru yang selalu ditulis sebagai `'plan'`.
4. **Seed Data Demo Notification (Dijadwalkan Minggu 12 — `MJ-176`):**
   * `001_development_seeds.sql` saat ini mencakup `users`, `trackers`, dan `comments`. Penambahan data demo lengkap untuk `notification_service` dijadwalkan pada tiket `MJ-176` (*Seed data demo versi lengkap*).

---

## 4. Keputusan Technical Review
* **Status:** **APPROVED — TIDAK ADA BLOCKER MIGRASI BARU.**
* Seluruh struktur basis data (`001` s.d. `007`), constraint, trigger, index, dan kepatuhan *pool limit* siap menuju fase Release Candidate dan produksi Sprint 2 (`MJ-174`).
