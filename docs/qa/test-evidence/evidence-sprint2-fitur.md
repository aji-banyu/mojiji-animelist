---
title: "Bukti Uji Sprint 2 (Komentar, Profil, Tema & Reminder)"
sidebar_position: 5
tags: [qa, test-evidence, sprint-2, komentar, profil, dark-mode, reminder]
---

# Bukti Uji Sprint 2 (US-005, US-010, US-011 & US-006)

> **Tiket:** `MJ-196` — Lengkapi Test Evidence akhir  
> **Environment Bukti API Terbaru:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tanggal Eksekusi Bukti Akhir:** 20 Desember 2026  
> **Penguji:** Nadia (QA)  
> **Akun Uji:** Akun dummy sementara (`qa_f_a_660392` & `qa_f_b_660392`, tanpa data pribadi)  

---

## 1. US-010 — Halaman Profil Pengguna

### `GET /api/users/me` (`200 OK`, `67.6 ms`)
- **Bukti Respons Aktual (Tersensor):**
```json
{
  "success": true,
  "data": {
    "id": "33213fb3-c98b-47c0-8b73-c103bb49c9a7",
    "username": "qa_f_a_660392",
    "email": "qa.fa.1797764660392@example.com",
    "displayName": null,
    "bio": null,
    "avatarUrl": null,
    "bannerUrl": null,
    "createdAt": "2026-12-20T11:04:21.913Z"
  }
}
```
- **Rute Halaman Statis:** `GET /profile/` $\rightarrow$ **`200 OK`** (`76.1 ms`, `24.242 byte`).
- **Audit Keamanan:** Field `password_hash` tidak terekspos. Akses UI tamu dialihkan ke `/login/` (tercatat pada [`hasil-sprint2.md`](../hasil-sprint2.md)).

---

## 2. US-011 — Mode Tema Terang dan Gelap (Dark/Light Mode)

- **Rute Halaman & Konfigurasi Tema:** `GET /home/` $\rightarrow$ **`200 OK`** (`23.6 ms`, `29.232 byte`).
- **Verifikasi Implementasi & Uji UI (`hasil-sprint2.md`):**
  - Tombol toggle di Navbar mengubah class `.dark`/`.light` seketika pada seluruh halaman Desktop & Mobile tanpa reload.
  - Preferensi tema disimpan di `localStorage` (`mojiji_theme`) dan bertahan setelah halaman di-refresh (`TC-S2-11` PASS).
  - Saat `localStorage` kosong/dibatasi, fallback default ke `"dark"` tanpa crash (`TC-S2-12`).

---

## 3. US-005 — Fitur Komentar pada Halaman Detail

| Skenario (`TC-S2-*`) | Request Staging (`20 Des 2026`) | HTTP Status | Waktu | Hasil Verifikasi |
|---|---|---:|---:|---|
| `TC-S2-04` (Anonim) | `POST /api/comments/anime/20` (tanpa cookie) | **401** | `25.8 ms` | `code: "UNAUTHORIZED"` |
| `TC-S2-02` (Tulis Valid) | `POST /api/comments/anime/20` | **201** | `322.1 ms` | Tersimpan (`id: "2e374012-..."`, `username: "qa_f_a_660392"`) |
| `TC-S2-02` (Baca Daftar) | `GET /api/comments/anime/20` | **200** | `388.5 ms` | Komentar baru tampil + paginasi (`total: 2`) |
| `TC-S2-05` (Spasi Kosong) | `POST /api/comments/anime/20` (`"   "`) | **400** | `36.5 ms` | `code: "VALIDATION_ERROR"` |
| `TC-S2-06` (501 Karakter) | `POST /api/comments/anime/20` (`"A" x 501`) | **400** | `340.9 ms` | `code: "VALIDATION_ERROR"` |
| Isolasi Hapus (User B) | `DELETE /api/comments/:id` oleh `qa_f_b_660392` | **404** | `213.3 ms` | `code: "NOT_FOUND"` (*"Komentar tidak ditemukan"*) |
| Cleanup (Pemilik) | `DELETE /api/comments/:id` oleh `qa_f_a_660392` | **204** | `104.9 ms` | Komentar uji terhapus bersih |

---

## 4. US-006 — Manual Reminder & Web Push Notification

| Skenario (`AC-006-*`) | Request Staging (`20 Des 2026`) | HTTP Status | Waktu | Hasil Verifikasi |
|---|---|---:|---:|---|
| `AC-006-01` (Service Worker) | `GET /sw.js` | **200** | `26.5 ms` | Skrip SW siap via HTTPS (`4.219 byte`) |
| `AC-006-01` (VAPID Key) | `GET /api/notifications/public-key` | **200** | `32.1 ms` | Mengembalikan kunci publik VAPID valid |
| `AC-006-06` (Anonim) | `GET /api/notifications/reminders` (tanpa cookie) | **401** | `76.8 ms` | `code: "UNAUTHORIZED"` |
| `AC-006-05` (`< +1` Menit) | `POST /api/notifications/reminders` (`T+30s`) | **400** | `56.7 ms` | `code: "VALIDATION_ERROR"` |
| `AC-006-02` (Buat Valid) | `POST /api/notifications/reminders` (`T+10m`) | **201** | `246.4 ms` | `status: "pending"`, `sentAt: null` |
| `AC-006-07` (Isolasi User B) | `DELETE /api/notifications/reminders/:id` (User B) | **404** | `54.0 ms` | `code: "NOT_FOUND"` |
| `AC-006-07` (Hapus Pemilik) | `DELETE /api/notifications/reminders/:id` (User A) | **204** | `106.1 ms` | Pengingat uji terhapus bersih |

- **Bukti Tambahan Worker 60 Detik & Izin Browser:** Tercatat lengkap pada [`hasil-reminder.md`](../hasil-reminder.md) dan [`laporan-sprint2.md`](../laporan-sprint2.md).
