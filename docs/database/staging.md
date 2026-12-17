---
title: "Laporan Bootstrap & Migrasi Pertama ke Supabase Staging (MJ-066)"
sidebar_position: 7
tags: [database, staging, migration, bootstrap, docusaurus]
---

# Laporan Bootstrap & Migrasi Pertama ke Supabase Staging (MJ-066)

Dokumentasi ini mencatat hasil bootstrap dan eksekusi migrasi awal ke lingkungan Supabase *staging* (`mojiji-staging`).

## 1. Ringkasan Eksekusi Migrasi
- **Target Lingkungan:** Supabase Staging (`mojiji-staging`)
- **Metode Koneksi:** Session Pooler (Aman, via variabel environment lokal di sesi terminal, tidak disimpan dalam repo).
- **File Migrasi yang Dijalankan:**
  - `001_user_schema.sql` (Skema `user_svc` & tabel `users`)
  - `002_tracker_schema.sql` (Skema `tracker_svc` & tabel `trackers`)

## 2. Hasil Verifikasi Schema & Tabel
- Skema `user_svc` dan `tracker_svc` berhasil terpasang di Supabase Staging.
- Tabel `users` dan `trackers` beserta seluruh *constraint*, *index*, dan tipe data `TIMESTAMPTZ` telah diverifikasi melalui Table Editor dan terkonfirmasi valid.
- Backup awal (*pg_dump*) telah diamankan di penyimpanan lokal luar repositori sebagai *restore point*.

## 3. Status Handoff
- Bootstrap staging manual sekali via Session Pooler selesai. 
- Selanjutnya, migrasi otomatis akan ditangani oleh sistem *deploy/pipeline* saat *merge* ke branch `develop`.
- Notifikasi HANDOFF telah diteruskan kepada tim Backend dan DevOps.

---

## 4. Verifikasi Migrasi Otomatis Schema Interaction & Tabel Comment (MJ-121)
- **Status Eksekusi:** Berhasil diterapkan secara otomatis melalui *workflow deploy staging* setelah merge PR MJ-120 ke branch `develop`.
- **File Migrasi yang Dijalankan:** `004_schema_interaction_dan_tabel_komen.sql`
- **Hasil Verifikasi di Supabase Staging (`mojiji-staging`):**
  - Skema `interaction_svc` dan tabel `interaction_svc.comments` telah terpasang dengan lengkap (`id`, `user_id`, `username`, `media_type`, `mal_id`, `content`, `created_at`).
  - Seluruh *check constraint* (validasi `media_type`, panjang `content` 1–500 karakter tidak kosong) serta *composite index* `idx_comments_media_mal_created` pada `(media_type, mal_id, created_at DESC)` terkonfirmasi valid melalui Table Editor.
- **Status Handoff:** Notifikasi HANDOFF telah diteruskan kepada tim Backend bahwa tabel `interaction_svc.comments` di lingkungan staging sudah siap digunakan.

---

## 5. Verifikasi Migrasi Otomatis `005`, `006`, & Schema Notification `007` di Supabase Staging (MJ-139)
- **Tanggal Verifikasi:** 8 Desember 2026
- **Status Eksekusi:** Berhasil diterapkan secara otomatis melalui *workflow deploy staging* (`.github/workflows/staging.yml` $\rightarrow$ `dbmate up`) setelah merge PR `#396` (`005`) dan PR `#398` (`006` & `007`) ke branch `develop`.
- **File Migrasi yang Dijalankan:**
  - `005_update_tracker_status_constraint.sql` (Normalisasi & constraint canonical lowercase `tracker_service.trackers`)
  - `006_update_interaction_schema_and_comments.sql` (Penyeragaman skema `interaction_service.comments`, penambahan `updated_at` + trigger, dan index `idx_comments_user_id`)
  - `007_create_notification_schema.sql` (Pembuatan skema `notification_service` beserta tabel `reminders` dan `push_subscriptions`)
- **Hasil Verifikasi Langsung di Supabase Staging Table Editor (`mojiji-staging`):**
  - **Tracker (`005`):** Kolom `status` pada seluruh baris data eksisting di `tracker_service.trackers` terkonfirmasi sudah ternormalisasi bersih ke format *canonical lowercase* (`completed`, `watching`, `plan`, `on_hold`).
  - **Interaction (`006`):** Skema `interaction_service` dan tabel `interaction_service.comments` terpasang dengan kolom `updated_at` (`timestamptz`) aktif, serta data komentar pengujian regresi QA sebelumnya tetap utuh secara non-destruktif.
  - **Notification (`007`):** Skema `notification_service` telah aktif dan menampilkan kedua tabel resmi (`reminders` dan `push_subscriptions`).
- **Status Handoff:** Notifikasi HANDOFF resmi diteruskan kepada tim Backend bahwa seluruh skema database Sprint 2 (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) di lingkungan Supabase Staging sudah 100% siap digunakan untuk implementasi Notification Service (`MJ-134` s.d. `MJ-137`) dan pengujian integrasi QA.
