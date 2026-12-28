---
title: "Uji Alur Lengkap di Production (MJ-178)"
sidebar_position: 16
tags: [qa, production, e2e, testing, mvp, sprint-2]
---

# Laporan Pengujian Alur Lengkap di Production (MJ-178)

> **Tiket:** `MJ-178` — Uji alur lengkap di production  
> **Minggu:** 12 (Verifikasi Live Production) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-177` (Smoke test di URL publik)  
> **URL Target:** `https://mojiji.web.id` (HTTPS)  
> **Alur Uji:** `Register` $\rightarrow$ `Login` $\rightarrow$ `Cari` $\rightarrow$ `Detail` $\rightarrow$ `Tracker` $\rightarrow$ `Komentar` $\rightarrow$ `Profil` $\rightarrow$ `Tema` $\rightarrow$ `Reminder` $\rightarrow$ `Logout`  
> **Aturan Keamanan:** Pengujian Production menggunakan akun uji demo sementara non-pribadi (`qa_prod_*`) dan seluruh data uji (`tracker`, `comment`, `reminder`) langsung dihapus kembali di akhir sesi.  
> **Status:** **PASS (24/25 Skenario API & Aset Production PASS; 1 Observasi Keamanan Stateless JWT `OBS-PROD-01` untuk `MJ-179`)**  
> **Tanggal Eksekusi:** 20 Desember 2026  

---

## 1. Ringkasan Eksekutif

Pengujian ujung ke ujung (*end-to-end*) terhadap tumpukan **Production** (`https://mojiji.web.id`) memverifikasi seluruh fitur inti **MVP** maupun **Sprint 2** berjalan lancar:
- **24 dari 25 skenario uji API & rute halaman PASS** tanpa error `500` maupun `502`.
- **Performa Redis Cache Production:** Pencarian `"Naruto"` (`125.9 ms`) dan Detail Anime ID `20` (`68.7 ms`) mencatat **`X-Cache: HIT` jauh di bawah target NFR 300 ms**.
- **Kebersihan Data Production:** Seluruh item tracker, komentar, dan pengingat uji dibersihkan kembali (`204 No Content`).
- **Temuan Observasi (`OBS-PROD-01`):** Ditemukan perilaku *stateless JWT* setelah `/api/auth/logout` (dibawa ke pemantauan `MJ-179`).

---

## 2. Matriks Hasil Alur Lengkap di Production (`25 Langkah`)

