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

Pengukuran rasio kontras dilakukan secara matematis berdasarkan rumus *relative luminance* WCAG 2.1 terhadap token aktual di `apps/web/app/globals.css` (kelas `.dark` / `:root` dan `.light`) serta dibandingkan dengan token Figma `Dok UI UX Mojiji` (`578:18`).

### 1.1 Tabel Hasil Audit Kontras — Dark Mode (`apps/web/app/globals.css`)

| Pasangan Elemen (Foreground / Background) | Nilai Hex | Rasio Kontras | Standar WCAG 2.1 AA | Status |
|---|---|---:|:---:|:---:|
| `--text` di atas `--bg` (Judul/Teks Utama di Latar) | `#ECEEF6` / `#16171B` | **15.46 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text` di atas `--surface` (Teks di atas Kartu) | `#ECEEF6` / `#1E1F24` | **14.20 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--bg` (Deskripsi di Latar) | `#A5AAC0` / `#16171B` | **7.77 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--surface` (Metadata di Kartu) | `#A5AAC0` / `#1E1F24` | **7.14 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--accent-text` di atas `--bg` (Tautan Aksen) | `#A9A8D9` / `#16171B` | **7.92 : 1** | ≥ 4.5 : 1 | **PASS** |
| Teks Putih di atas `--primary` (Tombol CTA) | `#FFFFFF` / `#6B68C6` | **4.75 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--score-text` di atas `--score-bg` (Badge Skor) | `#16171B` / `#E2A63E` | **8.32 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Plan` Soft (`--st-plan-soft-text` / `soft`) | `#BAE2FC` / `#233E54` | **8.14 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Watching` Soft (`--st-watching-soft-text` / `soft`) | `#EAD2F7` / `#3F2C4D` | **8.97 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Completed` Soft (`--st-done-soft-text` / `soft`) | `#A3EBC9` / `#1E4033` | **8.32 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `On-Hold` Soft (`--st-hold-soft-text` / `soft`) | `#F5DC93` / `#45361E` | **8.64 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--bg` (Placeholder/Caption Redup) | `#6D7390` / `#16171B` | **3.84 : 1** | ≥ 4.5 : 1 (teks kecil) | **Catatan** (hanya layak ≥ 18pt / placeholder non-kritis) |
| `--text-3` di atas `--surface` | `#6D7390` / `#1E1F24` | **3.53 : 1** | ≥ 4.5 : 1 (teks kecil) | **Catatan** (pakai `--text-2` untuk metadata < 14px) |
| Teks Putih di atas `--destructive` (Tombol Hapus) | `#FFFFFF` / `#EC5D74` | **3.29 : 1** | ≥ 4.5 : 1 (teks kecil) | **Perlu Perbaikan** (gelapkan ke `#C93B54` atau gunakan bold/badge soft) |

### 1.2 Tabel Hasil Audit Kontras — Light Mode (`apps/web/app/globals.css`)

| Pasangan Elemen (Foreground / Background) | Nilai Hex | Rasio Kontras | Standar WCAG 2.1 AA | Status |
|---|---|---:|:---:|:---:|
| `--text` di atas `--bg` | `#14162A` / `#F5F6FA` | **16.51 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text` di atas `--surface` | `#14162A` / `#FFFFFF` | **17.83 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--bg` | `#4B5070` / `#F5F6FA` | **7.25 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-2` di atas `--surface` | `#4B5070` / `#FFFFFF` | **7.83 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--accent-text` di atas `--bg` | `#5651E0` / `#F5F6FA` | **5.33 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--accent-text` di atas `--surface` | `#5651E0` / `#FFFFFF` | **5.75 : 1** | ≥ 4.5 : 1 | **PASS** |
| Teks Putih di atas `--primary` (Tombol CTA) | `#FFFFFF` / `#6B68C6` | **4.75 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--score-text` di atas `--score-bg` (Badge Skor) | `#16171B` / `#E2A63E` | **8.32 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Plan` Soft | `#1B4F72` / `#D9ECFA` | **7.20 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Watching` Soft | `#4E2C5E` / `#EADCF2` | **8.68 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `Completed` Soft | `#17543B` / `#D6F0E4` | **7.37 : 1** | ≥ 4.5 : 1 | **PASS** |
| Status `On-Hold` Soft | `#6E4B16` / `#F7E8C8` | **6.46 : 1** | ≥ 4.5 : 1 | **PASS** |
| `--text-3` di atas `--bg` | `#7A809C` / `#F5F6FA` | **3.60 : 1** | ≥ 4.5 : 1 (teks kecil) | **Perlu Perbaikan** (di Figma `578:18` sudah digelapkan ke `#646A7E` → ~5.1:1) |
| `--text-3` di atas `--surface` | `#7A809C` / `#FFFFFF` | **3.89 : 1** | ≥ 4.5 : 1 (teks kecil) | **Perlu Perbaikan** (`#646A7E` di `#FFFFFF` mencapai ~5.45:1) |
| Teks Putih di atas `--destructive` | `#FFFFFF` / `#EC5D74` | **3.29 : 1** | ≥ 4.5 : 1 (teks kecil) | **Perlu Perbaikan** (gunakan merah lebih gelap untuk teks putih kecil) |

