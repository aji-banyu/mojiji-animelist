---
title: "Laporan Review Constraint & Index Tabel Tracker (MJ-067)"
sidebar_position: 8
tags: [database, tracker, review, constraint, index, docusaurus]
---

# Laporan Review Constraint & Index Tabel Tracker (MJ-067)

Dokumentasi ini mencatat implementasi dan pengujian *constraint* serta *index* pada tabel `trackers` di skema `tracker_service`.

## 1. Implementasi Migrasi (`002`, `003`, & Evaluasi `005`)
- **Constraint Unik (di `002_create_tracker_schema.sql`):** `unique_user_media_mal` pada kombinasi `(user_id, media_type, mal_id)` untuk mencegah data ganda.
- **Check Constraint & Index (di `003_add_tracker_constraints.sql`):**
  - `chk_trackers_progress_non_negative`: Memastikan `progress >= 0`.
  - `chk_trackers_status_valid`: Membatasi nilai `status` (awal `003`: `'PLAN_TO_WATCH'`, `'WATCHING'`, `'COMPLETED'`, `'DROPPED'`, `'PAUSED'`; diselaraskan pada `005_update_tracker_status_constraint.sql` ke canonical lowercase `'plan'`, `'watching'`, `'reading'`, `'completed'`, `'on_hold'`, `'dropped'`, `'plan_to_watch'`).
  - **Index Performa (`idx_trackers_user_status`):** *Composite index* pada kolom `(user_id, status)` untuk optimalisasi kueri *dashboard*.

## 2. Hasil Pengujian (Testing)
- Pengujian `INSERT` data duplikat berhasil ditolak oleh database (*Unique Constraint Violation*).
- Pengujian nilai `progress` negatif atau status di luar ketentuan berhasil dicegah (*Check Constraint Violation*).
- Migrasi awal (`002`, `003`) telah diterapkan pada lingkungan lokal dan Supabase Staging; pembaruan migrasi `005` siap diterapkan ke Supabase Staging melalui pipeline merge bersamaan dengan penyesuaian Backend Tracker Service (`fix/tracker-status-canonical-lowercase`).

## 3. Status Handoff
- Constraint dan index telah disetujui bersama tim Backend.