| No | Modul / Tahap | Aksi & Endpoint Production | Status HTTP | Latensi | Hasil Verifikasi | Status |
|:--:|---|---|---:|---:|---|:---:|
| 1 | **Register** (`US-007`) | `POST /api/auth/register` (akun dummy demo) | **201** | `654.4 ms` | Akun dibuat, tanpa `password_hash` | **PASS** |
| 2 | **Login** (`US-002`) | `POST /api/auth/login` | **200** | `223.0 ms` | Cookie sesi berflag `HttpOnly` & `Secure` | **PASS** |
| 3 | **Cari** (`US-001`) | `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `125.9 ms` | Data anime relevan tampil (`X-Cache: HIT`) | **PASS** |
| 4 | **Cari Kosong** (`US-001`) | `GET /api/catalog/search?type=anime&q=zzzxxyyqq123456` | **200** | `932.7 ms` | Mengembalikan array kosong `[]` tanpa crash | **PASS** |
| 5 | **Detail Req 1** (`US-008`) | `GET /api/catalog/anime/20` | **200** | `231.6 ms` | Metadata detail lengkap (`X-Cache: HIT`) | **PASS** |
| 6 | **Detail Cache HIT** (`NFR`) | `GET /api/catalog/anime/20` (ulang) | **200** | **`68.7 ms`** | **`X-Cache: HIT` &lt; 300 ms** | **PASS** |
| 7 | **Detail 404** (`US-008`) | `GET /api/catalog/anime/999999999` | **404** | `1391.4 ms` | Kode error `NOT_FOUND` sesuai kontrak | **PASS** |
| 8 | **Tracker Create** (`US-003`) | `POST /api/tracker` (Naruto ID 20, `watching`, `4`) | **201** | `487.8 ms` | Item tersimpan di PostgreSQL Production | **PASS** |
| 9 | **Tracker +1** (`US-004`) | `POST /api/tracker/:id/increment` | **200** | `335.5 ms` | Progres naik `4` $\rightarrow$ `5` | **PASS** |
| 10 | **Dashboard Filter** (`US-009`) | `GET /api/tracker?status=watching` | **200** | `59.5 ms` | Item yang dibuat muncul di filter `watching` | **PASS** |
| 11 | **Ubah Status** (`US-003`) | `PATCH /api/tracker/:id/status` (`completed`) | **200** | `107.3 ms` | Status berubah ke `completed` | **PASS** |
| 12 | **Isolasi Data** (`US-009`) | `GET /api/tracker/00000000-0000-0000-0000-000000000000` | **404** | `38.1 ms` | Akses UUID asing ditolak `NOT_FOUND` | **PASS** |
| 13 | **Komentar Tulis** (`US-005`) | `POST /api/comments/anime/20` | **201** | `5529.6 ms` | Komentar tersimpan di Interaction Service | **PASS** |
| 14 | **Komentar Baca** (`US-005`) | `GET /api/comments/anime/20` | **200** | `211.7 ms` | Komentar baru tampil di daftar | **PASS** |
| 15 | **Komentar &gt; 500** (`US-005`) | `POST /api/comments/anime/20` (501 karakter) | **400** | `45.7 ms` | Ditolak `VALIDATION_ERROR` | **PASS** |
| 16 | **Komentar Hapus** (`US-005`) | `DELETE /api/comments/:id` (cleanup) | **204** | `70.2 ms` | Komentar uji dibersihkan | **PASS** |
| 17 | **Profil API** (`US-010`) | `GET /api/users/me` | **200** | `60.0 ms` | Username & email akurat, bebas `password_hash` | **PASS** |
| 18 | **Halaman Profil** (`US-010`) | `GET /profile/` | **200** | `27.6 ms` | Rute statis HTTPS tersedia | **PASS** |
| 19 | **Halaman & Tema** (`US-011`) | `GET /home/` (verifikasi skrip/token tema `mojiji_theme`) | **200** | `35.7 ms` | Konfigurasi tema Dark/Light tersedia pada build | **PASS** |
| 20 | **VAPID Key** (`US-006`) | `GET /api/notifications/public-key` | **200** | `37.9 ms` | Kunci publik VAPID Production aktif | **PASS** |
| 21 | **Reminder Create** (`US-006`) | `POST /api/notifications/reminders` (`T+10m`) | **201** | `164.3 ms` | Jadwal tersimpan (`status: "pending"`) | **PASS** |
| 22 | **Reminder Hapus** (`US-006`) | `DELETE /api/notifications/reminders/:id` (cleanup) | **204** | `58.9 ms` | Jadwal uji dibersihkan | **PASS** |
| 23 | **Tracker Hapus** (Cleanup) | `DELETE /api/tracker/:id` (cleanup) | **204** | `79.8 ms` | Item tracker uji dibersihkan | **PASS** |
| 24 | **Logout** (`US-002`) | `POST /api/auth/logout` | **200** | `44.4 ms` | Mengirim `Set-Cookie` kedaluwarsa (`Expires=1970`) | **PASS** |
| 25 | **Replay Token Pasca-Logout** | `GET /api/tracker` dengan string cookie JWT lama secara manual | **200** | `66.3 ms` | Token JWT lama masih valid bila di-replay manual | **Observasi (`OBS-PROD-01`)** |

---

## 3. Catatan Bug & Observasi Production (Untuk `MJ-179`)

| ID | Tingkat | Ringkasan | Langkah Mengulang | Hasil Aktual | Hasil Diharapkan / Tindak Lanjut | Pemilik |
|---|:---:|---|---|---|---|---|
| **OBS-PROD-01** | **Rendah** (Security Hardening) | Token JWT sesi masih diterima gateway jika cookie lama di-replay manual setelah `/api/auth/logout` | 1. Login $\rightarrow$ simpan string cookie JWT.<br/>2. Panggil `POST /api/auth/logout`.<br/>3. Kirim `GET /api/tracker` dengan cookie JWT lama tersebut. | Server mengembalikan `200 OK` selama masa berlaku JWT 7 hari belum habis (meski browser normal sudah menghapus cookie dari `Set-Cookie`). | Dicatat sebagai saran hardening *token blacklist* di Redis pada `MJ-179`. Tidak memblokir pengguna browser normal. | Backend (Syafii) / Pemantauan QA (`MJ-179`) |

> [!NOTE]
> **Verifikasi Visual UI Browser:** Pengujian interaktif klik toggle tema Dark/Light dan tampilan browser langsung pada Production disarankan tetap dicek 1x secara visual oleh QA di Chrome saat pemantauan `MJ-179` / menjelang RC final (`MJ-194`), karena Chrome DevTools MCP lokal belum terhubung pada sesi ini.