---

## 2. Audit Aksesibilitas Dasar (`MJ-130`)

Pemeriksaan kode sumber komponen di `apps/web/components/` dan rancangan Figma menghasilkan temuan berikut:

| Aspek Aksesibilitas | Lokasi Komponen | Kondisi Aktual Terverifikasi | Status & Rekomendasi |
|---|---|---|---|
| **Label Form & Error** | `apps/web/components/ui/input.jsx`, `login-form.jsx` | `<label htmlFor={inputId}>`, `aria-invalid={error ? "true" : undefined}`, `autoComplete`, serta alert `role="alert"` / `role="status"` (`aria-live="polite"`) sudah terpasang. | **Baik** — Disarankan menambahkan `aria-describedby` agar pesan error di bawah input terbaca otomatis oleh screen reader. |
| **Target Sentuh (`44×44 px`) — Auth & Tombol Utama** | `apps/web/components/ui/button.jsx`, `login-form.jsx` | `Button` default berukuran `h-11` (`44 px`); tautan *"Lupa password?"* dan *"Daftar"* sudah memakai `min-h-11`. | **Lulus (Pass)** |
| **Target Sentuh — Clear Pencarian** | `apps/web/components/ui/SearchInput.jsx` (baris 49–58) | Tombol hapus `X` hanya membungkus ikon `13 px` (`className="absolute right-2.5 top-1/2 -translate-y-1/2"`) tanpa kontainer `h-9 w-9` / `min-h-[44px]`. | **Perlu Perbaikan (Sedang)** — Perluas area klik tombol clear minimal `36×36 px` (`h-9 w-9`) atau `44×44 px` di layar sentuh. |
| **Navigasi Keyboard — Toggle Password** | `apps/web/components/ui/input.jsx` (baris 33–45) | Tombol tampilkan/sembunyikan password memakai `tabIndex={-1}` dan padding `p-1` (`~24×24 px`). | **Perlu Perbaikan (Rendah)** — Hapus `tabIndex={-1}` agar dapat diakses lewat tombol `Tab`, dan perbesar area sentuh tombol. |
| **Aria Label & Landmark** | `apps/web/components/Navbar.js` | Menggunakan `<nav aria-label="Navigasi Utama">`, `aria-label="Ganti tema"`, `aria-label="Menu profil pengguna"`, `aria-expanded`, dan modal logout memakai `role="dialog" aria-modal="true"`. | **Lulus (Pass)** |
| **Preferensi Gerak Berkurang** | `apps/web/app/globals.css` (baris 638–642) | Sudah menyertakan `@media (prefers-reduced-motion: reduce)` untuk menghentikan animasi `.collage-col`. | **Lulus (Pass)** |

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

Daftar berikut merangkum hasil audit UI/UX terhadap implementasi Frontend (`apps/web/` & URL publik) dibandingkan dengan spesifikasi kanvas Figma (`VOMA5k5k3d6oSUpKONJPpF`), mencakup item yang sudah ditutup sejak MVP (`MJ-055`/`MJ-092`) serta temuan Sprint 2 (`MJ-147`–`MJ-184`):

