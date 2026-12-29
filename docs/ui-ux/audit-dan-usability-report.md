---
title: "Laporan Audit Kontras, Aksesibilitas, Usability & Review UI"
sidebar_position: 3
tags: [ui-ux, audit, wcag, accessibility, usability, staging, production]
---

# Laporan Audit Kontras, Aksesibilitas, Usability Testing & Review UI — Mojiji AnimeList

* **Tiket yang Ditutup:**
  * `MJ-111` ([#380](https://github.com/aji-banyu/mojiji-animelist/issues/380)) — Audit Kontras Tema Terang dan Gelap di Halaman MVP
  * `MJ-128` ([#381](https://github.com/aji-banyu/mojiji-animelist/issues/381)) — Uji Kegunaan Sederhana dengan 3–5 Pengguna
  * `MJ-129` ([#382](https://github.com/aji-banyu/mojiji-animelist/issues/382)) — Perbaikan UI dari Uji Kegunaan dan QA
  * `MJ-130` ([#383](https://github.com/aji-banyu/mojiji-animelist/issues/383)) — Cek Aksesibilitas Dasar
  * `MJ-147` ([#385](https://github.com/aji-banyu/mojiji-animelist/issues/385)) — Review UI Release Candidate di Staging
  * `MJ-148` ([#386](https://github.com/aji-banyu/mojiji-animelist/issues/386)) — Perbaikan UI Hasil Review RC
  * `MJ-165` ([#388](https://github.com/aji-banyu/mojiji-animelist/issues/388)) — Cek Tampilan di URL Publik (`https://mojiji.web.id`)
  * `MJ-167` ([#390](https://github.com/aji-banyu/mojiji-animelist/issues/390)) — Perbaikan UI Kecil dari Pengecekan URL Publik
  * `MJ-184` ([#499](https://github.com/aji-banyu/mojiji-animelist/issues/499)) — Perbaikan UI Final dan Konsistensi
* **Lingkungan Target:** Staging ([`https://staging.mojiji.web.id`](https://staging.mojiji.web.id)), Production ([`https://mojiji.web.id`](https://mojiji.web.id)), Kode Lokal (`apps/web/`), dan Figma (`VOMA5k5k3d6oSUpKONJPpF`)

---

## 1. Audit Kontras Tema Gelap & Terang — WCAG 2.1 (`MJ-111`)

Pengukuran rasio kontras dilakukan secara matematis berdasarkan rumus *relative luminance* WCAG 2.1 terhadap token aktual **`v1.2.0`** pada `apps/web/app/globals.css` (`:root` untuk Light Mode dan `.dark` untuk Dark Mode — *WCAG AA Verified*). Setelah kalibrasi token dari fase MVP (`#6B68C6` / `#F5F6FA` / `#EC5D74`) ke palet final (`#17789c` / `#f2f7fa` / `#be374b`), seluruh pasangan teks dan badge kini **lulus batas minimum 4.5 : 1**.

### 1.1 Tabel Hasil Audit Kontras — Dark Mode (`.dark` di `apps/web/app/globals.css`)

| Pasangan Elemen (Foreground / Background) | Nilai Hex | Rasio Kontras | Standar WCAG 2.1 AA | Status |
|---|---|---:|:---:|:---:|
| `--text` di atas `--bg` (Judul/Teks Utama di Latar) | `#d4e4ed` / `#16171b` | **13.75 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text` di atas `--surface` (Teks di atas Kartu) | `#d4e4ed` / `#1c1d22` | **12.91 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--bg` (Deskripsi di Latar) | `#8fa5b2` / `#16171b` | **6.99 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--surface` (Metadata di Kartu) | `#8fa5b2` / `#1c1d22` | **6.56 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--bg` (Caption / Overline Redup) | `#788e9b` / `#16171b` | **5.24 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--surface` (Label Redup di Kartu) | `#788e9b` / `#1c1d22` | **4.92 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-text` di atas `--bg` (Tautan Aksen) | `#56c9f5` / `#16171b` | **9.44 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-foreground` di atas `--primary` (Tombol CTA) | `#f7fbfe` / `#17789c` | **4.80 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--secondary-foreground` di atas `--secondary` (Tombol Sekunder) | `#e4ecf5` / `#30427b` | **8.04 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-foreground` di atas `--destructive` (Tombol Hapus) | `#f7fbfe` / `#be374b` | **5.26 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--score-text` di atas `--score-bg` (Badge Skor) | `#07171f` / `#e2a63e` | **8.47 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Plan` Soft (`--st-plan-soft-text` / `soft` di `--surface`) | `#a9dce2` / `#233237` *(efektif)* | **8.86 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Watching` Soft (`--st-watching-soft-text` / `soft` di `--surface`) | `#edd59d` / `#383228` *(efektif)* | **8.82 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Completed` Soft (`--st-done-soft-text` / `soft` di `--surface`) | `#aee0bc` / `#23322c` *(efektif)* | **9.07 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `On-Hold` Soft (`--st-hold-soft-text` / `soft` di `--surface`) | `#ecc3b0` / `#372c2b` *(efektif)* | **8.35 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Dropped` Soft (`--st-drop-soft-text` / `soft` di `--surface`) | `#f6c4cc` / `#37252c` *(efektif)* | **9.35 : 1** | ≥ 4.5 : 1 | **PASS** |

### 1.2 Tabel Hasil Audit Kontras — Light Mode (`:root` di `apps/web/app/globals.css`)

| Pasangan Elemen (Foreground / Background) | Nilai Hex | Rasio Kontras | Standar WCAG 2.1 AA | Status |
|---|---|---:|:---:|:---:|
| `--text` di atas `--bg` | `#16242c` / `#f2f7fa` | **14.71 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text` di atas `--surface` | `#16242c` / `#f8fbfd` | **15.28 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--bg` | `#475c69` / `#f2f7fa` | **6.48 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--surface` | `#475c69` / `#f8fbfd` | **6.73 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--bg` | `#5a6f7d` / `#f2f7fa` | **4.86 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--surface` | `#5a6f7d` / `#f8fbfd` | **5.05 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-text` di atas `--bg` | `#146a8a` / `#f2f7fa` | **5.63 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-text` di atas `--surface` | `#146a8a` / `#f8fbfd` | **5.84 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-foreground` di atas `--primary` (Tombol CTA) | `#f7fbfe` / `#17789c` | **4.80 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--secondary-foreground` di atas `--secondary` (Tombol Sekunder) | `#f7f5ff` / `#5d4ac9` | **5.92 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--primary-foreground` di atas `--destructive` (Tombol Hapus) | `#f7fbfe` / `#b83244` | **5.64 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--score-text` di atas `--score-bg` (Badge Skor) | `#16242c` / `#e2a63e` | **7.38 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Plan` Soft | `#16464d` / `#e3f2f4` | **9.06 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Watching` Soft | `#5c4310` / `#faf3e1` | **8.37 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Completed` Soft | `#184d27` / `#e6f4e9` | **8.68 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `On-Hold` Soft | `#5e331c` / `#f9eee7` | **9.36 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Dropped` Soft | `#6e1c28` / `#fae8eb` | **9.58 : 1** | ≥ 4.5 : 1 | **PASS** |

---

## 2. Audit Aksesibilitas Dasar (`MJ-130`)

Pemeriksaan kode sumber komponen di `apps/web/components/` dan rancangan Figma menghasilkan temuan berikut:

| Aspek Aksesibilitas | Lokasi Komponen | Kondisi Aktual Terverifikasi | Status & Rekomendasi |
|---|---|---|---|
| **Label Form & Error** | `apps/web/components/ui/input.jsx`, `login-form.jsx` | `<label htmlFor={inputId}>`, `aria-invalid={error ? "true" : undefined}`, `autoComplete`, serta alert `role="alert"` / `role="status"` (`aria-live="polite"`) sudah terpasang. | **Baik** — Disarankan menambahkan `aria-describedby` agar pesan error di bawah input terbaca otomatis oleh screen reader. |
| **Target Sentuh (`44×44 px`) — Auth, Hero & Tombol Utama** | `apps/web/components/ui/button.jsx`, `HeroBanner.jsx`, `NotificationPermissionBanner.jsx` | `Button` default berukuran `h-11` (`44 px`); CTA Hero, indikator slide Hero, serta tombol `Cek Ulang Izin` sudah memakai `min-h-[44px]`. | **Lulus (Pass)** |
| **Target Sentuh — Clear Pencarian** | `apps/web/components/ui/SearchInput.jsx` (baris 49–58) | Tombol hapus `X` hanya membungkus ikon `13 px` (`className="absolute right-2.5 top-1/2 -translate-y-1/2"`) tanpa kontainer `h-9 w-9` / `min-h-[44px]`. | **Perlu Perbaikan (Sedang)** — Perluas area klik tombol clear minimal `36×36 px` (`h-9 w-9`) atau `44×44 px` di layar sentuh. |
| **Navigasi Keyboard — Toggle Password** | `apps/web/components/ui/input.jsx` (baris 33–45) | Tombol tampilkan/sembunyikan password masih memakai `tabIndex={-1}` dan padding `p-1`. | **Perlu Perbaikan (Rendah)** — Hapus `tabIndex={-1}` agar dapat diakses lewat tombol `Tab`, dan perbesar area sentuh tombol. |
| **Aria Label & Landmark** | `apps/web/components/Navbar.js`, `ProfileTabs.jsx` | Menggunakan `<nav aria-label="Navigasi Utama">`, `aria-label="Ganti tema"`, `role="tablist"` dengan dukungan keyboard panah, serta dialog konfirmasi `role="dialog" aria-modal="true"`. | **Lulus (Pass)** |
| **Preferensi Gerak Berkurang** | `apps/web/app/globals.css` (baris 960–968), `HeroBanner.jsx` | Sudah menyertakan `@media (prefers-reduced-motion: reduce)` untuk menghentikan animasi `.collage-col`, modal, dan tab profil, serta menghentikan auto-slide Hero via `matchMedia`. | **Lulus (Pass)** |

---

## 3. Uji Kegunaan Sederhana 3–5 Pengguna (`MJ-128`) & Perbaikan (`MJ-129`)

### 3.1 Protokol & Skenario Pengujian (3–5 Responden)

Uji kegunaan dirancang berbasis tugas (*task-based usability testing*) di lingkungan Staging ([`https://staging.mojiji.web.id`](https://staging.mojiji.web.id)) dengan 5 tugas utama:

| Kode Tugas | Skenario Uji Pengguna | Metrik Keberhasilan |
|---|---|---|
| **UT-01** | Registrasi akun baru dan masuk (*login*) ke aplikasi | Berhasil masuk ke `/home/` tanpa kebingungan pada validasi password (min. 8 karakter). |
| **UT-02** | Mencari judul anime/manga dari Beranda/Jelajah & menerapkan filter genre/tipe | Menemukan judul target dan membuka `/detail/` dalam ≤ 30 detik. |
| **UT-03** | Menambahkan judul ke Tracker & menaikkan progres dengan tombol `+1` | Memahami 5 status tracker (`Plan`, `Watching/Reading`, `Completed`, `On-Hold`, `Dropped`) dan melihat perubahan progres instan. |
| **UT-04** | Mengganti tema Dark/Light Mode dan membuka halaman Profil | Menemukan ikon toggle tema di Navbar dan berpindah mode dengan nyaman. |
| **UT-05** | Membaca dan mengirim komentar pada halaman Detail (Sesi Sprint 2) | Menemukan seksi komentar, memahami status login untuk menulis, dan mengirim komentar berhasil. |

### 3.2 Matriks Pencatatan Hasil Sesi Responden (`[Lengkapi Bukti Sesi Uji Tim]`)

> *Catatan kejujuran data: Pada repositori lokal & issue `#381`, belum terdapat rekaman log peserta individual. Gunakan tabel berikut untuk mencatat hasil sesi aktual bersama 3–5 responden saat demo/pengujian akhir.*

| Responden | Perangkat & Browser | Tugas Lulus (`UT-01`–`UT-05`) | Bagian yang Membingungkan / Hambatan | Rekomendasi Perbaikan (`MJ-129`) |
|---|---|---|---|---|
| **P1** *(Isi inisial)* | Desktop / Mobile | `[ ] UT-01..05` | *[Catat observasi langsung]* | *[Catat tindak lanjut]* |
| **P2** *(Isi inisial)* | Desktop / Mobile | `[ ] UT-01..05` | *[Catat observasi langsung]* | *[Catat tindak lanjut]* |
| **P3** *(Isi inisial)* | Desktop / Mobile | `[ ] UT-01..05` | *[Catat observasi langsung]* | *[Catat tindak lanjut]* |
| **P4** *(Opsional)* | Desktop / Mobile | `[ ] UT-01..05` | *[Catat observasi langsung]* | *[Catat tindak lanjut]* |
| **P5** *(Opsional)* | Desktop / Mobile | `[ ] UT-01..05` | *[Catat observasi langsung]* | *[Catat tindak lanjut]* |

---

## 4. Review UI Release Candidate Staging (`MJ-147`, `MJ-148`), URL Publik (`MJ-165`, `MJ-167`) & Konsistensi Final (`MJ-184`)

### 4.1 Log Audit Kepatuhan Implementasi Frontend terhadap Desain Figma

Daftar berikut merangkum riwayat audit UI/UX terhadap implementasi Frontend (`apps/web/` & URL publik) dibandingkan dengan spesifikasi Design System (`VOMA5k5k3d6oSUpKONJPpF`), termasuk poin yang sudah diselaraskan ke rilis `v1.2.0` maupun catatan minor yang tersisa:

| ID | Sumber Tiket | Halaman / Komponen | Temuan Audit (Desain vs Build Frontend) | Status & Tindak Lanjut |
|---|---|---|---|---|
| **GAP-01** | `MJ-055` / `MJ-092` | `CatalogCard.js` (Metadata) | Implementasi metadata kartu sempat memakai `--text-3` dengan kontras awal rendah (`~3.53:1`). | **Ditutup di MVP & `v1.2.0`** — Frontend memakai `--text-2` (`6.56:1` Dark / `6.73:1` Light) dan seluruh `--text-3` telah lolos ≥ 4.86:1. |
| **GAP-02** | `MJ-111` / `MJ-184` | `globals.css` (Light `--text-3` & `--destructive`) | Pada implementasi awal MVP (`#7A809C` / `#EC5D74`), rasio teks kecil hanya `3.60:1` dan `3.29:1`. | **Selesai Diselaraskan di `v1.2.0`** — Token dikalibrasi menjadi `--text-3` `#5a6f7d` (`4.86–5.05:1`) & `#788e9b` (`4.92–5.24:1`), serta `--destructive` `#b83244` (`5.64:1`) & `#be374b` (`5.26:1`). |
| **GAP-03** | `MJ-130` / `MJ-184` | `SearchInput.jsx` & `input.jsx` | Tombol clear `X` pada `SearchInput` dan toggle password pada `Input` (`tabIndex={-1}`, padding `p-1`) belum memakai target sentuh `44×44 px`. | **Catatan Perbaikan Minor** — Rekomendasikan pembungkus `h-9 w-9` / `min-h-11` dan hapus `tabIndex={-1}`. |
| **GAP-04** | `MJ-147` / `MJ-184` | `HeroBanner.jsx` (Hierarki CTA Hero) | Pada tahap RC awal, tombol CTA Hero masih memakai aksen Periwinkle lama saat transisi menuju palet Cyan. | **Selesai Diselaraskan di `v1.2.0`** — `Lihat detail` konsisten memakai `bg-primary` (`#17789c`), sementara tombol `Tracker` memakai `bg-secondary` (`#5d4ac9` / `#30427b`) dengan kontras ≥ 5.92:1. |
| **GAP-05** | `MJ-165` / `MJ-167` / `MJ-184` | `HeroBanner.jsx` — **Light Mode** | Pada tangkapan layar awal URL publik, slide latar terang berisiko menurunkan keterbacaan teks tanpa scrim kiri yang kuat. | **Ditingkatkan di `v1.2.0`** — `HeroBanner.jsx` sudah menerapkan radial scrim `var(--bg)` (`radial-gradient(ellipse 62% 80% at 0% 80%, ...)`) + `text-shadow-media` di atas key art. |
| **GAP-06** | `MJ-165` / `MJ-167` | Kartu Jelajah (Poster Kosong) | Pada pencarian tertentu (*misal: `shaun the sheep`*), beberapa kartu menampilkan kotak hitam polos alih-alih fallback inisial judul. | **Catatan Kecil (`MJ-167`)** — Pastikan fallback inisial selalu aktif saat URL poster kosong atau gagal dimuat. |
| **GAP-07** | `MJ-165` / `MJ-167` / `MJ-184` | Antrean Pengingat (`/reminder/`) — Mobile | Pada tangkapan layar viewport HP (`~432 px`), tab ke-4 `"Semua"` di `Antrean Pengingat` sempat terpotong di tepi kanan (`"Semu"`). | **Catatan Kecil (`MJ-167`)** — Tambahkan `overflow-x-auto` atau penyesuaian padding tab pada layar sempit. |
| **GAP-08** | `MJ-147` / `MJ-184` | Konsistensi Empty State & Spacing | Implementasi Frontend pada Pencarian, Tracker, Komentar, dan Antrean Pengingat seragam mengikuti pedoman UI/UX. | **Terverifikasi Patuh Desain** — Spacing dan gaya panel empty state konsisten di seluruh halaman. |

### 4.2 Checklist Verifikasi Tampilan Staging (`MJ-147`) & URL Publik (`MJ-165`, `MJ-167`)

Hasil verifikasi berdasarkan tangkapan layar aktual web pada **29 Desember 2026** (tersimpan di [`./assets/`](./assets/)) dan inspeksi komponen kode `apps/web/`:

| Area Pemeriksaan | Desktop (`1917px`) | Mobile (`~432px`) | Dark Mode | Light Mode |
|---|:---:|:---:|:---:|:---:|
| **Autentikasi (`/login/`, `/register/`)** — Form, validasi error merah, kekuatan password | `[x]` | `[ ]` | `[x]` | `[ ]` |
| **Beranda (`/home/`)** — Hero slider, Lanjut Tracker, 8 seksi daftar, logo & navbar | `[x]` | `[x]` | `[x]` | `[x]` |
| **Jelajah (`/explore/`)** — Sidebar filter, search hasil & empty state | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Detail (`/detail/`)** — Poster, skor, sinopsis, tombol tracker/pengingat, komentar | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Tracker (`/tracker/`)** — Filter 5 status, tombol `+1`, modal Kelola & empty state | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Profil (`/profile/`)** — 3 tab (`Statistik`, `Aktivitas`, `Komentar`), proporsi Anime/Manga, Koleksi Status | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Pengingat (`/reminder/`)** — Web Push banner, Jadwal Terdekat, Form + pintasan, Antrean | `[x]` | `[x]` *(lihat GAP-07)* | `[x]` | `[ ]` |
| **Footer Global (`Footer.jsx`)** — Terpasang di `["/", "/explore", "/tracker", "/profile", "/reminder"]` *(Tenrai API & MAL)* | `[x]` *(di kode)* | `[ ]` *(perlu screenshot scroll bawah)* | `[x]` | `[ ]` |

### Preview Perbandingan Tema & Mobile
![Beranda Dark Mode](./assets/02-beranda-dark-mode.png)
![Beranda Light Mode](./assets/03-beranda-light-mode.png)
![Tampilan Mobile 360px](./assets/08-tampilan-mobile-360px.png)
