---
title: "Kamus Data Final (Data Dictionary) (MJ-011, MJ-193)"
sidebar_position: 2
tags: [database, data-dictionary, schema, docusaurus, mj-193]
---

# Kamus Data (Data Dictionary) — Mojiji AnimeList

Dokumentasi ini mendefinisikan struktur final entitas, kolom, tipe data, serta aturan bisnis untuk seluruh 4 schema (`user_service`, `tracker_service`, `interaction_service`, `notification_service` — Migrasi `001` s.d. `008`) pada **Mojiji AnimeList**.

## 1. Entitas USER (`user_service.users`)
Menyimpan data akun serta profil pengguna aplikasi.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `username` | VARCHAR(50) | Tidak | - | Unik, nama pengguna |
| `email` | VARCHAR(255) | Tidak | - | Unik, surel pengguna |
| `password_hash` | VARCHAR(255) | Tidak | - | Hash kata sandi |
| `display_name` | VARCHAR(50) | Ya | `NULL` | Nama tampilan kustom profil (`008`) |
| `bio` | VARCHAR(160) | Ya | `NULL` | Bio singkat profil pengguna (`008`) |
| `avatar_url` | TEXT | Ya | `NULL` | Tautan avatar server `/api/users/media/:id` atau eksternal (`008`) |
| `banner_url` | TEXT | Ya | `NULL` | Tautan banner server atau preset grafis profil (`008`) |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pembuatan akun |
| `updated_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pembaruan akun terakhir |

---

## 1B. Entitas USER_MEDIA (`user_service.user_media` — Migrasi `008`)
Menyimpan biner gambar avatar dan banner pengguna secara terpusat di database agar tidak bergantung pada disk kontainer sementara atau `localStorage`.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Foreign Key ke `user_service.users(id)` (`ON DELETE CASCADE`) |
| `kind` | VARCHAR(20) | Tidak | - | Jenis media (`'avatar'` atau `'banner'`) |
| `mime_type` | VARCHAR(50) | Tidak | - | Format gambar valid (`'image/jpeg'`, `'image/png'`, `'image/webp'`) |
| `data` | BYTEA | Tidak | - | Data biner gambar (dibatasi maksimal 2 MB di aplikasi) |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu unggah berkas media |

---

## 2. Entitas TRACKER (`tracker_service.trackers`)
Menyimpan daftar pantauan anime/manga pengguna yang bersumber dari MyAnimeList (Tenrai API).

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Referensi logis ke `user_service.users(id)` (tanpa foreign key fisik lintas service) |
| `media_type` | VARCHAR(20) | Tidak | - | Jenis media (`anime` atau `manga`) |
| `mal_id` | INT | Tidak | - | ID judul dari MyAnimeList |
| `title` | VARCHAR(255) | Tidak | - | Judul anime/manga |
| `image_url` | TEXT | Ya | `NULL` | Tautan gambar poster/cover |
| `total` | INT | Ya | `0` | Total episode/chapter |
| `status` | VARCHAR(50) | Tidak | - | Status tonton/baca kanonikal (`'plan'`, `'watching'`, `'reading'`, `'completed'`, `'on_hold'`, `'dropped'`) |
| `progress` | INT | Tidak | `0` | Progress saat ini (`>= 0`) |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu item pertama kali ditambahkan |
| `updated_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pembaruan terakhir |

---

## 2B. Entitas TRACKER_ACTIVITY (`tracker_service.tracker_activities` — Migrasi `008`)
Menyimpan log historis aktivitas perubahan koleksi maupun progres menonton/membaca pengguna.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Referensi logis ke `user_service.users(id)` |
| `tracker_id` | UUID | Ya | `NULL` | ID entri tracker terkait (nullable setelah item dihapus) |
| `media_type` | VARCHAR(20) | Tidak | - | Jenis media (`'anime'` atau `'manga'`) |
| `mal_id` | INT | Tidak | - | ID judul MyAnimeList |
| `title` | VARCHAR(255) | Tidak | - | Judul anime/manga saat aktivitas dicatat |
| `image_url` | TEXT | Ya | `NULL` | URL poster judul |
| `action_type` | VARCHAR(40) | Tidak | - | Jenis aksi (`'added'`, `'progress_incremented'`, `'progress_updated'`, `'status_changed'`, `'completed'`, `'deleted'`) |
| `status` | VARCHAR(50) | Tidak | - | Status tracker setelah aksi |
| `previous_status` | VARCHAR(50) | Ya | `NULL` | Status sebelum aksi (jika ada perubahan) |
| `progress` | INT | Tidak | `0` | Nilai episode/chapter setelah aksi |
| `previous_progress` | INT | Ya | `NULL` | Nilai progres sebelum aksi |
| `total` | INT | Tidak | `0` | Total episode/chapter judul |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pencatatan aktivitas |