| ID | Sumber Tiket | Halaman / Komponen | Temuan Audit (Desain vs Build Frontend) | Status & Tindak Lanjut ke Frontend |
|---|---|---|---|---|
| **GAP-01** | `MJ-055` / `MJ-092` | `CatalogCard.js` (Metadata) | Implementasi metadata kartu sempat memakai `--text-3` (`#6D7390`, 3.53:1 di kartu). | **Ditutup di MVP** — Frontend menyesuaikan ke token `--text-2` (`#A5AAC0`, 7.14:1) sesuai standar desain. |
| **GAP-02** | `MJ-111` / `MJ-184` | `globals.css` (Light `--text-3`) | Token `--text-3` Light pada implementasi awal (`#7A809C`) hanya 3.60:1 di `#F5F6FA`. | **Acuan UI/UX Diperbarui (`578:18`)** menjadi `#646A7E` (~5.1:1) untuk disinkronkan oleh Frontend ke `globals.css`. |
| **GAP-03** | `MJ-130` / `MJ-184` | `SearchInput.jsx` & `input.jsx` | Implementasi tombol clear `X` pada `SearchInput` dan toggle password pada `Input` belum mengikuti standar target sentuh `44×44 px` (`tabIndex={-1}` pada toggle password). | **Dikirim ke Frontend** — Tambahkan wrapper `h-9 w-9` / `min-h-11` dan hapus `tabIndex={-1}`. |
| **GAP-04** | `MJ-147` / `MJ-184` | Konsistensi Warna Aksen Hero | Setelah Design System Sprint 2 (`578:18`) menetapkan Cyan (`#2BA7D8` / `#17779F`) sebagai aksen utama, tombol `Lihat detail` di Hero sudah mengikuti Cyan namun tombol `+ Tracker` masih tertinggal memakai Periwinkle lama (`#6B68C6`). | **Temuan Konsistensi (`MJ-184`)** — Minta Frontend menyeragamkan token aksen pada pasangan tombol CTA Hero. |
| **GAP-05** | `MJ-165` / `MJ-167` / `MJ-184` | Hero Beranda — **Light Mode** | Pada hasil implementasi Light Mode di URL publik, slide *Boku no Hero Academia* belum memakai scrim/overlay kiri yang cukup sehingga teks gelap bertabrakan dengan gambar latar cerah. | **Temuan URL Publik (`MJ-165`/`MJ-167`)** — Minta Frontend menambahkan gradient overlay pelindung (`from-bg/95 via-bg/75`) pada Hero Light Mode sesuai desain `Shade-Kiri`. |
| **GAP-06** | `MJ-165` / `MJ-167` | Kartu Jelajah (Poster Kosong) | Pada pencarian tertentu (*misal: `shaun the sheep`*), beberapa kartu menampilkan kotak hitam polos alih-alih fallback inisial judul. | **Temuan Kecil (`MJ-167`)** — Minta Frontend memastikan fallback inisial tampil saat URL poster kosong atau gagal dimuat. |
| **GAP-07** | `MJ-165` / `MJ-167` / `MJ-184` | Antrean Pengingat — Mobile | Pada viewport HP (`~432 px`), tab ke-4 `"Semua"` di `Antrean Pengingat` terpotong di tepi kanan (`"Semu"`). | **Temuan Kecil (`MJ-167`)** — Minta Frontend menambahkan `overflow-x-auto` atau penyesuaian padding tab sesuai standar layout mobile `360 px`. |
| **GAP-08** | `MJ-147` / `MJ-184` | Konsistensi Empty State & Spacing | Implementasi Frontend pada Pencarian (*"Tidak Ada Judul yang ditemukan"*), Tracker (*"Belum ada anime di tracker Anda"*), Komentar (*"Belum ada komentar"*), dan Antrean Pengingat (*"Antrean pengingat sedang kosong"*) sudah seragam mengikuti pedoman UI/UX. | **Terverifikasi Patuh Desain** — Spacing dan gaya panel empty state konsisten di seluruh halaman. |

### 4.2 Checklist Verifikasi Tampilan Staging (`MJ-147`) & URL Publik (`MJ-165`, `MJ-167`)

Hasil verifikasi berdasarkan tangkapan layar aktual web pada **29 Desember 2026** (tersimpan di [`./assets/`](./assets/)):

| Area Pemeriksaan | Desktop (`1917px`) | Mobile (`~432px`) | Dark Mode | Light Mode |
|---|:---:|:---:|:---:|:---:|
| **Autentikasi (`/login/`, `/register/`)** — Form, validasi error merah, kekuatan password | `[x]` | `[ ]` | `[x]` | `[ ]` |
| **Beranda (`/home/`)** — Hero slider, Lanjut Tracker, 8 seksi daftar, logo & navbar | `[x]` | `[x]` | `[x]` | `[x]` *(lihat GAP-05)* |
| **Jelajah (`/explore/`)** — Sidebar filter, search hasil & empty state | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Detail (`/detail/`)** — Poster, skor, sinopsis, tombol tracker/pengingat, komentar | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Tracker (`/tracker/`)** — Filter 5 status, tombol `+1`, modal Kelola & empty state | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Profil (`/profile/`)** — Statistik, Ringkasan Anime/Manga, Koleksi Status, Sedang Ditonton | `[x]` | `[x]` | `[x]` | `[ ]` |
| **Pengingat (`/reminders/`)** — Web Push banner, Jadwal Terdekat, Form + pintasan, Antrean | `[x]` | `[x]` *(lihat GAP-07)* | `[x]` | `[ ]` |
| **Footer Global** — Atribusi *"Sumber data katalog: Tenrai API & MyAnimeList"* | `[ ]` *(perlu cek scroll bawah)* | `[ ]` | `[ ]` | `[ ]` |

### Preview Perbandingan Tema & Mobile
![Beranda Dark Mode](./assets/02-beranda-dark-mode.png)
![Beranda Light Mode](./assets/03-beranda-light-mode.png)
![Tampilan Mobile 360px](./assets/08-tampilan-mobile-360px.png)
