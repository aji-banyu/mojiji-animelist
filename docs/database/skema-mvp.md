---
title: "Dokumentasi Skema MVP Database (MJ-084)"
sidebar_position: 10
tags: [database, mvp, schema, erd, docusaurus]
---

# Dokumentasi Skema MVP Database

Dokumentasi kamus data, diagram ERD sederhana, dan riwayat migrasi untuk tabel `users` dan `trackers` (MVP Sprint 1).

## 1. Kamus Data (Data Dictionary)

### A. Tabel `user_service.users`
| Nama Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | ID unik untuk setiap pengguna |
| `username` | `VARCHAR(50)` | `UNIQUE, NOT NULL` | Nama pengguna unik |
| `email` | `VARCHAR(255)` | `UNIQUE, NOT NULL` | Alamat email pengguna |
| `password_hash` | `TEXT` | `NOT NULL` | Hash kata sandi (`bcryptjs`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Waktu pembuatan akun |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Waktu pembaruan akun terakhir |

### B. Tabel `tracker_service.trackers`
| Nama Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | ID unik untuk setiap item tracker |
| `user_id` | `UUID` | `NOT NULL` | Referensi logis ke `user_service.users(id)` (tanpa hard FK lintas service) |
| `media_type` | `VARCHAR(20)` | `NOT NULL` | Jenis media (`'anime'` atau `'manga'`) |
| `mal_id` | `INT` | `NOT NULL` | ID judul MyAnimeList |
| `title` | `VARCHAR(255)` | `NOT NULL` | Judul anime/manga |
| `image_url` | `TEXT` | Nullable | Tautan gambar poster/cover |
| `total` | `INT` | `DEFAULT 0` | Total episode/chapter |
| `status` | `VARCHAR(50)` | `NOT NULL`, `CHECK` | Status awal (`003`): `'PLAN_TO_WATCH'`, `'WATCHING'`, `'COMPLETED'`, `'DROPPED'`, `'PAUSED'`; diperbarui di `005` ke canonical lowercase |
| `progress` | `INT` | `DEFAULT 0`, `CHECK (progress >= 0)` | Progres saat ini |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Waktu entri ditambahkan |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Waktu entri diperbarui |

### Constraint & Index pada Tabel `trackers`
- `unique_user_media_mal` (`UNIQUE (user_id, media_type, mal_id)`): Mencegah duplikasi judul per pengguna.
- `chk_trackers_progress_non_negative` (`CHECK (progress >= 0)`): Mencegah nilai progres negatif.
- `chk_trackers_status_valid`: Membatasi nilai status valid.
- `idx_trackers_user_status` ON `tracker_service.trackers(user_id, status)`: Mempercepat query filter dashboard berdasarkan user dan status.

---

## 2. Diagram Relasi Logis Sederhana (ERD)

```mermaid
erDiagram
    USERS ||--o{ TRACKERS : "logical_ref (no cross-service FK)"

    USERS {
        uuid id PK
        string username
        string email
        string password_hash
        timestamptz created_at
        timestamptz updated_at
    }

    TRACKERS {
        uuid id PK
        uuid user_id
        string media_type
        int mal_id
        string title
        string status
        int progress
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 3. Daftar Migrasi Bernomor (MVP)

| No. Migrasi | Nama File Migrasi | Deskripsi Perubahan |
| :--- | :--- | :--- |
| `001` | `001_create_user_schema.sql` | Inisialisasi schema `user_service` dan tabel `users` (`MJ-012`) |
| `002` | `002_create_tracker_schema.sql` | Inisialisasi schema `tracker_service`, tabel `trackers`, dan constraint `unique_user_media_mal` (`MJ-028`) |
| `003` | `003_add_tracker_constraints.sql` | Penambahan check constraint `progress >= 0`, `status`, dan composite index `idx_trackers_user_status` (`MJ-067`) |
