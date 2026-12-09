---
title: "Dokumentasi Skema Database Lengkap Sprint 2 (MJ-157)"
sidebar_position: 14
tags: [database, sprint-2, schema, erd, migration, docusaurus]
---

# Dokumentasi Skema Database Lengkap Sprint 2 (MJ-157)

* **Tiket:** `MJ-157` — Update Dokumentasi Skema Sprint 2 (Minggu 11)
* **Prasyarat:** `MJ-139` (Verifikasi migrasi `005`–`007` di Supabase Staging)
* **Lingkup:** Seluruh 4 skema microservices (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) yang mencakup 5 tabel utama beserta diagram ERD logis dan riwayat lengkap migrasi `001` s.d. `007`.

---

## 1. Diagram Relasi Logis Lengkap (ERD Sprint 2)

Seluruh skema menerapkan **logical schema separation** tanpa *hard foreign key* lintas skema (`user_id` bersifat referensi logis ke `user_service.users(id)`):

```mermaid
erDiagram
    USERS ||--o{ TRACKERS : "logical_ref (user_id)"
    USERS ||--o{ COMMENTS : "logical_ref (user_id)"
    USERS ||--o{ REMINDERS : "logical_ref (user_id)"
    USERS ||--o{ PUSH_SUBSCRIPTIONS : "logical_ref (user_id)"

    USERS {
        uuid id PK
        varchar username UK
        varchar email UK
        text password_hash
        timestamptz created_at
        timestamptz updated_at
    }

    TRACKERS {
        uuid id PK
        uuid user_id
        varchar media_type
        int mal_id
        varchar title
        text image_url
        int total
        varchar status
        int progress
        timestamptz created_at
        timestamptz updated_at
    }

    COMMENTS {
        uuid id PK
        uuid user_id
        text username
        text media_type
        int mal_id
        text content
        timestamptz created_at
        timestamptz updated_at
    }

    REMINDERS {
        uuid id PK
        uuid user_id
        text media_type
        int mal_id
        text title
        text message
        timestamptz remind_at
        text status
        timestamptz sent_at
        timestamptz created_at
        timestamptz updated_at
    }

    PUSH_SUBSCRIPTIONS {
        uuid id PK
        uuid user_id
        text endpoint UK
        text p256dh
        text auth
        timestamptz created_at
    }
```

---

## 2. Ringkasan Skema, Tabel, Constraint, & Index (Sprint 1 + Sprint 2)

### A. `user_service.users`
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Unique Constraints:** `username` (`VARCHAR(50)`), `email` (`VARCHAR(255)`)
* **Kolom Lain:** `password_hash TEXT NOT NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`

### B. `tracker_service.trackers`
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Unique Constraint:** `unique_user_media_mal` pada `(user_id, media_type, mal_id)`
* **Check Constraints:**
  * `chk_trackers_progress_non_negative`: `progress >= 0`
  * `chk_trackers_status_valid` (`005`): `status IN ('plan', 'watching', 'reading', 'completed', 'on_hold', 'dropped', 'plan_to_watch')`
* **Index:** `idx_trackers_user_status (user_id, status)`

### C. `interaction_service.comments` *(Baru di Sprint 2 — `004` & `006`)*
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Check Constraints:**
  * `char_length(btrim(username)) > 0`
  * `media_type IN ('anime', 'manga')`
  * `mal_id > 0`
  * `char_length(btrim(content)) >= 1 AND char_length(content) <= 500`
* **Kolom Waktu & Trigger:** `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` dengan trigger `trg_comments_set_updated_at` (`BEFORE UPDATE`).
* **Index:**
  * `idx_comments_media_mal_created (media_type, mal_id, created_at DESC)`
  * `idx_comments_user_id (user_id)`

### D. `notification_service.reminders` *(Baru di Sprint 2 — `007`)*
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Kolom Utama:** `user_id`, `media_type`, `mal_id`, `title`, `message` *(opsional/nullable)*, `remind_at TIMESTAMPTZ NOT NULL`, `status` *(default `'pending'`)*, `sent_at` *(nullable)*, `created_at`, `updated_at`.
* **Check Constraints:**
  * `media_type IN ('anime', 'manga')`
  * `mal_id > 0`
  * `char_length(btrim(title)) > 0`
  * `status IN ('pending', 'sent', 'cancelled', 'failed')`
* **Trigger:** `trg_reminders_set_updated_at` (`BEFORE UPDATE` memperbarui `updated_at`).
* **Index:**
  * `idx_reminders_status_remind_at (status, remind_at)` — untuk polling worker tiap 60 detik
  * `idx_reminders_user_id (user_id)` — untuk daftar pengingat per user

### E. `notification_service.push_subscriptions` *(Baru di Sprint 2 — `007`)*
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Unique Constraint:** `endpoint TEXT NOT NULL UNIQUE` (`char_length(btrim(endpoint)) > 0`)
* **Check Constraints:** `char_length(btrim(p256dh)) > 0`, `char_length(btrim(auth)) > 0`
* **Index:** `idx_push_subscriptions_user_id (user_id)`

---

## 3. Daftar Lengkap Migrasi Bernomor (`001` s.d. `007`)

| No | Nama File Migrasi | Fase | Tiket | Ringkasan Perubahan |
| :---: | :--- | :---: | :---: | :--- |
| `001` | `001_create_user_schema.sql` | Sprint 1 (MVP) | `MJ-012` | Inisialisasi skema `user_service` dan tabel `users` |
| `002` | `002_create_tracker_schema.sql` | Sprint 1 (MVP) | `MJ-028` | Inisialisasi skema `tracker_service`, tabel `trackers`, & `unique_user_media_mal` |
| `003` | `003_add_tracker_constraints.sql` | Sprint 1 (MVP) | `MJ-067` | Check constraint `progress >= 0`, status awal, & index `idx_trackers_user_status` |
| `004` | `004_schema_interaction_dan_tabel_komen.sql` | Sprint 2 | `MJ-120` | Inisialisasi skema awal `interaction_svc` dan tabel `comments` |
| `005` | `005_update_tracker_status_constraint.sql` | Sprint 2 | `MJ-067` / Audit | Normalisasi data & check constraint status tracker ke canonical lowercase |
| `006` | `006_update_interaction_schema_and_comments.sql` | Sprint 2 | `MJ-120` / `MJ-138` | Seragamkan `interaction_svc` $\rightarrow$ `interaction_service`, tambah `updated_at` + trigger + `idx_comments_user_id` |
| `007` | `007_create_notification_schema.sql` | Sprint 2 | `MJ-138` | Inisialisasi skema `notification_service`, tabel `reminders` (+ trigger), `push_subscriptions`, & 3 index |

---

## 4. Handoff ke Tim Backend & QA
* Dokumen ini bersama [kamus-data.md](./kamus-data.md) dan [staging.md](./staging.md) menjadi rujukan resmi skema basis data Sprint 2 (`001`–`007`).
* Seluruh perubahan telah terverifikasi aktif di lingkungan **Supabase Staging** dan siap menuju tahap verifikasi migrasi produksi pada Minggu 12 (`MJ-174`).