---

## 3. Entitas COMMENT
Menyimpan ulasan atau komentar pengguna terhadap suatu judul anime/manga pada skema `interaction_service.comments`.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Referensi logis ke `user_service.users(id)` |
| `username` | TEXT | Tidak | - | Denormalisasi username pengomentar (non-empty) |
| `media_type` | TEXT | Tidak | - | Jenis media (`'anime'` atau `'manga'`) |
| `mal_id` | INT | Tidak | - | ID judul MyAnimeList (`> 0`) |
| `content` | TEXT | Tidak | - | Isi komentar (1–500 karakter setelah trim) |
| `parent_id` | UUID | Ya | `NULL` | Foreign Key ke `interaction_service.comments(id)` (`ON DELETE CASCADE`) untuk balasan komentar (`008`) |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu komentar dibuat |
| `updated_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu komentar terakhir diperbarui |

---

## 4. Entitas REMINDER
Menyimpan pengingat jadwal rilis anime/manga bagi pengguna pada skema `notification_service.reminders`.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Referensi logis ke `user_service.users(id)` |
| `media_type` | TEXT | Tidak | - | Jenis media (`'anime'` atau `'manga'`) |
| `mal_id` | INT | Tidak | - | ID judul MyAnimeList (`> 0`) |
| `title` | TEXT | Tidak | - | Judul media yang diingatkan (non-empty) |
| `message` | TEXT | Ya | `NULL` | Catatan pengingat opsional |
| `remind_at` | TIMESTAMPTZ | Tidak | - | Waktu pemicu pengingat |
| `status` | TEXT | Tidak | `'pending'` | Status pemrosesan (`'pending'`, `'sent'`, `'cancelled'`, `'failed'`) |
| `sent_at` | TIMESTAMPTZ | Ya | `NULL` | Waktu notifikasi berhasil dikirim oleh worker |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pengingat dibuat |
| `updated_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu pembaruan status terakhir |

---

## 5. Entitas PUSH_SUBSCRIPTION
Menyimpan langganan web push notification per pengguna pada skema `notification_service.push_subscriptions`.

| Nama Kolom | Tipe Data | Boleh Kosong? (Nullable) | Nilai Awal (Default) | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | UUID | Tidak | `gen_random_uuid()` | Primary Key |
| `user_id` | UUID | Tidak | - | Referensi logis ke `user_service.users(id)` |
| `endpoint` | TEXT | Tidak | - | URL Endpoint Web Push (unik per perangkat) |
| `p256dh` | TEXT | Tidak | - | Kunci enkripsi P256DH |
| `auth` | TEXT | Tidak | - | Kunci otentikasi |
| `created_at` | TIMESTAMPTZ | Tidak | `NOW()` | Waktu perangkat didaftarkan |

---

## Aturan Bisnis & Arsitektur Database
1. **Unik Tracker:** Satu pengguna hanya boleh memiliki satu data tracker untuk satu judul yang sama (Kombinasi unik: `user_id + media_type + mal_id`).
2. **Kunci Unik Pengguna:** Kolom `email` dan `username` pada entitas `USER` bersifat unik dan tidak boleh kembar.
3. **Pemisahan Layanan (No Cross-Service Foreign Key):** Setiap service memiliki skema database yang terpisah. Oleh karena itu, kolom `user_id` pada tabel lain hanya berfungsi sebagai referensi logis tanpa relasi *Foreign Key* fisik antar service.
4. **Standar Waktu:** Seluruh kolom waktu/tanggal wajib menggunakan tipe data `TIMESTAMPTZ` (Timestamp with Time Zone).
5. **Sumber Data Eksternal:** Data lengkap anime/manga tidak disimpan secara lokal, melainkan diambil secara dinamis melalui Tenrai API berdasarkan `mal_id` dari MyAnimeList.