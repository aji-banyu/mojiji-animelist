---
title: "Laporan Verifikasi Fitur di URL Publik Production (MJ-169)"
sidebar_position: 15
tags: [qa, frontend, production, verification, service-worker, release]
---

# Laporan Verifikasi MJ-169 — Semua Fitur di URL Publik Production

> **Tiket:** `MJ-169` — Verifikasi semua fitur di URL publik  
> **Minggu:** 12 (Final Sprint — Release) | **Role:** Frontend (Dika)  
> **Prasyarat:** `MJ-180` (Merge `develop` ke `main` — `d93be2b`, PR `#456`)  
> **Environment:** MOJIJI Production (`https://mojiji.web.id`)  
> **Alat Uji:** Google Chrome (`chrome_devtools` konteks terisolasi `mj169-verify`, viewport Desktop & Mobile `390x844`)  
> **Tanggal Eksekusi:** 19 Desember 2026  
> **Status:** **PASS (Mayoritas Fitur Inti & Sprint 2) / PARTIAL pada Pembuatan Jadwal Reminder di Konteks Otomasi + Temuan Backend 500 Intermiten**

---

## 1. Ringkasan Eksekutif

Pengujian langsung dilakukan terhadap seluruh alur pengguna pada URL publik Production `https://mojiji.web.id` menggunakan akun uji baru sementara `u169847291` (`u169_847291@example.com`, ID `fdd0199e-2950-4363-9998-978c04c2bab5`). Seluruh data uji (komentar dan item tracker) telah dihapus kembali dan sesi ditutup lewat Logout setelah pengujian.

> [!NOTE]
> **Batasan Lingkungan Pengujian Otomasi:**
> Eksekusi `evaluate_script` ditolak oleh aturan izin MCP pada sesi ini, sehingga verifikasi tema pasca-reload, tata letak mobile, dan status halaman diperiksa langsung melalui UI, screenshot, snapshot aksesibilitas, serta inspector Network dan Console. Selain itu, dialog izin notifikasi browser native tidak dapat diklik dari konteks terisolasi (*isolated browser context*), sehingga alur interaktif izin *Allow* Web Push masih memerlukan 1x uji manual pada Chrome reguler.

---

## 2. Matriks Hasil Verifikasi Fitur (`MJ-169`)

| No | Area / Fitur | Rute / Endpoint Diuji | Hasil Observasi Aktual di `https://mojiji.web.id` | Status |
|:--:|---|---|---|:---:|
| 1 | **Landing, Footer Kredit & Toggle Tema** | `GET /` | Halaman tampil normal (`200 OK`). Footer kredit tampil lengkap: *"© 2026 Mojiji. Tracker & Katalog Anime & Manga. Sumber data katalog: Tenrai API & MyAnimeList."* Toggle tema Dark $\rightarrow$ Light mengubah tampilan seketika dan tetap bertahan setelah full reload. | **PASS** |
| 2 | **Katalog / Jelajah & Detail Publik** | `/explore/`, `/detail/?type=anime&id=20`, `/detail/?type=anime&id=5114`, `/detail/?type=manga&id=11` | Pencarian `"Naruto"` menampilkan 30 judul (3 halaman); filter `Manga` menampilkan 25 judul manga. Detail anime termuat normal pada percobaan pertama beserta bagian komentar publik (*"Masuk untuk berkomentar"*). Detail manga `/detail/?type=manga&id=11` sempat gagal HTTP `500` pada percobaan ke-1 sebelum berhasil termuat lengkap setelah klik **"Muat Ulang"**. | **PASS** *(dengan catatan `500` awal)* |
| 3 | **Register & Login (Cookie HTTPS)** | `/register/`, `/login/`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me` | Registrasi (`u169847291`) dan Login sempat mengembalikan `500` pada percobaan pertama masing-masing, lalu sukses pada percobaan ke-2 (`201 Created` & `200 OK`). Response login memasang cookie `mj_session` dengan atribut `HttpOnly; Secure; SameSite=Lax` (bukan mock), dan `GET /api/users/me` mengembalikan `200 OK`. | **PASS** *(dengan catatan `500` awal)* |
| 4 | **Tracker Watchlist** | `/tracker/`, `POST /api/tracker`, `POST /api/tracker/:id/increment`, `PATCH /api/tracker/:id`, `DELETE /api/tracker/:id` | Menambah *Fullmetal Alchemist: Brotherhood* (`id=5114`) sempat `500` pada percobaan ke-1 lalu sukses `201` pada percobaan ke-2. Tombol `+1` menaikkan progres `Ep 0 / 64` $\rightarrow$ `Ep 1 / 64` (`2%`), ubah status ke `On-Hold` tersimpan sukses, dan hapus item mengembalikan `204`. | **PASS** *(dengan catatan `500` awal)* |
| 5 | **Komentar (Login)** | `/detail/?type=anime&id=5114`, `POST /api/comments/...`, `DELETE /api/comments/...` | Komentar `"Test verifikasi MJ-169"` berhasil dikirim, tampil di bawah nama `u169847291`, tetap persisten setelah full reload, dan berhasil dihapus bersih (`204`). | **PASS** |
| 6 | **Halaman Profil** | `/profile/` | Memuat username `u169847291` (*"Bergabung sejak Desember 2026"*), ringkasan statistik (`TOTAL ANIME & MANGA: 1`, `Total Episode: 1`, `On Hold: 1`), serta tab `Statistik`, `Aktivitas 3`, dan `Komentar` tanpa error. Email tampil di dropdown profil Navbar. | **PASS** |
| 7 | **Reminder & Service Worker HTTPS** | `/reminder/`, `GET /sw.js` | Halaman `/reminder/` termuat tanpa crash (`Aktifkan Web Push` / `Aktifkan Notifikasi` tampil) dan `GET https://mojiji.web.id/sw.js` merespons **HTTP `200 OK`** berisi skrip Service Worker Web Push MOJIJI. Namun saat klik `Aktifkan Web Push` atau `Simpan Pengingat`, UI tertahan di `"Menyinkronkan..."` / `"Memproses..."` tanpa request `POST /api/notifications/reminders` karena `window.Notification.requestPermission()` menunggu prompt izin native yang tertahan pada konteks terisolasi. | **PARTIAL** *(butuh 1x tes klik Allow di Chrome normal)* |
| 8 | **Responsivitas Mobile (`390x844`)** | `/`, `/reminder/` | Tata letak Desktop & Mobile (`390x844`) menyesuaikan rapi beserta bottom navigation (`Beranda`, `Jelajah`, `Tracker`, `Profil`) tanpa elemen rusak atau terpotong secara visual. | **PASS** |
| 9 | **Cleanup & Proteksi Rute Tamu** | `/tracker/`, `/profile/`, `/reminder/` | Item tracker & komentar uji bersih dihapus, Logout berhasil kembali ke `/`, dan akses langsung ke `/profile/` serta `/reminder/` saat logged out otomatis dialihkan ke `/login/?redirect=...`. *(Akun uji `u169847291` masih berada di database karena tidak tersedia fitur hapus akun di UI).* | **PASS** |

