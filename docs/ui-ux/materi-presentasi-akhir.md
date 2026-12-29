---
title: "Materi Presentasi Akhir & Skrip Demo — Mojiji AnimeList"
sidebar_position: 4
tags: [ui-ux, presentation, demo, uas, mojiji]
---

# Materi Presentasi Akhir (UAS) & Skrip Alur Demo — Mojiji AnimeList

* **Tiket yang Ditutup:** `MJ-185` ([#500](https://github.com/aji-banyu/mojiji-animelist/issues/500)), `MJ-201` ([#501](https://github.com/aji-banyu/mojiji-animelist/issues/501))
* **Mata Kuliah / Dosen Pengampu:** Pemrograman Web Framework (Semester 5, STMIK Bina Patria) — **Joni Rodito, S.Kom**
* **Role / PIC Materi:** UI/UX Designer (`@massan19` / Ichsan) & Seluruh Tim MOJIJI
* **Target Aplikasi:** MOJIJI `v1.2.0` ([`https://mojiji.web.id`](https://mojiji.web.id))
* **Versi Slide Interaktif (HTML):** [slide-presentasi-akhir.html](./slide-presentasi-akhir.html) *(buka di browser, tekan `←` / `→` untuk pindah slide, `F` untuk fullscreen, atau `Ctrl+P` untuk ekspor PDF)*

---

## 1. Pembagian Peran Pembicara Presentasi (Total Durasi ± 15 Menit)

| Sesi | Slide | Pembicara Utama | Durasi | Fokus Penyampaian |
|---|---|---|---:|---|
| **Pembuka & Masalah** | Slide 1–2 | **Ichsan** (UI/UX) / **Aji** (DevOps) | 2 menit | Latar belakang, ruang lingkup produk, pengenalan tim |
| **Solusi & Desain UI/UX** | Slide 3–5 | **Ichsan** (UI/UX) | 3 menit | Design System, Dark/Light Mode, kontras WCAG, user flow |
| **Arsitektur & Backend/DB** | Slide 6 | **Aji** (DevOps), **Syafii** (BE), **Ryan** (DBA) | 2,5 menit | 6 microservices, static export, Supabase, Redis, VPS 2 GB RAM |
| **Implementasi & Fitur Sprint 2** | Slide 7–8 | **Andika** (Frontend) & **Ichsan** (UI/UX) | 2,5 menit | Komentar, Profil, Reminder Web Push, responsivitas mobile 360px |
| **QA & Hasil Akhir** | Slide 9 | **Nadia** (QA) | 1,5 menit | 11/11 User Story & 7/7 NFR lulus, smoke test Production `v1.2.0` |
| **Live Demo & Penutup** | Slide 10 | **Andika / Ichsan** (Operator Demo) + Tim | 5 menit | Demo end-to-end langsung di `https://mojiji.web.id` & tanya jawab |

---

## 2. Konten Lengkap Slide-by-Slide (10 Slide Siap Presentasi)

### Slide 1 — Sampul & Identitas Proyek
* **Judul Slide:** **MOJIJI AnimeList (`v1.2.0`)**
* **Subjudul:** *Platform Pencatatan dan Pelacakan Anime & Manga Terpadu Berbasis Microservices*
* **Info di Layar:**
  * Mata Kuliah: Pemrograman Web Framework — Semester 5, STMIK Bina Patria
  * Dosen Pengampu: Joni Rodito, S.Kom
  * URL Aplikasi Live: `https://mojiji.web.id` (Production) | `https://staging.mojiji.web.id` (Staging)
  * **Tim Pengembang:**
    * **Aji** — DevOps Engineer & Release Manager
    * **Syafii** — Backend Developer
    * **Ryan** — Database Administrator (DBA)
    * **Andika** — Frontend Developer
    * **Ichsan** — UI/UX Designer
    * **Nadia** — Quality Assurance (QA)
* **Visual:** Logo Mojiji + `./assets/02-beranda-dark-mode.png`
* **Speaker Notes:** *"Selamat pagi/siang Pak Joni dan rekan-rekan. Kami dari tim MOJIJI akan mempresentasikan hasil akhir pengembangan MOJIJI AnimeList v1.2.0, aplikasi web pelacak progres anime dan manga yang kini sudah live di mojiji.web.id."*

![Slide 1 - Beranda Dark Mode](./assets/02-beranda-dark-mode.png)

---

### Slide 2 — Latar Belakang & Rumusan Masalah
* **Judul Slide:** **Mengapa MOJIJI Dibangun?**
* **Poin di Layar:**
  1. **Pencatatan Tersebar:** Penggemar anime dan manga sering mencatat episode dan chapter di banyak tempat berbeda (catatan ponsel, spreadsheet, atau situs terpisah).
  2. **Alur Terlalu Panjang:** Sebagian platform pelacak terasa lambat atau penuh fitur sosial yang mengganggu fokus pencatatan harian.
  3. **Kepatuhan Cakupan & Legalitas:** Diperlukan platform katalog & pelacakan yang ringan, responsif di HP/komputer, serta legal (tanpa streaming video atau pembaca manga bajakan).
  4. **Batasan Infrastruktur:** Sistem harus berjalan stabil pada **1 VPS 2 GB RAM** dengan infrastruktur cloud *zero-cost*.
* **Speaker Notes:** *"Masalah utama pengguna adalah mereka butuh satu tempat yang cepat untuk mencari judul anime maupun manga dan menaikkan progres dalam 1–2 klik saja, nyaman di HP maupun laptop, namun tetap ringan di server 2 GB RAM."*

---

### Slide 3 — Solusi & Cakupan Produk (`US-001` s.d. `US-011`)
* **Judul Slide:** **Solusi: MOJIJI AnimeList (`11/11` User Story Terpenuhi)**
* **Poin di Layar:**
  * **Sprint 1 — Core MVP (`7 Must Have`):**
    * Autentikasi aman (`Register`, `Login`, `Logout` via cookie `HttpOnly`).
    * Jelajah & Pencarian Katalog terpadu Anime & Manga (`Tenrai API + Upstash Redis`).
    * Halaman Detail lengkap & Dashboard Tracker (`5 Status`, tombol cepat `+1` *Optimistic UI*).
  * **Sprint 2 & Final (`4 Fitur Lanjutan`):**
    * **Halaman Profil** (`US-010`): 3 tab (`Statistik`, `Aktivitas`, `Komentar`), proporsi Anime/Manga & status koleksi.
    * **Mode Terang & Gelap** (`US-011`): Peralihan tema instan tersimpan di `localStorage`.
    * **Diskusi Komentar** (`US-005`): Ulasan komunitas di halaman detail.
    * **Pengingat Manual / Reminder** (`US-006`): Penjadwalan notifikasi Web Push di `/reminder/`.
* **Visual:** `./assets/04-jelajah-dan-filter.png`
* **Speaker Notes:** *"Seluruh 11 User Story dari Mini PRD—mulai dari 7 fitur inti MVP hingga 4 fitur lanjutan di Sprint 2—berhasil dirilis penuh ke Production pada versi v1.2.0."*

![Slide 3 - Jelajah dan Filter Katalog](./assets/04-jelajah-dan-filter.png)

---

### Slide 4 — Proses Desain UI/UX & Design System
* **Judul Slide:** **Design System & Alur Perancangan di Figma**
* **Poin di Layar:**
  * **Tahapan Desain:** Wireframe (`603:167`) → Hi-Fi Alur Utama (`592:167`) → Desain Sprint 2 (`652:1034`) → Dokumentasi Token (`Dok UI UX Mojiji` `577:2`).
  * **Tipografi Lokal (`next/font/local`):**
    * Display & Heading: **`Outfit`** (Bold / ExtraBold / Black)
    * Body & UI: **`Plus Jakarta Sans`** (Regular / Medium / SemiBold)
    * Angka Statistik & Progres: `tabular-nums` agar sejajar konsisten
  * **Struktur Spasi & Grid:** Skala kelipatan `4 px`, radius dasar `10 px` (`0.625rem`), kontainer `max-w-7xl` (`1216–1280 px`), serta layout mobile `360 px` dengan target sentuh minimal `44×44 px`.
* **Visual:** `./assets/01-style-guide-dan-tokens.png`
* **Speaker Notes:** *"Dari sisi UI/UX, seluruh tampilan dibangun dari Design System terstruktur di Figma yang langsung dipetakan ke CSS variables dan font lokal Outfit serta Plus Jakarta Sans agar cepat dan konsisten di kode."*

![Slide 4 - Style Guide dan Design Tokens](./assets/01-style-guide-dan-tokens.png)

---

### Slide 5 — Dual Theme (Dark & Light Mode) + Audit Kontras WCAG 2.1
* **Judul Slide:** **Tema Gelap & Terang serta Kepatuhan Kontras**
* **Poin di Layar:**
  * **Peralihan Tema Instan:** State `themeStore` (Zustand) mengganti kelas `.dark` / `:root` di `<html>` tanpa reload halaman.
  * **Hasil Audit Kontras WCAG 2.1 AA (`apps/web/app/globals.css` `v1.2.0`):**
    * **Dark Mode (`#16171b` / `#1c1d22`):** Teks utama `13.75 : 1`, teks sekunder `6.99 : 1`, teks redup `4.92–5.24 : 1`, 5 status pill soft `8.35–9.35 : 1`.
    * **Light Mode (`#f2f7fa` / `#f8fbfd`):** Teks utama `14.71 : 1`, teks sekunder `6.48 : 1`, teks redup `4.86–5.05 : 1`, 5 status pill soft `8.37–9.58 : 1`.
  * **Kalibrasi & Catatan Audit (`MJ-111`, `MJ-130`, `MJ-167`):** Kalibrasi palet `#17789c` & `#f2f7fa` meluluskan seluruh pasangan warna WCAG AA; tersisa catatan minor pada hitbox tombol clear `SearchInput` dan toggle password `input.jsx`.
* **Visual:** `./assets/02-beranda-dark-mode.png` & `./assets/03-beranda-light-mode.png`
* **Speaker Notes:** *"Pengguna bebas memilih tema gelap atau terang. Setelah kalibrasi token menuju v1.2.0, seluruh teks utama, sekunder, teks redup, hingga badge status di kedua tema kini lulus standar WCAG 2.1 AA di atas 4.8:1."*

![Slide 5 - Beranda Light Mode](./assets/03-beranda-light-mode.png)

---

### Slide 6 — Arsitektur Sistem & Infrastruktur Zero-Cost
* **Judul Slide:** **Arsitektur Microservices Efisien di VPS 2 GB RAM**
* **Poin di Layar:**
  * **Edge & Frontend:** Caddy v2 (HTTPS Let's Encrypt otomatis) menyajikan Next.js 15 Static Export (`output: "export"`) + routing `/api/*` ke API Gateway.
  * **6 Microservices Node.js 20 / Express v5:** `api-gateway`, `user-service`, `catalog-service`, `tracker-service`, `interaction-service`, `notification-service`.
  * **Data & Cache:** Supabase PostgreSQL (`8/8` migrasi Dbmate, isolasi multi-schema) + Upstash Redis (cache HIT `< 300 ms`, tercatat `257 ms` di Production).
  * **Efisiensi Memori & CI/CD:** Zero-build di VPS (build image di GitHub Actions → GHCR); 13 kontainer Staging + Production berjalan bersamaan hanya menggunakan **`257.41 MiB`** (RAM host `40.42%`).
* **Speaker Notes:** *"Untuk menjaga efisiensi VPS 2 GB RAM, frontend dikompilasi menjadi static export, sementara 6 microservice backend berjalan dengan batas memori ringan dan Redis caching agar pencarian tetap di bawah 300 ms."*

---

### Slide 7 — Fitur Lanjutan Sprint 2: Komentar, Profil & Reminder
* **Judul Slide:** **Fitur Sprint 2: Interaksi Komunitas, Profil & Pengingat**
* **Poin di Layar:**
  * **Diskusi Komentar (`US-005`):** Daftar ulasan, form komentar di halaman Detail (`/detail/`), ajakan login untuk tamu, dan empty state ramah.
  * **Halaman Profil (`US-010`):** 3 tab (`Statistik`, `Aktivitas`, `Komentar`), proporsi Anime vs Manga, rincian episode/chapter, dan item *Sedang Ditonton & Dibaca*.
  * **Pengingat Jadwal / Reminder (`US-006` — `MJ-110` di `/reminder/`):**
    * Form jadwal dengan 4 pintasan cepat (`+15 mnt`, `+1 jam`, `Malam ini 20:00`, `Besok 19:00`), catatan opsional `0/250`, dan Web Push Service Worker.
    * Penanganan state izin browser (belum aktif, aktif, diblokir) beserta tombol `Cek Ulang Izin`.
* **Visual:** `./assets/05-detail-dan-komentar.png` & `./assets/07-fitur-reminder-dan-izin.png`
* **Speaker Notes:** *"Pada Sprint 2 kami melengkapi pengalaman pengguna dengan seksi komentar, halaman profil 3 tab beserta statistik pribadi, serta fitur pengingat jadwal di rute /reminder/ berbasis Web Push."*

![Slide 7a - Detail dan Komentar](./assets/05-detail-dan-komentar.png)
![Slide 7b - Pengingat Jadwal](./assets/07-fitur-reminder-dan-izin.png)

---

### Slide 8 — Pengalaman Tracker & Responsivitas Mobile
* **Judul Slide:** **Pelacakan Cepat (`+1`) & Responsivitas Desktop–Mobile**
* **Poin di Layar:**
  * **Dashboard Tracker & Modal Kelola:** Filter per tipe & 5 status, tombol `+1` berbasis *Optimistic UI* (rollback otomatis bila gagal), dan modal kelola progres (`+1`, `+5`, `+10`, `Selesai`).
  * **Adaptasi Mobile (`360 px`–`432 px`):** Navigasi berubah menjadi *Bottom Tab Bar* (`Beranda`, `Jelajah`, `Tracker`, `Profil`), grid kartu 2 kolom rapat rapi, dan seluruh aksi utama dapat dijangkau satu tangan.
  * **Konsistensi Empty State:** Pesan informatif seragam di Pencarian, Tracker, Komentar, dan Antrean Pengingat.
* **Visual:** `./assets/06-tracker-dan-modal-kelola.png` & `./assets/08-tampilan-mobile-360px.png`
* **Speaker Notes:** *"Pembaruan progres di Tracker dirancang sesingkat satu klik. Di layar ponsel, navigasi otomatis berpindah ke bottom tab bar agar tetap nyaman digunakan dengan satu tangan."*

![Slide 8a - Tracker dan Modal Kelola](./assets/06-tracker-dan-modal-kelola.png)
![Slide 8b - Tampilan Mobile](./assets/08-tampilan-mobile-360px.png)

---

### Slide 9 — Quality Assurance & Kesiapan Produksi (`v1.2.0`)
* **Judul Slide:** **Verifikasi Kualitas, Keamanan & Kesiapan Rilis**
* **Poin di Layar:**
  * **Kepatuhan Fungsional & NFR:** **`11/11` User Story** dan **`7/7` NFR** terverifikasi lulus QA dengan **`0` bug blocker**.
  * **Smoke Test & Regression:** `23` skenario regression otomatis di CI (`ci.yml`) + `10/10` endpoint smoke test Production `v1.2.0` lulus (`200 OK`, cached search `257 ms`).
  * **Keamanan Produksi:** Password hash `bcrypt`, cookie sesi `HttpOnly + Secure + SameSite=Lax`, pencabutan JWT via Redis saat logout (`MJ-189`), isolasi jaringan internal Docker, dan backup `pg_dump` otomatis.
  * **Dokumentasi Terstandarisasi:** Seluruh dokumentasi teknis (`api`, `architecture`, `database`, `deployment`, `prd`, `qa`, `ui-ux`) siap dirender di portal Docusaurus.
* **Speaker Notes:** *"Sebelum rilis final v1.2.0, tim QA memverifikasi 11 User Story dan 7 aspek NFR tanpa bug blocker, dilengkapi pengujian otomatis di CI serta pengamanan sesi dan backup database."*

---

### Slide 10 — Live Demo & Penutup
* **Judul Slide:** **Live Demo Aplikasi (`https://mojiji.web.id`)**
* **Poin di Layar:**
  * **Alur Demo:** Login → Beranda & Toggle Tema → Jelajah & Filter → Detail & Komentar → Tracker `+1` & Modal Kelola → Profil & Pengingat (`/reminder/`) → Tampilan Mobile.
  * **Tautan Penting:**
    * Web Live: `https://mojiji.web.id`
    * Repositori: `github.com/aji-banyu/mojiji-animelist`
    * Arsip Desain: `docs/ui-ux/` & Kanvas Figma `MOJIJI`
  * **Terima Kasih & Sesi Tanya Jawab**
* **Speaker Notes:** *"Sekarang kami masuk ke sesi demo langsung di mojiji.web.id untuk memperlihatkan seluruh alur utama dari awal hingga fitur Sprint 2."*

---

## 3. Skrip Alur Demo Langsung Aplikasi (Durasi ± 5 Menit)

> **Persiapan H-1 & Sebelum Tampil:**
> 1. Buka tab browser ke [`https://mojiji.web.id`](https://mojiji.web.id) (siapkan akun uji aktif dan beberapa item tracker).
> 2. Siapkan viewport Desktop (`1280×800` / `1920×1080`) dan tab cadangan dengan DevTools Mobile (`360×800`).
> 3. Uji pencarian kata kunci populer (*misal: `Naruto` / `Shingeki no Kyojin`*) sebelum tampil agar cache Redis hangat (*Cache HIT*).

### Adegan 1 — Autentikasi & Pengalaman Pertama (± 45 detik)
1. **Aksi:** Tampilkan halaman `/login/` (dan sekilas tab `/register/`).
2. **Narasi:** *"Halaman masuk menggunakan tata letak split-screen dengan poster kolase di kiri dan validasi input instan di kanan."*
3. **Aksi:** Login → masuk ke `/home/`.

### Adegan 2 — Beranda & Pengalihan Tema Gelap/Terang (± 45 detik)
1. **Aksi:** Tunjukkan Hero slider, `Lanjut Tracker`, serta seksi daftar (`Sedang Tayang`, `Top Rated`, `Paling Populer`).
2. **Aksi:** Klik ikon **Matahari/Bulan** di Navbar untuk berpindah **Dark Mode ↔ Light Mode**.
3. **Narasi:** *"Tema berpindah instan tanpa reload memakai CSS tokens terkalibrasi WCAG AA dan tersimpan di localStorage."*

### Adegan 3 — Jelajah Katalog, Filter & Halaman Detail + Komentar (± 1 menit)
1. **Aksi:** Buka **Jelajah** (`/explore/`), coba ketik judul atau aktifkan filter Tipe/Genre, lalu klik salah satu judul ke `/detail/?type=anime&id=...`.
2. **Aksi:** Tunjukkan poster, badge skor, sinopsis, info detail, lalu gulir ke seksi **Komentar** — kirim 1 komentar demo.
3. **Narasi:** *"Halaman detail memakai query parameter statis agar kompatibel dengan Next.js static export, sekaligus terhubung ke Interaction Service untuk komentar."*

### Adegan 4 — Dashboard Tracker & Tombol Cepat `+1` (± 1 menit)
1. **Aksi:** Dari Detail klik **`+ Tambah ke Tracker`**, lalu buka **Tracker** (`/tracker/`).
2. **Aksi:** Tekan **`+1`** beberapa kali, lalu klik **`Kelola`** untuk menunjukkan update status & preset `+5`/`+10`.
3. **Narasi:** *"Pembaruan progres menggunakan Optimistic UI: angka langsung bertambah di layar dan rollback otomatis jika server gagal merespons."*

### Adegan 5 — Profil, Pengingat Jadwal & Mobile `360 px` (± 1,5 menit)
1. **Aksi:** Buka **Profil** (`/profile/`) → tunjukkan 3 tab (`Statistik`, `Aktivitas`, `Komentar`) & koleksi status → buka **Pengingat Jadwal** (`/reminder/`) untuk menunjukkan banner izin Web Push, form + 4 pintasan waktu, dan antrean pengingat.
2. **Aksi:** Aktifkan DevTools Mobile (`360 px`) untuk menunjukkan *Bottom Tab Bar* dan tata letak responsif.
3. **Penutup:** Kembali ke tim dan buka sesi tanya jawab.

---

## 4. Checklist Latihan Demo Bersama Tim (`MJ-201`)

- [ ] Pembagian peran pembicara (Slide 1–10) & operator demo live disepakati seluruh anggota tim.
- [ ] Seluruh 8 screenshot di [`docs/ui-ux/assets/`](./assets/) dan dek [slide-presentasi-akhir.html](./slide-presentasi-akhir.html) sudah diuji tampilannya.
- [ ] Akun uji, data tracker contoh, dan kata kunci pencarian demo telah diuji pada [`https://mojiji.web.id`](https://mojiji.web.id) H-1 sebelum presentasi.
- [ ] Rekaman video cadangan (*backup screen recording*) disiapkan apabila koneksi internet lokasi presentasi mengalami gangguan.
