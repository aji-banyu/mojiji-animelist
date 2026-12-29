---
title: "Materi Presentasi Akhir & Skrip Demo — Mojiji AnimeList"
sidebar_position: 4
tags: [ui-ux, presentation, demo, uas, mojiji]
---

# Materi Presentasi Akhir (UAS) & Skrip Alur Demo — Mojiji AnimeList

* **Tiket yang Ditutup:** `MJ-185` ([#500](https://github.com/aji-banyu/mojiji-animelist/issues/500)), `MJ-201` ([#501](https://github.com/aji-banyu/mojiji-animelist/issues/501))
* **Role / PIC:** UI/UX Designer (`@massan19` / Ichsan) & Seluruh Tim MOJIJI
* **Target Aplikasi:** MOJIJI v1.2.0 ([`https://mojiji.web.id`](https://mojiji.web.id))

---

## 1. Outline Slide-by-Slide Presentasi Akhir (10 Slide)

| Slide | Judul Slide | Poin Utama & Konten | Aset Visual Pendukung (`./assets/`) |
|:---:|---|---|---|
| **1** | **Sampul & Identitas Tim** | Nama proyek **MOJIJI AnimeList**, tagline *"Platform Pencatatan & Pelacakan Anime dan Manga Terpadu"*, URL publik `https://mojiji.web.id`, daftar anggota & peran (DevOps, Backend, Frontend, DBA, UI/UX, QA). | Logo Mojiji + `02-beranda-dark-mode.png` |
| **2** | **Latar Belakang & Masalah Pengguna** | Penggemar anime/manga sering mencatat progres di banyak tempat terpisah; kebutuhan aplikasi ringan, cepat (1–2 klik update episode/chapter), responsif di HP & desktop, tanpa fitur streaming ilegal. | — |
| **3** | **Solusi & Cakupan Produk (MVP + Sprint 2)** | Ringkasan fitur: Autentikasi aman, Katalog & Pencarian Terpadu (Tenrai + Redis), Watchlist Tracker (`+1` Optimistic UI), Halaman Detail lengkap, Profil Pengguna, Mode Terang/Gelap, Komentar Komunitas, dan desain Pengingat (*Reminder*). | `04-jelajah-dan-filter.png` |
| **4** | **Proses Desain UI/UX (Wireframe → Hi-Fi → Design System)** | Alur kerja di Figma (`Wireframe 603:167` → `Alur Utama 592:167` → `Dok UI UX 577:2`): token warna Dark & Light Mode, skala tipografi (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`), grid 12 kolom (`1216 px`) & mobile (`360 px`). | `01-style-guide-dan-tokens.png` |
| **5** | **Dual Theme & Aksesibilitas (Dark vs Light Mode + WCAG)** | Demonstrasi peralihan instan Dark Mode (`#16171B`) ↔ Light Mode (`#F5F6FA`), hasil audit kontras WCAG 2.1 AA (> 7:1 untuk teks sekunder & > 14:1 untuk teks utama), serta standar touch target `44×44 px`. | `02-beranda-dark-mode.png`, `03-beranda-light-mode.png` |
| **6** | **Arsitektur Sistem & Infrastruktur Zero-Cost** | Diagram API Gateway + 5–6 Microservices (`user`, `catalog`, `tracker`, `interaction`, `notification`), Next.js Static Export + Caddy HTTPS otomatis, Supabase PostgreSQL, Upstash Redis, dan CI/CD GitHub Actions di VPS 2 GB RAM. | Diagram arsitektur (dari `README.md`) |
| **7** | **Desain Fitur Sprint 2: Komentar, Profil & Reminder** | Penjelasan rancangan UI halaman Profil (`716:705`), seksi Komentar Detail, dan fitur Pengingat (`MJ-110` / `652:1034`: form tanggal/jam, daftar pengingat, dialog pre-permission, penanganan izin diblokir). | `05-detail-dan-komentar.png`, `07-fitur-reminder-dan-izin.png` |
| **8** | **Responsivitas Multi-Perangkat (Desktop 1280px & Mobile 360px)** | Perbandingan layout desktop dan mobile (bottom navigation bar, kartu 2 kolom, modal slide-up mobile) serta konsistensi empty state ramah berbahasa Indonesia. | `08-tampilan-mobile-360px.png`, `06-tracker-dan-modal-kelola.png` |
| **9** | **Quality Assurance, Usability Testing & Kesiapan Rilis** | Ringkasan hasil uji API/Postman, regresi Staging & Production, audit kontras/aksesibilitas UI/UX, serta perbaikan hasil review RC & URL publik. | Cuplikan ringkasan `audit-dan-usability-report.md` |
| **10** | **Live Demo & Penutup** | Transisi menuju demo langsung aplikasi di `https://mojiji.web.id`, kesimpulan kontribusi tiap anggota, dan sesi tanya jawab. | — |

---

## 2. Skrip Alur Demo Langsung Aplikasi (Durasi ± 5–7 Menit)

> **Persiapan sebelum demo:**
> 1. Buka tab browser ke [`https://mojiji.web.id`](https://mojiji.web.id) (siapkan akun uji yang sudah terdaftar atau akun baru untuk demo registrasi).
> 2. Siapkan viewport Desktop (`1280×800`) dan panel DevTools Emulation Mobile (`360×800`) pada tab cadangan.
> 3. Pastikan koneksi stabil dan uji pencarian kata kunci populer (*misal: `Naruto` / `Shingeki no Kyojin`*) sebelum tampil agar cache Redis hangat (*Cache HIT*).

### Adegan 1 — Autentikasi & Pengalaman Pertama (± 1 menit)
1. **Aksi:** Tampilkan halaman `/login/` (dan tunjukkan sekilas `/register/`).
2. **Narasi UI/UX:** *"Di halaman autentikasi, pengguna disambut desain kartu terpusat dengan latar kolase poster anime. Validasi input berjalan langsung dengan pesan error yang ramah dan aksesibel."*
3. **Aksi:** Login menggunakan akun demo → masuk otomatis ke `/home/`.

### Adegan 2 — Beranda & Pengalihan Tema Gelap/Terang (± 1 menit)
1. **Aksi:** Tunjukkan Hero Banner slider pada `/home/` serta seksi daftar (`Sedang Tayang`, `Top Rated`, `Paling Populer`).
2. **Aksi:** Klik tombol ikon **Matahari/Bulan** di pojok kanan atas Navbar untuk berpindah dari **Dark Mode** ke **Light Mode** lalu kembali lagi.
3. **Narasi UI/UX:** *"Perubahan tema berjalan instan tanpa reload halaman karena memakai CSS semantic tokens dan state Zustand yang tersimpan di localStorage. Seluruh kombinasi teks utama dan sekunder telah diaudit terhadap standar kontras WCAG 2.1 AA."*

### Adegan 3 — Jelajah Katalog, Filter & Halaman Detail (± 1,5 menit)
1. **Aksi:** Masuk ke menu **Jelajah** (`/explore/`) atau gunakan kolom pencarian Navbar (shortcut `/`). Ketik kata kunci (misal `Frieren` atau `Berserk`) dan coba filter tipe (`Semua` / `Anime` / `Manga`) serta genre.
2. **Aksi:** Klik salah satu kartu untuk membuka `/detail/?type=anime&id=...`.
3. **Narasi UI/UX:** *"Halaman detail menggunakan rute statis berbasis query parameter agar ringan di-hosting sebagai static export. Di sini pengguna melihat skor, sinopsis, genre, karakter, staf, hingga seksi diskusi komentar komunitas."*
4. *(Jika fitur Komentar aktif di environment demo)*: Gulir ke seksi komentar, ketik komentar singkat, lalu kirim dan tunjukkan pembaruan langsung.

### Adegan 4 — Dashboard Tracker & Tombol Cepat `+1` (± 1 menit)
1. **Aksi:** Dari halaman Detail, klik **"Tambah ke Tracker"** dengan status `Watching`. Buka menu **Tracker** (`/tracker/`).
2. **Aksi:** Klik tombol **`+1`** pada kartu tracker beberapa kali, lalu buka modal **Kelola** untuk mengubah status/progres.
3. **Narasi UI/UX:** *"Pembaruan progres dirancang selesai dalam satu klik berkat pola Optimistic UI—angka langsung naik di layar sebelum respons server selesai, dan otomatis rollback jika koneksi terputus."*

### Adegan 5 — Halaman Profil, Rancangan Reminder & Tampilan Mobile 360 px (± 1,5 menit)
1. **Aksi:** Buka menu Avatar → **Profil Saya** (`/profile/`), lalu perkecil jendela atau pindah ke tab DevTools **Mobile `360 px`**.
2. **Narasi UI/UX:** *"Pada layar mobile 360 px, navigasi berpindah menjadi bottom tab bar yang mudah dijangkau satu tangan dengan target sentuh minimal 44×44 px. Untuk fitur Pengingat (Reminder), kami juga telah merancang alur perizinan notifikasi 4 langkah termasuk dialog pre-permission dan penanganan ramah saat izin browser diblokir."*
3. **Penutup:** Tunjukkan global footer kredit atribusi (*"Sumber data katalog: Tenrai API & MyAnimeList"*), ucapkan terima kasih, dan buka sesi tanya jawab.

---

## 3. Checklist Latihan Demo Bersama Tim (`MJ-201`)

- [ ] Pembagian peran bicara saat presentasi & operator demo live disepakati (UI/UX, Frontend, Backend, DBA, DevOps, QA).
- [ ] Seluruh 8 screenshot di [`docs/ui-ux/assets/`](./assets/) telah dicek dan tampil jernih di slide presentasi.
- [ ] Akun uji, data tracker contoh, dan kata kunci pencarian demo telah diuji pada [`https://mojiji.web.id`](https://mojiji.web.id) H-1 sebelum presentasi.
- [ ] Rekaman video cadangan (*backup screen recording*) disiapkan apabila jaringan internet lokasi presentasi mengalami gangguan.
