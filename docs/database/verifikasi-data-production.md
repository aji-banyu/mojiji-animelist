---
title: "Laporan Verifikasi Konsistensi & Pembersihan Data Production (MJ-192)"
sidebar_position: 18
tags: [database, production, verification, cleanup, constraint, mj-192, docusaurus]
---

# Laporan Verifikasi Konsistensi & Pembersihan Data Production (`MJ-192`)

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Tiket** | `MJ-192` — Cek data production (Minggu 13) |
| **Pemilik** | Ryan (DBA) |
| **Prasyarat** | `MJ-174` (Review migrasi Sprint 2 dan verifikasi otomatis di production — Done) |
| **Lingkungan Target** | Supabase Production (`mojiji-production`, PostgreSQL) |
| **Tanggal Pemeriksaan** | 23 Desember 2026 |
| **Status Akhir** | **LULUS / BERSIH (0 anomali data, 30 constraint aktif, 8/8 migrasi terpasang)** |

---

## 2. Status Migrasi & Kapasitas Storage Production

Pemeriksaan langsung melalui Supabase Production SQL Editor terhadap `public.schema_migrations` dan `pg_database_size(current_database())`:

| Parameter Pemeriksaan | Hasil Terukur | Batas / Target | Status |
| :--- | :--- | :--- | :---: |
| **Versi Migrasi (`public.schema_migrations`)** | `001`, `002`, `003`, `004`, `005`, `006`, `007`, `008` (**8/8 `applied`**) | Lengkap `001`–`008` | **LULUS** |
| **Ukuran Database Aktual** | **`11.36 MB`** (`postgres`) | `500 MB` (Supabase Free Tier — terpakai **2.27%**) | **AMAN** |

---

## 3. Verifikasi Constraint Aktif (`pg_constraint`)

Seluruh **30 constraint** lintas 4 schema (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) terkonfirmasi aktif pada database Production:

| Schema | Tabel | Ringkasan Constraint Aktif | Total |
| :--- | :--- | :--- | :---: |
| `user_service` | `users` | `users_pkey` (PK), `users_username_key` (UNIQUE), `users_email_key` (UNIQUE) | 3 |
| `user_service` | `user_media` | `user_media_pkey` (PK), `user_media_user_id_fkey` (FK `ON DELETE CASCADE`), `user_media_kind_check`, `user_media_mime_type_check` | 4 |
| `tracker_service` | `trackers` | `trackers_pkey` (PK), `unique_user_media_mal` (UNIQUE), `chk_trackers_progress_non_negative`, `chk_trackers_status_valid` (canonical lowercase) | 4 |
| `tracker_service` | `tracker_activities` | `tracker_activities_pkey` (PK), `tracker_activities_media_type_check`, `tracker_activities_action_type_check` | 3 |
| `interaction_service` | `comments` | `comments_pkey` (PK), `comments_parent_id_fkey` (FK self `ON DELETE CASCADE`), `comments_username_check`, `comments_media_type_check`, `comments_mal_id_check`, `comments_content_check` | 6 |
| `notification_service` | `reminders` | `reminders_pkey` (PK), `reminders_media_type_check`, `reminders_mal_id_check`, `reminders_title_check`, `reminders_status_check` | 5 |
| `notification_service` | `push_subscriptions` | `push_subscriptions_pkey` (PK), `push_subscriptions_endpoint_key` (UNIQUE), `push_subscriptions_endpoint_check`, `push_subscriptions_p256dh_check`, `push_subscriptions_auth_check` | 5 |

---

## 4. Audit Konsistensi Data & Pembersihan Sisa Akun Uji

### A. Hasil Audit Konsistensi Awal
* **Anomali `tracker_service.trackers` (`progress < 0` atau `mal_id <= 0`):** **`0`** baris.
* **Distribusi Status `tracker_service.trackers` (18 baris, 100% canonical lowercase):**
  * Anime: `completed` (`6`), `watching` (`4`), `on_hold` (`1`).
  * Manga: `reading` (`3`), `plan` (`2`), `completed` (`1`), `on_hold` (`1`).
* **Anomali `interaction_service.comments` (kosong, > 500 karakter, `mal_id <= 0`, atau `parent_id` yatim):** **`0`** baris (`1` komentar aktif valid).

### B. Temuan & Pembersihan Sisa Data Uji
Ditemukan **5 akun uji otomatis/manual terdahulu** beserta **8 baris log `tracker_activities`** terkait (`0` baris anak di `trackers`, `comments`, `reminders`, maupun `push_subscriptions`):
* `test_user` (sisa uji awal MVP, 12 Nov 2026) — `0` anak baris
* `u169847291` (sisa uji `MJ-169`, 19 Des 2026) — `4` baris `tracker_activities`
* `mj172_prod_31290` (sisa uji `MJ-172`, 20 Des 2026) — `0` anak baris
* `qa_prod_879969` (sisa uji `MJ-178`, 20 Des 2026) — `4` baris `tracker_activities`
* `qa_m179_719266` (sisa uji `MJ-179`, 20 Des 2026) — `0` anak baris

Pembersihan dijalankan secara transaksional (`BEGIN; ... COMMIT;`) hanya menyasar ke-5 akun uji tersebut dan log `tracker_activities`-nya.

### C. Perbandingan Jumlah Baris Sebelum vs Sesudah Pembersihan

| Tabel | Sebelum Pembersihan | Sesudah Pembersihan | Perubahan | Status |
| :--- | :---: | :---: | :---: | :---: |
| `user_service.users` | `18` | **`13`** | `-5` akun uji | **Bersih** |
| `user_service.user_media` | `2` | **`2`** | `0` | **Konsisten** |
| `tracker_service.trackers` | `18` | **`18`** | `0` | **Konsisten** |
| `tracker_service.tracker_activities` | `9` | **`1`** | `-8` log uji | **Bersih** |
| `interaction_service.comments` | `1` | **`1`** | `0` | **Konsisten** |
| `notification_service.reminders` | `0` | **`0`** | `0` | **Konsisten** |
| `notification_service.push_subscriptions` | `2` | **`2`** | `0` | **Konsisten** |

---

## 5. Status Cadangan (*Backup*) Production

* Cadangan otomatis pra-migrasi terbaru pada Production tercatat di VPS melalui workflow `.github/workflows/production.yml` (`MJ-180` / rilis `v1.1.0`): **`backups/mojiji_prod_backup_20261219_184407.sql`** berukuran **`599.314` bytes** (`docs/deployment/release-notes.md`).
* Prosedur ekspor manual lanjutan serta pemulihan lokal terdokumentasi pada [`ekspor-data.md`](./ekspor-data.md), dan snapshot akhir pasca-rilis final `MJ-214` akan diverifikasi ulang pada tiket penutup **`MJ-209`**.
