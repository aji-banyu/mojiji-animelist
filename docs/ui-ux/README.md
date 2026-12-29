---
title: "Arsip Desain UI/UX Final — Mojiji AnimeList"
sidebar_position: 1
tags: [ui-ux, figma, design-system, documentation, mojiji]
---

# Arsip Dokumentasi & Desain UI/UX Final — Mojiji AnimeList

Direktori `docs/ui-ux/` merupakan pusat dokumentasi resmi (*Single Source of Truth*) untuk desain antarmuka, pengalaman pengguna, pedoman visual (*Design System*), hasil audit kualitas, serta materi presentasi akhir proyek **Mojiji AnimeList (v1.2.0)**.

Dokumen ini melengkapi arsip Sprint 1 yang telah ada sekaligus menjadi penutup seluruh rangkaian tiket `role:uiux` pada Sprint 2 (`MJ-109` hingga `MJ-202`).

---

## 1. Tautan Kanvas Desain Figma Resmi

* **Berkas Utama Figma:** [MOJIJI — Design & Prototype](https://www.figma.com/design/VOMA5k5k3d6oSUpKONJPpF/MOJIJI?node-id=592-167&m=dev)
* **Halaman & Section Utama di Dalam Berkas (`VOMA5k5k3d6oSUpKONJPpF`):**
  * **Section 1 — Alur Utama (`node-id=592:167`):** `Home Page`, `Jelajah Page` (Halaman 1–3), `Tracker Page`, `Detail page`, `profile-page 1`
  * **Section 2 — Autentikasi (`node-id=592:168`):** `01-masuk-dark 1`, `04-daftar-dark 1`
  * **Section 3 — Pop-up & Overlay (`node-id=592:169`):** `mojiji-popup-kelola 1`, `popup-profile`, `popup-logout`, `popup-search`, `mojiji-filter-format`, `mojiji-dropdown-sort`
  * **Section 4 — Komponen (`node-id=592:170`):** `Navbar` (varian belum login & sudah login), `Theme Toggle`, `mojiji-pagination`, `Footer · Situs`
  * **Section 5 — Sprint 2 (`node-id=652:1034`):** Desain fitur **Pengingat / Reminder** (`Minggu 9 · Pengingat`, `Kosong`, `Izin diblokir`, `Tersimpan`, `Mobile 360px`, `Dialog Izin Notifikasi`, `Notifikasi Browser Preview`, `Alur Izin Notifikasi`) & **Profil** (`Minggu 9 · Profil`)
  * **Halaman `Dok UI UX Mojiji` (`node-id=577:2`) & `Style Guide` (`node-id=550:36`):** Dokumentasi visual token Dark & Light Mode, tipografi, spasi & radius, layout/grid, dan katalog komponen
  * **Halaman `Wireframe` (`node-id=603:167`):** [Wireframe & Eksplorasi Awal](https://www.figma.com/design/VOMA5k5k3d6oSUpKONJPpF/MOJIJI?node-id=603-167)
* **URL Publik Aplikasi:**
  * Production: [https://mojiji.web.id](https://mojiji.web.id)
  * Staging: [https://staging.mojiji.web.id](https://staging.mojiji.web.id)
* **PIC & Kolaborator:**
  * **PIC UI/UX:** Ichsan (`@massan19`)
  * **Kolaborator:** Andika (`@andika-as` / Frontend), Syafii (Backend), Ryan (`@Muhammad-RYAN-Alfauzi` / DBA), Nadia (`@nadiapatricia101` / QA), Aji (`@aji-banyu` / DevOps)

---

## 2. Daftar Dokumen di `docs/ui-ux/`

### 2.1 Dokumen Konsolidasi Final (Sprint 2 & Penutupan)

| Dokumen | Tiket Terkait | Cakupan Utama |
|---|---|---|
| [README.md](./README.md) | `MJ-166`, `MJ-202` | Indeks arsip desain final, pemetaan 16 tiket UI/UX, ringkasan kontribusi, dan galeri aset visual. |
| [style-guide-dan-komponen.md](./style-guide-dan-komponen.md) | `MJ-109`, `MJ-110`, `MJ-149` | Design System (Light/Dark Mode), tipografi, grid, katalog komponen, User Flow lengkap, dan spesifikasi fitur Reminder. |
| [audit-dan-usability-report.md](./audit-dan-usability-report.md) | `MJ-111`, `MJ-128`, `MJ-129`, `MJ-130`, `MJ-147`, `MJ-148`, `MJ-165`, `MJ-167`, `MJ-184` | Audit kontras WCAG 2.1 (Dark/Light), cek aksesibilitas dasar, rencana & temuan usability testing (3–5 pengguna), review RC Staging, dan pengecekan URL publik. |
| [materi-presentasi-akhir.md](./materi-presentasi-akhir.md) | `MJ-185`, `MJ-201` | Naskah lengkap 10 slide presentasi UAS, pembagian pembicara, skrip live demo MOJIJI, plus dek interaktif [slide-presentasi-akhir.html](./slide-presentasi-akhir.html). |

### 2.2 Arsip Dokumen Sprint 1 (MVP) — Dipertahankan

| Dokumen | Tiket | Deskripsi |
|---|---|---|
| [style-guide.md](./style-guide.md) | `MJ-001` | Pedoman visual awal Sprint 1 (palet dasar, status tracker, tipografi, grid). |
| [user-flow-mvp.md](./user-flow-mvp.md) | `MJ-002` | Diagram alur pengguna inti MVP dan penanganan *failure paths*. |
| [design-tokens.md](./design-tokens.md) | `MJ-019` | Spesifikasi token CSS awal & penyelarasan Shadcn UI. |
| [handoff-mvp.md](./handoff-mvp.md) | `MJ-038` | Lembar protokol serah terima desain MVP ke Frontend. |
| [review-implementasi-ui.md](./review-implementasi-ui.md) | `MJ-055` | Audit Design QA implementasi Next.js vs Figma tahap MVP. |
| [polishing-ui-mvp.md](./polishing-ui-mvp.md) | `MJ-092` | Checklist polishing visual & audit responsivitas 360 px / 1280 px menjelang UTS. |

---

## 3. Matriks Pemetaan Lengkap 16 Tiket `role:uiux` (Sprint 2 — Penutupan)

| No | GitHub Issue | ID Tiket | Judul Tiket | Dokumen / Artefak Penutup |
|---:|:---:|:---:|---|---|
| 1 | [#379](https://github.com/aji-banyu/mojiji-animelist/issues/379) | `MJ-109` | Handoff dan Review Desain Sprint 2 Bersama Frontend | [style-guide-dan-komponen.md](./style-guide-dan-komponen.md) (Bagian Komentar, Profil, Toggle Tema & Handoff) |
| 2 | [#384](https://github.com/aji-banyu/mojiji-animelist/issues/384) | `MJ-110` | Desain Reminder: Form Waktu, Daftar, Izin Notifikasi | [style-guide-dan-komponen.md](./style-guide-dan-komponen.md) (Bagian Spesifikasi Fitur Reminder) + Figma Section 5 (`652:1034`) |
| 3 | [#380](https://github.com/aji-banyu/mojiji-animelist/issues/380) | `MJ-111` | Audit Kontras Tema Terang dan Gelap di Halaman MVP | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Bagian Audit Kontras WCAG 2.1) |
| 4 | [#381](https://github.com/aji-banyu/mojiji-animelist/issues/381) | `MJ-128` | Uji Kegunaan Sederhana dengan 3-5 Pengguna | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Bagian Uji Kegunaan 3–5 Pengguna) |
| 5 | [#382](https://github.com/aji-banyu/mojiji-animelist/issues/382) | `MJ-129` | Perbaikan UI dari Uji Kegunaan dan QA | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Log Perbaikan Uji Kegunaan & QA) |
| 6 | [#383](https://github.com/aji-banyu/mojiji-animelist/issues/383) | `MJ-130` | Cek Aksesibilitas Dasar | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Bagian Audit Aksesibilitas Dasar) |
| 7 | [#385](https://github.com/aji-banyu/mojiji-animelist/issues/385) | `MJ-147` | Review UI Release Candidate di Staging | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Bagian Review Release Candidate di Staging) |
| 8 | [#386](https://github.com/aji-banyu/mojiji-animelist/issues/386) | `MJ-148` | Perbaikan UI Hasil Review RC | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Log Perbaikan Review RC) |
| 9 | [#387](https://github.com/aji-banyu/mojiji-animelist/issues/387) | `MJ-149` | Dokumentasi Desain: Style Guide, Komponen, User Flow | [style-guide-dan-komponen.md](./style-guide-dan-komponen.md) |
| 10 | [#388](https://github.com/aji-banyu/mojiji-animelist/issues/388) | `MJ-165` | Cek Tampilan di URL Publik | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Bagian Pengecekan URL Publik `mojiji.web.id`) |
| 11 | [#389](https://github.com/aji-banyu/mojiji-animelist/issues/389) | `MJ-166` | Siapkan Aset Demo dan README | [README.md](./README.md) & direktori [`./assets/`](./assets/) |
| 12 | [#390](https://github.com/aji-banyu/mojiji-animelist/issues/390) | `MJ-167` | Perbaikan UI Kecil dari Pengecekan URL Publik | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Log Perbaikan Kecil URL Publik) |
| 13 | [#499](https://github.com/aji-banyu/mojiji-animelist/issues/499) | `MJ-184` | Perbaikan UI Final dan Konsistensi | [audit-dan-usability-report.md](./audit-dan-usability-report.md) (Audit Konsistensi Tema, Spacing & Empty State) |
| 14 | [#500](https://github.com/aji-banyu/mojiji-animelist/issues/500) | `MJ-185` | Finalkan Aset Desain dan Materi Presentasi | [materi-presentasi-akhir.md](./materi-presentasi-akhir.md) & [`./assets/`](./assets/) |
| 15 | [#501](https://github.com/aji-banyu/mojiji-animelist/issues/501) | `MJ-201` | Materi Presentasi Akhir dan Latihan Demo | [materi-presentasi-akhir.md](./materi-presentasi-akhir.md) |
| 16 | [#502](https://github.com/aji-banyu/mojiji-animelist/issues/502) | `MJ-202` | Arsip Desain Final dan Ringkasan Kontribusi | [README.md](./README.md) |

---

## 4. Ringkasan Kontribusi UI/UX (Sprint 1 & Sprint 2)

1. **Perancangan Sistem Desain & Figma (`MJ-001`, `MJ-019`, `MJ-149`):**
   * Membangun kanvas terstruktur mulai dari Wireframe (`603:167`), Alur Utama Hi-Fi (`592:167`), Autentikasi (`592:168`), Pop-up & Overlay (`592:169`), Komponen Modular (`592:170`), hingga halaman dokumentasi `Dok UI UX Mojiji` (`577:2`) dan `Style Guide` (`550:36`).
   * Mendefinisikan token semantik Dark & Light Mode (terkalibrasi WCAG 2.1 AA dengan primer `#17789c`), tipografi (`Outfit` & `Plus Jakarta Sans` + `tabular-nums`), skala spasi kelipatan 4 px, dan grid desktop `1216–1280 px` serta mobile `360 px`.
2. **Perancangan Fitur Inti & Sprint 2 (`MJ-002`, `MJ-038`, `MJ-109`, `MJ-110`):**
   * Merancang alur pengguna inti (*Register → Login → Beranda/Jelajah → Detail → Tracker +1*) beserta *failure paths*.
   * Menyusun desain & handoff fitur Sprint 2: **Halaman Profil** (`716:705`, 3 tab `Statistik`/`Aktivitas`/`Komentar`), **Toggle Tema Terang/Gelap**, **Komentar**, serta desain lengkap **Pengingat / Reminder** (`/reminder/`, `652:1034`) untuk desktop, mobile `360 px`, dialog pre-permission, status aktif, dan status izin diblokir.
3. **Jaminan Kualitas Desain, Kontras & Aksesibilitas (`MJ-055`, `MJ-092`, `MJ-111`, `MJ-128`, `MJ-129`, `MJ-130`, `MJ-147`, `MJ-148`, `MJ-165`, `MJ-167`, `MJ-184`):**
   * Menghitung rasio kontras WCAG 2.1 untuk seluruh pasangan warna Dark & Light Mode pada kode `apps/web/app/globals.css` `v1.2.0` hingga seluruh pasangan teks utama, `--text-3`, `--destructive`, dan 5 badge status lolos batas ≥ 4.80:1.
   * Mengidentifikasi catatan aksesibilitas & konsistensi lanjutan (seperti touch target tombol clear di `SearchInput.jsx`, tombol show/hide password `tabIndex={-1}` di `input.jsx`, fallback poster kosong, serta pembungkus tab `/reminder/` di mobile sempit).
4. **Aset Demo & Materi Presentasi Akhir (`MJ-166`, `MJ-185`, `MJ-201`, `MJ-202`):**
   * Menyusun struktur slide presentasi UAS, skrip demo interaktif end-to-end, serta daftar aset gambar di `./assets/`.

---

## 5. Galeri Preview Aset Visual (`./assets/`)

Seluruh tangkapan layar (*screenshot*) dan ekspor Figma final disimpan di direktori [`docs/ui-ux/assets/`](./assets/) dengan penamaan baku berikut:

| No | Nama File di `./assets/` | Deskripsi Visual |
|---:|---|---|
| 1 | `01-style-guide-dan-tokens.png` | Style Guide Figma (palet warna Dark & Light Mode, tipografi, radius, komponen) |
| 2 | `02-beranda-dark-mode.png` | Halaman Beranda (`/home/`) dalam **Dark Mode** |
| 3 | `03-beranda-light-mode.png` | Halaman Beranda (`/home/`) dalam **Light Mode** |
| 4 | `04-jelajah-dan-filter.png` | Halaman Jelajah Katalog (`/explore/`) lengkap dengan sidebar filter & pagination |
| 5 | `05-detail-dan-komentar.png` | Halaman Detail Judul (`/detail/`) termasuk metadata, trailer/karakter, dan komentar |
| 6 | `06-tracker-dan-modal-kelola.png` | Halaman Dashboard Tracker (`/tracker/`) dengan tombol `+1` & modal kelola status |
| 7 | `07-fitur-reminder-dan-izin.png` | Desain Fitur Reminder (`MJ-110`: form waktu, daftar pengingat, dialog & status izin) |
| 8 | `08-tampilan-mobile-360px.png` | Tampilan responsif Mobile (`360 px`) dengan bottom navigation bar |

### Preview Gambar

> *Catatan: Pastikan seluruh berkas PNG di bawah telah diekspor/disimpan ke folder `docs/ui-ux/assets/` agar tampil penuh di GitHub/Docusaurus.*

#### Style Guide & Design System
![Style Guide & Design Tokens](./assets/01-style-guide-dan-tokens.png)

#### Beranda — Dark Mode vs Light Mode
![Beranda Dark Mode](./assets/02-beranda-dark-mode.png)
![Beranda Light Mode](./assets/03-beranda-light-mode.png)

#### Jelajah, Detail, Tracker & Reminder
![Jelajah dan Filter Katalog](./assets/04-jelajah-dan-filter.png)
![Detail Judul dan Komentar](./assets/05-detail-dan-komentar.png)
![Dashboard Tracker dan Modal Kelola](./assets/06-tracker-dan-modal-kelola.png)
![Fitur Reminder dan Alur Izin Notifikasi](./assets/07-fitur-reminder-dan-izin.png)

#### Tampilan Mobile (360 px)
![Tampilan Mobile 360px](./assets/08-tampilan-mobile-360px.png)