---

## 3. Daftar Temuan & Tindak Lanjut (Bug / Observasi)

1. **[TINGGI — Backend / DevOps / DBA] HTTP `500` Intermiten pada Request Awal di Production**
   - **Gejala:** Beberapa endpoint mengembalikan HTTP `500` pada pemanggilan pertama lalu sukses (`200` / `201`) saat dicoba ulang (*retry*):
     - `GET /api/catalog/manga/11` $\rightarrow$ `500`, lalu berhasil setelah **"Muat Ulang"**.
     - `POST /api/auth/register` $\rightarrow$ `500`, lalu berhasil `201` pada percobaan ke-2.
     - `POST /api/auth/login` $\rightarrow$ `500`, lalu berhasil `200` pada percobaan ke-2.
     - `POST /api/tracker` $\rightarrow$ `500`, lalu berhasil `201` pada percobaan ke-2.
     - `GET /api/users/me` dan `GET /api/tracker` saat navigasi ulang ke `/tracker/` $\rightarrow$ sempat `500` satu kali sebelum sukses `200` saat **"Coba Lagi"**.
   - **Rekomendasi:** Periksa log kontainer `mojiji-prod` dan kestabilan koneksi database/Redis pada server Production (`MJ-181` / investigasi Backend & DBA).

2. **[SEDANG — Frontend / Verifikasi Lanjutan] Alur Izin Notifikasi & Registrasi `/sw.js` di `/reminder/`**
   - **Analisis Kode (`apps/web/components/reminder/ReminderWorkspace.jsx` & `apps/web/lib/pushNotification.js`):**
     - `syncPushSubscription` (yang mendaftarkan `/sw.js`) hanya dijalankan otomatis saat mount apabila `Notification.permission === "granted"`. Saat izin masih `"default"`, tombol **"Aktifkan Web Push"** / **"Simpan Pengingat"** memanggil `await window.Notification.requestPermission()`.
     - Pada konteks browser otomasi terisolasi (*isolated context*) di mana prompt izin browser tidak merespons, tombol tertahan di `"Menyinkronkan..."` / `"Memproses..."`.
   - **Rekomendasi:**
     1. Lakukan **1x pengecekan manual di profil Chrome reguler** pada `https://mojiji.web.id/reminder/`: klik **Allow** pada dialog izin browser, pastikan `/sw.js` terdaftar (`activated and running`) di *DevTools $\rightarrow$ Application $\rightarrow$ Service Workers*, lalu buat & hapus 1 pengingat.
     2. Jika perlu peningkatan ketahanan UI di tiket perbaikan berikutnya (`MJ-170` / `MJ-186`), pertimbangkan penambahan guard timeout/fallback agar state loading tidak menggantung bila browser memblokir/tidak merespons `Notification.requestPermission()`.

3. **[INFO — Eksternal / Pihak Ketiga]**
   - 5 request awal di Beranda ke `https://api.tenrai.org/v1/top/...` menerima HTTP `429` (rate limit Tenrai API eksternal).
   - 1 aset poster eksternal (`https://cdn.myanimelist.net/images/anime/1015/138075.jpg`) gagal dimuat dengan `net::ERR_BLOCKED_BY_ORB`.
