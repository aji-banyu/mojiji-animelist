---
title: "Dokumentasi Skema Database Final (MJ-157, MJ-193)"
sidebar_position: 14
tags: [database, sprint-2, schema, erd, migration, docusaurus, mj-193]
---

# Dokumentasi Skema Database Final (`MJ-157`, `MJ-193`)

* **Tiket:** `MJ-157` (Skema Sprint 2) & `MJ-193` (Finalisasi Dokumentasi Skema & Alur Migrasi — Minggu 13)
* **Prasyarat:** `MJ-139` & `MJ-157` — Done
* **Lingkup:** Seluruh 4 skema microservices (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) yang mencakup 7 tabel resmi beserta diagram ERD logis dan riwayat lengkap migrasi `001` s.d. `008`.

---

## 1. Diagram Relasi Logis Lengkap (ERD Sprint 2)

Seluruh skema menerapkan **logical schema separation** tanpa *hard foreign key* lintas skema (`user_id` bersifat referensi logis ke `user_service.users(id)`):

```mermaid
erDiagram
    USERS ||--o{ USER_MEDIA : "has_media (FK user_id)"
    USERS ||--o{ TRACKERS : "logical_ref (user_id)"
    USERS ||--o{ TRACKER_ACTIVITIES : "logical_ref (user_id)"
    USERS ||--o{ COMMENTS : "logical_ref (user_id)"
    COMMENTS ||--o{ COMMENTS : "replies (FK parent_id)"
    USERS ||--o{ REMINDERS : "logical_ref (user_id)"
    USERS ||--o{ PUSH_SUBSCRIPTIONS : "logical_ref (user_id)"

    USERS {
        uuid id PK
        varchar username UK
        varchar email UK
        text password_hash
        varchar display_name
        varchar bio
        text avatar_url
        text banner_url
        timestamptz created_at
        timestamptz updated_at
    }

    USER_MEDIA {
        uuid id PK
        uuid user_id FK
        varchar kind
        varchar mime_type
        bytea data
        timestamptz created_at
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

    TRACKER_ACTIVITIES {
        uuid id PK
        uuid user_id
        uuid tracker_id
        varchar media_type
        int mal_id
        varchar title
        varchar action_type
        varchar status
        int progress
        timestamptz created_at
    }

    COMMENTS {
        uuid id PK
        uuid user_id
        uuid parent_id FK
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

### A. `user_service.users` & `user_service.user_media`
* **Primary Key (`users`):** `id UUID DEFAULT gen_random_uuid()`
* **Unique Constraints:** `username` (`VARCHAR(50)`), `email` (`VARCHAR(255)`)
* **Kolom Profil (`008`):** `display_name VARCHAR(50)`, `bio VARCHAR(160)`, `avatar_url TEXT`, `banner_url TEXT` (semua nullable)
* **Tabel Media (`user_media` — `008`):** `user_id UUID REFERENCES user_service.users(id) ON DELETE CASCADE`, `kind IN ('avatar', 'banner')`, `mime_type IN ('image/jpeg', 'image/png', 'image/webp')`, `data BYTEA NOT NULL`, index `idx_user_media_user_kind (user_id, kind)`

### B. `tracker_service.trackers` & `tracker_service.tracker_activities`
* **Primary Key (`trackers`):** `id UUID DEFAULT gen_random_uuid()`
* **Unique Constraint:** `unique_user_media_mal` pada `(user_id, media_type, mal_id)`
* **Check Constraints:**
  * `chk_trackers_progress_non_negative`: `progress >= 0`
  * `chk_trackers_status_valid` (`005`): `status IN ('plan', 'watching', 'reading', 'completed', 'on_hold', 'dropped', 'plan_to_watch')`
* **Index (`trackers`):** `idx_trackers_user_status (user_id, status)`
* **Tabel Log (`tracker_activities` — `008`):** `media_type IN ('anime', 'manga')`, `action_type IN ('added', 'progress_incremented', 'progress_updated', 'status_changed', 'completed', 'deleted')`, index `idx_tracker_activities_user_created (user_id, created_at DESC)`

### C. `interaction_service.comments` *(Baru di Sprint 2 — `004`, `006`, & `008`)*
* **Primary Key:** `id UUID DEFAULT gen_random_uuid()`
* **Self-Referencing FK (`008`):** `parent_id UUID REFERENCES interaction_service.comments(id) ON DELETE CASCADE`
* **Check Constraints:**
  * `char_length(btrim(username)) > 0`
  * `media_type IN ('anime', 'manga')`
  * `mal_id > 0`
  * `char_length(btrim(content)) >= 1 AND char_length(content) <= 500`
* **Kolom Waktu & Trigger:** `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()` dengan trigger `trg_comments_set_updated_at` (`BEFORE UPDATE`).
* **Index:**
  * `idx_comments_media_mal_created (media_type, mal_id, created_at DESC)`
  * `idx_comments_user_id (user_id)`
  * `idx_comments_parent_id (parent_id)` (`008`)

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

## 3. Daftar Lengkap Migrasi Bernomor (`001` s.d. `008`)

| No | Nama File Migrasi | Fase | Tiket | Ringkasan Perubahan |
| :---: | :--- | :---: | :---: | :--- |
| `001` | `001_create_user_schema.sql` | Sprint 1 (MVP) | `MJ-012` | Inisialisasi skema `user_service` dan tabel `users` |
| `002` | `002_create_tracker_schema.sql` | Sprint 1 (MVP) | `MJ-028` | Inisialisasi skema `tracker_service`, tabel `trackers`, & `unique_user_media_mal` |
| `003` | `003_add_tracker_constraints.sql` | Sprint 1 (MVP) | `MJ-067` | Check constraint `progress >= 0`, status awal, & index `idx_trackers_user_status` |
| `004` | `004_schema_interaction_dan_tabel_komen.sql` | Sprint 2 | `MJ-120` | Inisialisasi skema awal `interaction_svc` dan tabel `comments` |
| `005` | `005_update_tracker_status_constraint.sql` | Sprint 2 | `MJ-067` / Audit | Normalisasi data & check constraint status tracker ke canonical lowercase |
| `006` | `006_update_interaction_schema_and_comments.sql` | Sprint 2 | `MJ-120` / `MJ-138` | Seragamkan `interaction_svc` -> `interaction_service`, tambah `updated_at` + trigger + `idx_comments_user_id` |
| `007` | `007_create_notification_schema.sql` | Sprint 2 | `MJ-138` | Inisialisasi skema `notification_service`, tabel `reminders` (+ trigger), `push_subscriptions`, & 3 index |
| `008` | `008_add_user_profile_and_tracker_activities.sql` | Sprint 2 / Pra-Prod | `MJ-168` | Tambah kolom profil `users`, tabel `user_media`, tabel `tracker_activities`, & `parent_id` balasan komentar |

---

## 4. Handoff ke Tim Backend, QA, & DevOps
* Dokumen ini bersama [kamus-data.md](./kamus-data.md), [aturan-migration.md](./aturan-migration.md), [ekspor-data.md](./ekspor-data.md), [staging.md](./staging.md), dan [review-migrasi-production.md](./review-migrasi-production.md) menjadi rujukan resmi final skema basis data hingga rilis Production (`001`–`008`).
* Backend (`Syafii`) dipersilakan meninjau kesesuaian dokumentasi skema final & alur migrasi ini bersama DevOps (`Aji`).
