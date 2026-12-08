---
title: "Laporan Cek Index & Constraint Comment dan Reminder (MJ-140)"
sidebar_position: 12
tags: [database, index, review, comments, reminders, notification, docusaurus]
---

# Laporan Cek Index & Constraint Comment dan Reminder (MJ-140)

Dokumentasi ini mencatat hasil peninjauan struktur *index*, *constraint*, dan keselarasan pola kueri aplikasi pada tabel komentar (`interaction_service.comments`) serta modul notifikasi (`notification_service.reminders` & `notification_service.push_subscriptions`) untuk Sprint 2.

---

## 1. Inventaris Index & Constraint Aktual (Migrasi `004`, `006`, & `007`)

### A. Tabel `interaction_service.comments`
| Nama Index / Constraint | Tipe | Kolom Target | Fungsi & Pola Kueri yang Dilayani |
| :--- | :--- | :--- | :--- |
| `comments_pkey` | Primary Key (B-Tree) | `(id)` | Lookup & hapus komentar milik sendiri (`DELETE /api/comments/:id WHERE id = $1 AND user_id = $2`). |
| `idx_comments_media_mal_created` | Composite B-Tree | `(media_type, mal_id, created_at DESC)` | Mempercepat kueri baca komentar publik berpaginasi (`GET /api/comments/:mediaType/:malId`) dan `COUNT(*)` per judul dengan pengurutan terbaru tanpa *external sort*. |
| `idx_comments_user_id` | B-Tree | `(user_id)` | Mempercepat pengambilan riwayat komentar per pengguna dan validasi kepemilikan data. |
| `trg_comments_set_updated_at` | Trigger (`BEFORE UPDATE`) | `updated_at` | Memperbarui kolom `updated_at` otomatis ke `now()` setiap kali komentar disunting. |

### B. Tabel `notification_service.reminders`
| Nama Index / Constraint | Tipe | Kolom Target | Fungsi & Pola Kueri yang Dilayani |
| :--- | :--- | :--- | :--- |
| `reminders_pkey` | Primary Key (B-Tree) | `(id)` | Penghapusan/pembatalan reminder (`DELETE /api/notifications/reminders/:id`) dan pembaruan status oleh worker (`UPDATE ... WHERE id = $1`). |
| `idx_reminders_status_remind_at` | Composite B-Tree | `(status, remind_at)` | Melayani kueri *polling* cron worker setiap 60 detik (`WHERE status = 'pending' AND remind_at <= now() ORDER BY remind_at ASC LIMIT 50`) secara efisien karena *equality predicate* di kolom pertama dan *range + sort* di kolom kedua. |
| `idx_reminders_user_id` | B-Tree | `(user_id)` | Melayani kueri daftar pengingat milik pengguna (`GET /api/notifications/reminders`). |
| `trg_reminders_set_updated_at` | Trigger (`BEFORE UPDATE`) | `updated_at` | Memperbarui `updated_at` otomatis saat status berubah (`pending` $\rightarrow$ `sent` / `cancelled` / `failed`). |

### C. Tabel `notification_service.push_subscriptions`
| Nama Index / Constraint | Tipe | Kolom Target | Fungsi & Pola Kueri yang Dilayani |
| :--- | :--- | :--- | :--- |
| `push_subscriptions_pkey` | Primary Key (B-Tree) | `(id)` | Identitas unik baris langganan perangkat. |
| `UNIQUE (endpoint)` | Unique Index (B-Tree) | `(endpoint)` | Mencegah duplikasi endpoint perangkat yang sama sekaligus mendukung operasi `INSERT ... ON CONFLICT (endpoint) DO UPDATE` pada `POST /api/notifications/subscriptions`. |
| `idx_push_subscriptions_user_id` | B-Tree | `(user_id)` | Mempercepat pengambilan seluruh perangkat aktif milik pengguna saat worker mengirim Web Push Notification. |

---

## 2. Evaluasi Pola Kueri Kritis & Overhead Free Tier

1. **Kueri Baca Komentar Publik (`GET /api/comments/:mediaType/:malId`):**
   ```sql
   SELECT id, user_id, username, media_type, mal_id, content, created_at, updated_at
   FROM interaction_service.comments
   WHERE media_type = $1 AND mal_id = $2
   ORDER BY created_at DESC
   LIMIT $3 OFFSET $4;
   ```
   * **Penilaian:** Sudah tercover penuh oleh `idx_comments_media_mal_created (media_type, mal_id, created_at DESC)`. Tidak memerlukan `Sort` tambahan di memori.

2. **Kueri Cron Worker Pengingat (`notification-service` tiap 60 detik):**
   ```sql
   SELECT id, user_id, media_type, mal_id, title, message, remind_at
   FROM notification_service.reminders
   WHERE status = 'pending' AND remind_at <= now()
   ORDER BY remind_at ASC
   LIMIT 50;
   ```
   * **Penilaian:** Sudah tercover penuh oleh `idx_reminders_status_remind_at (status, remind_at)`. Batasan `LIMIT 50` menjaga pemakaian memori container dan beban Supabase free tier tetap rendah.

3. **Evaluasi Penambahan Index Baru:**
   * Untuk kueri `GET /api/notifications/reminders?status=pending` milik satu pengguna, `idx_reminders_user_id (user_id)` sudah sangat memadai karena jumlah pengingat aktif per akun relatif kecil.
   * **Keputusan:** **Tidak perlu menambah migrasi index baru** pada Sprint 2 agar *write overhead* (`INSERT`/`UPDATE`) dan ukuran disk Supabase free tier tetap minimal.

---

## 3. Skrip Verifikasi `EXPLAIN ANALYZE` (Referensi Uji Beban `MJ-156`)

Untuk pengujian performa lanjutan saat Technical Review Minggu 11 (`MJ-156`), jalankan kueri berikut pada database uji:

```sql
EXPLAIN ANALYZE
SELECT id, user_id, username, media_type, mal_id, content, created_at, updated_at
FROM interaction_service.comments
WHERE media_type = 'anime' AND mal_id = 20
ORDER BY created_at DESC
LIMIT 20 OFFSET 0;

EXPLAIN ANALYZE
SELECT id, user_id, media_type, mal_id, title, message, remind_at
FROM notification_service.reminders
WHERE status = 'pending' AND remind_at <= now()
ORDER BY remind_at ASC
LIMIT 50;
```

---

## 4. Kesimpulan & Status Handoff
- Seluruh index utama pada tabel `interaction_service.comments`, `notification_service.reminders`, dan `notification_service.push_subscriptions` sudah lengkap, selaras dengan pola kueri Backend Sprint 2, dan telah terpasang di Supabase Staging melalui migrasi `006` & `007`.
- Tiket **MJ-140** dinyatakan selesai dan siap mendukung implementasi Notification Service (`MJ-134`–`MJ-137`).
