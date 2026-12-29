---
title: "Style Guide, Komponen UI, User Flow & Fitur Reminder"
sidebar_position: 2
tags: [ui-ux, style-guide, components, user-flow, reminder, sprint-2]
---

# Style Guide, Komponen UI, User Flow & Desain Reminder — Mojiji AnimeList

* **Tiket yang Ditutup:** `MJ-109` ([#379](https://github.com/aji-banyu/mojiji-animelist/issues/379)), `MJ-110` ([#384](https://github.com/aji-banyu/mojiji-animelist/issues/384)), `MJ-149` ([#387](https://github.com/aji-banyu/mojiji-animelist/issues/387))
* **Role / PIC:** UI/UX Designer (`@massan19` / Ichsan)
* **Tautan Kanvas Figma:**
  * [Alur Utama & Sprint 2 (Node `592:167`)](https://www.figma.com/design/VOMA5k5k3d6oSUpKONJPpF/MOJIJI?node-id=592-167&m=dev)
  * Halaman `Dok UI UX Mojiji` (`node-id=577:2`) & `Style Guide` (`node-id=550:36`)
  * Section 5 Sprint 2: Pengingat, Dialog Izin & Profil (`node-id=652:1034`)
* **Referensi Kode Frontend:** `apps/web/app/globals.css`, `apps/web/store/themeStore.js`, `apps/web/components/Navbar.js`, `apps/web/components/ui/*`

---

## 1. Design System: Palet Warna (Dark Mode & Light Mode)

Sistem warna MOJIJI menggunakan CSS variables pada `apps/web/app/globals.css` (`.dark` / `:root` dan `.light`, dikelola via `useThemeStore` dengan kunci `localStorage` `mojiji_theme`) serta Figma Variables pada halaman `Dok UI UX Mojiji` (`578:18`) dan Section 1 (`592:167`).

![Style Guide dan Design Tokens](./assets/01-style-guide-dan-tokens.png)

### 1.1 Token Warna Permukaan, Teks & Aksen

| Peran Token | Token Kode (`globals.css`) | Dark Mode (Kode) | Light Mode (Kode) | Figma Variable (`Dok UI UX Mojiji` `578:18`) |
|---|---|---|---|---|
| **Latar Utama** | `--bg` / `--background` | `#16171B` | `#F5F6FA` | `Background Utama`: `#16171B` (Dark) / `#F4F5F8` (Light) |
| **Kartu / Panel** | `--surface` / `--card` | `#1E1F24` | `#FFFFFF` | `Surface Card`: `#1E1F24` (Dark) / `#FFFFFF` (Light) |
| **Kontainer Sekunder / Sidebar** | `--surface-2` | `#27292F` | `#EEF0F6` | `Surface Deep`: `#1B1C20` (Dark) / `#F0F1F5` (Light) |
| **Field / Chip / Baris** | `--surface-2-hover` | `#2E313A` | `#E4E7F0` | `Surface Field`: `#28292E` (Dark) / `#E9EBF1` (Light) |
| **Border & Divider** | `--border` / `--input` | `#373A42` | `#DDE0EB` | `Border dan Stroke`: `#373A42` (Dark) / `#D6D9E3` (Light) |
| **Teks Utama** | `--text` / `--foreground` | `#ECEEF6` | `#14162A` | `Text Primary`: `#ECEEF6` (Dark) / `#16171B` (Light) |
| **Teks Lembut (Body)** | — | — | — | `Text Soft`: `#D7D9E1` (Dark) / `#353845` (Light) |
| **Teks Menengah** | — | — | — | `Text Mid`: `#BDC1D2` (Dark) / `#4A4E5F` (Light) |
| **Teks Sekunder / Metadata** | `--text-2` | `#A5AAC0` | `#4B5070` | `Text Secondary`: `#A5AAC0` (Dark) / `#5A6075` (Light) |
| **Teks Redup / Placeholder** | `--text-3` | `#6D7390` | `#7A809C` | `Text Muted`: `#6D7390` (Dark) / `#646A7E` (Light) |
| **Tautan Aksen** | `--accent-text` / `--primary-text` | `#A9A8D9` | `#5651E0` | `Link Aksen`: `#A9A8D9` (Dark) / `#544FB8` (Light) |
| **Aksen Utama (Brand/CTA)** | `--primary` / `--accent` | `#6B68C6` | `#6B68C6` | `#6B68C6` (Section 1 `592:167`) / `Primary Accent`: `#2BA7D8` (Dark) & `#17779F` (Light) di `578:18` & `652:1034` |
| **Aksen Kedua / Destructive** | `--destructive` | `#EC5D74` | `#EC5D74` | `Second Accent`: `#EC5B75` |
| **Badge Skor Rating** | `--score-bg` | `#E2A63E` | `#E2A63E` | `Accent Rating`: `#D69E3C` (Dark) / `#C58A1A` (Light), teks `#1A1200` / `#16171B` |
| **Info Halaman / Pagination** | — | — | — | `Info Biru`: `#8FB4F0` (Dark) / `#2F6FB5` (Light) |

> **Catatan Penyelarasan Token (`#6B68C6` vs `#2BA7D8`):** Implementasi web MVP (`globals.css` dan Figma Section 1 `592:167`) menggunakan **Periwinkle Violet (`#6B68C6`)** sebagai `--primary` / `--accent` utama, sedangkan eksplorasi Sprint 2 (`Dok UI UX Mojiji` `578:18` & Section 5 `652:1034`) memperkenalkan `Aksen Cyan` (`#2BA7D8` Dark / `#17779F` Light) pada profil dan fitur Pengingat. Konsistensi pemakaian token ini dicatat pada [audit-dan-usability-report.md](./audit-dan-usability-report.md).

### 1.2 Token 5 Status Tracker

| Status | Token Kode (`--st-*-badge` / `--st-*-soft` / `--st-*-soft-text`) | Dark Mode (Kode) | Light Mode (Kode) | Figma Variable (`578:18` & `592:167`) |
|---|---|---|---|---|
| **Plan** | `--st-plan-badge` / `soft` / `text` | `#4A7C9B` / `#233E54` / `#BAE2FC` | `#4A7C9B` / `#D9ECFA` / `#1B4F72` | `Status Plan`: `#A9D9F5` (Dark) / `#1F6FA3` (Light); BG: `#26455F` / `#D6EAF8` |
| **Watching / Reading** | `--st-watching-badge` / `soft` / `text` | `#8E639C` / `#3F2C4D` / `#EAD2F7` | `#8E639C` / `#EADCF2` / `#4E2C5E` | `Status Watching`: `#B79AD0` (Dark) / `#7448A0` (Light) |
| **On-Hold** | `--st-hold-badge` / `soft` / `text` | `#A37B3E` / `#45361E` / `#F5DC93` | `#A37B3E` / `#F7E8C8` / `#6E4B16` | `Status On-Hold`: `#C9A45C` (Dark) / `#8A6A14` (Light) |
| **Completed** | `--st-done-badge` / `soft` / `text` | `#47876B` / `#1E4033` / `#A3EBC9` | `#47876B` / `#D6F0E4` / `#17543B` | `Status Completed`: `#6FB28F` (Dark) / `#2D7A52` (Light) |
| **Dropped** | `--st-drop` (`--destructive`) | `#EC5D74` | `#E03E58` | `Second Accent`: `#EC5B75` |

### 1.3 Warna Statis (Tetap di Kedua Tema)
* **Logo Icon (`MJ`):** `#FF4342`
* **Chip Aktif `All` (Tracker):** `#8B6AA6` / `#8D629C`
* **Badge Status Poster:** `Plan to Watch` `#2B7A6B` (`85%` opacity `#2B7A6BD9`), `Completed` `#2F8F4E` (`85%` opacity `#2F8F4ED9`)
* **Teks di atas Badge Rating:** `#1A1200` (Figma) / `#16171B` (`--score-text`)
* **Backdrop Overlay Modal:** `rgba(0, 0, 0, 0.60–0.70)`

---

## 2. Tipografi, Spasi, Radius & Grid

### 2.1 Skala Tipografi (`Dok UI UX Mojiji` `578:244`)

Tiga keluarga huruf yang digunakan: **`Bricolage Grotesque`** (heading & label aksi), **`Plus Jakarta Sans`** (teks isi & metadata), dan **`JetBrains Mono`** / monospace sistem (angka progres).

| Nama Style | Font Family | Bobot | Ukuran / Line Height | Contoh Penggunaan |
|---|---|---|---|---|
| `Display/Hero` | `Bricolage Grotesque` | ExtraBold (800) | `40 / 48 px` | Judul anime pada Hero Beranda |
| `Heading/H1 Detail` | `Bricolage Grotesque` | ExtraBold (800) | `30 / 38 px` | Judul utama halaman Detail |
| `Heading/H1 Halaman` | `Bricolage Grotesque` | ExtraBold (800) | `26 / 34 px` | Judul halaman (`Jelajah Katalog`, `Koleksi Tracker`, `Pengingat`) |
| `Heading/H2 Bagian` | `Bricolage Grotesque` | Bold (700) | `20 / 28 px` | Judul seksi di Beranda (`Sedang Tayang`, `Top Rated`, `Baru Diperbarui`) |
| `Heading/H3 Kartu` | `Bricolage Grotesque` | Bold (700) | `17 / 24 px` | Judul kartu konten (`Characters & Voice Actors`, `Staff`) |
| `Heading/H4 Sub` | `Bricolage Grotesque` | Bold (700) | `15 / 22 px` | Sub-judul (`Alternative Titles`, `Koleksi Status`) |
| `Body/Large` | `Plus Jakarta Sans` | Regular (400) | `15 / 24 px` | Sinopsis hero & paragraf pembuka |
| `Body/Regular` | `Plus Jakarta Sans` | Regular (400) | `14 / 22 px` | Sinopsis detail & teks isi umum |
| `Body/Strong` | `Plus Jakarta Sans` | SemiBold (600) | `14 / 22 px` | Label tombol (`Tambah ke Tracker`) & penekanan |
| `Body/Small` | `Plus Jakarta Sans` | Medium (500) | `13 / 20 px` | Chip, tab, badge, deskripsi sekunder |
| `Caption/Regular` | `Plus Jakarta Sans` | Regular (400) | `12 / 18 px` | Keterangan hasil (`Menampilkan 30 judul`) |
| `Caption/Kecil` | `Plus Jakarta Sans` | Regular (400) | `11 / 16 px` | Metadata kartu (`25 Eps · 2013`) |
| `Label/Overline` | `Plus Jakarta Sans` | Bold (700) | `12 / 16 px` (`+0.8` tracking) | Label seksi sidebar (`FILTER KATALOG`) |
| `Mono/Data` | `JetBrains Mono` | Bold (700) | `12 / 16 px` | Angka progres episode/chapter (`Ep 220 / 220`) |

### 2.2 Skala Spasi, Radius & Layout Grid (`578:335`, `580:2`)
* **Skala Spasi (kelipatan 4 px):** `4 px` (ikon–teks), `8 px` (antar chip), `12 px` (antar tombol), `16 px` (antar kartu & padding kartu), `20 px` (padding panel), `24 px` (antar bagian kecil), `32 px` (antar seksi besar), `48 px` (margin besar).
* **Skala Radius:** `6 px` (badge rating), `8 px` (chip kecil / input `rounded-lg`), `10 px` (tombol kecil / `--radius: 0.625rem`), `12 px` (kartu poster & tombol standar `rounded-xl`), `14 px` (kolom cari & panel kecil), `16 px` (kartu konten), `20 px` (panel filter), `24 px` (modal pop-up), `9999 px` (pill switch & tab navigasi).
* **Grid & Kontainer:**
  * **Desktop (`1440 px` Figma / `max-w-7xl` `1280 px` kode):** Kontainer utama `1216 px`, 12 kolom, gutter `16 px`, margin samping `112 px` (`580:2`).
  * **Jelajah:** Sidebar kiri tetap `285 px`, area konten `1091 px` (`margin-left: 32 px`), grid 6 kolom × `168 px` (Figma) / 4–5 kolom responsif (kode).
  * **Detail:** Banner atas `128 px`, 2 kolom di bawahnya (kiri `386 px` info, kanan `802 px` trailer/karakter/staf/tema, jarak `28 px`).
  * **Tracker:** Kontainer `1300 px` (Figma) / `max-w-7xl` (kode), kartu poster `226 px`.
  * **Mobile (`360 px`):** Padding `16 px`, 1–2 kolom kartu, bottom navigation bar tetap (`Beranda`, `Jelajah`, `Tracker`, `Cari`/`Profil`).

---

## 3. Katalog Komponen UI (`580:135` & `apps/web/components/`)

| Komponen | Lokasi Kode / Node Figma | Varian & State Utama |
|---|---|---|
| **Navbar** | `apps/web/components/Navbar.js` / `561:150`, `665:496` | Tinggi `65 px` (`h-16`), 2 mode: *Belum Login* (`Logo`, `Nav-Menu` pil `Beranda/Jelajah/Tracker`, `Search` shortcut `/`, `Theme-Button`, `Btn-Masuk`) dan *Sudah Login* (`Btn-Pengingat`, `Btn-Profil` / avatar inisial dengan dropdown `Profil Saya`, `Tracker Saya`, `Keluar` + modal konfirmasi). Di Mobile (`< 768 px`) tampil *Bottom Tab Bar*. |
| **Button** | `apps/web/components/ui/button.jsx` | 5 varian (`primary`, `secondary`, `outline`, `surface`, `ghost`), 6 ukuran (`sm` 36px, `md` 40px, `default` 44px, `lg` 48px, `icon` 36×36, `iconMd` 40×40), state `loading` + micro-interaction `active:scale-[0.98]`. |
| **Input & SearchInput** | `components/ui/input.jsx`, `SearchInput.jsx` | Label terhubung (`htmlFor`), dukungan toggle show/hide password, pesan error `role="alert"`, kolom pencarian dengan ikon `Search` & tombol clear `X` (debounce 400 ms). |
| **SegmentedSwitch** | `components/ui/SegmentedSwitch.jsx` | Kontainer pill kapsul dengan highlight geser aktif (`Semua` / `Anime` / `Manga`). |
| **CatalogCard** | `components/CatalogCard.js` | Rasio poster `3:4`, fallback inisial judul, `RatingBadge` (`★ 8,6`), badge tipe (`TV`/`Manga`), judul, metadata episode/tahun & views. |
| **TrackerCards & Modal Kelola** | `components/tracker/TrackerCards.jsx`, `TrackerEditModal.js` / `460:3022` | Badge status berwarna semantik, progress bar (`Mono/Data`), tombol cepat `+1` (Optimistic UI + rollback), tombol `Kelola`, `Detail`, `Hapus`. Pop-up kelola (`576 px`) memiliki preset status + tombol cepat `+1 Episode`, `+5`, `+10`, `Selesai`. |
| **Footer · Situs** | `683:283` | 3 kolom tautan (`Navigasi`, `Genre Populer`, `Katalog`), deskripsi brand, copyright `© 2026 Mojiji`, dan kredit sumber data (`Tenrai API & MyAnimeList`). |

---

## 4. Handoff Sprint 2 & User Flow Lengkap (`MJ-109` & `MJ-149`)

### 4.1 Rincian Handoff Desain Sprint 2 ke Frontend (`MJ-109`)

1. **Toggle Tema Terang & Gelap (US-011):**
   * Tombol ikon Bulan/Matahari pada `Navbar` mengubah kelas `.dark` / `.light` pada elemen `<html>` secara instan (`themeStore.js`) dan menyimpan preferensi ke `localStorage` (`mojiji_theme`).
   * Seluruh token permukaan (`--bg`, `--surface`, `--surface-2`, `--border`) dan teks (`--text`, `--text-2`, `--text-3`) otomatis beradaptasi tanpa reload halaman.
2. **Halaman Profil Pengguna (US-010 — Figma `716:705` / `470:3078`):**
   * **Header Profil:** Banner gradient (`#3C4E8F → #6E5B7E → #16171B`), Avatar `108 × 108 px` dengan tombol ubah foto (`26 × 26 px` cyan), `Username`, informasi `Bergabung <Bulan Tahun>`, serta tombol aksi `Pengingat` dan `Edit Profil`.
   * **Tab Navigasi Profil:** `Statistik` (aktif dengan garis bawah aksen), `Koleksi`, `Aktivitas`, `Komentar`.
   * **Kartu Statistik & Koleksi Status:** 5 kartu metrik (`TOTAL ANIME`, `TOTAL MANGA`, `TOTAL ANIME & MANGA`, `TOTAL EPISODE`, `TOTAL CHAPTER`), panel `Sedang Ditonton & Dibaca` (lengkap dengan empty state), dan kartu `Koleksi Status` dengan indikator warna titik untuk 6 status (`Plan`, `Watching (Anime)`, `Reading (Manga)`, `On Hold`, `Dropped`, `Completed`).
   * *Catatan Implementasi Lokal:* Di branch `docs/MJ-109-handoff-sprint-2`, file `apps/web/app/profile/page.js` masih berupa halaman placeholder MVP; desain final Figma `716:705` menjadi rujukan penuh implementasi halaman profil Sprint 2.
3. **Seksi Komentar di Halaman Detail (US-005):**
   * Ditempatkan di bawah daftar Karakter & Staf pada `/detail/` (`docs/architecture/ac-sprint-2-frontend.md`).
   * Memuat total jumlah komentar, formulir textarea (batas 3–500 karakter + tombol `Kirim Komentar` yang nonaktif saat kosong), daftar kartu komentar (avatar inisial, username, stempel waktu relatif bahasa Indonesia, isi komentar), banner ajakan login bagi tamu, dan empty state ramah saat komentar kosong.

### 4.2 Diagram Alur Pengguna Lengkap (MVP + Sprint 2)

```mermaid
flowchart TD
    Start(["Pengunjung Buka MOJIJI"]) --> CheckAuth{"Sesi Login Aktif?"}
    CheckAuth -- Belum --> AuthFlow["Login / Register (/login, /register)"]
    AuthFlow --> HomePage["Beranda (/home/)"]
    CheckAuth -- Sudah --> HomePage

    HomePage --> ToggleTheme["Toggle Tema Gelap / Terang (Navbar)"]
    HomePage --> ExplorePage["Jelajah & Filter Katalog (/explore/)"]
    ExplorePage --> DetailPage["Halaman Detail (/detail/?type=&id=)"]

    DetailPage --> AddTracker["Tambah ke Tracker (5 Status)"]
    DetailPage --> CommentSec["Baca / Kirim Komentar (US-005)"]
    AddTracker --> TrackerPage["Dashboard Tracker (/tracker/)"]
    TrackerPage --> QuickInc["Tombol Cepat +1 (Optimistic UI) / Modal Kelola"]

    HomePage --> ProfilePage["Halaman Profil (/profile/)"]
    ProfilePage --> ReminderPage["Halaman Pengingat / Reminder (US-006)"]
    DetailPage --> ReminderPage
    ReminderPage --> NotifPerm{"Cek Izin Notifikasi Browser"}
    NotifPerm -- "Belum Diminta" --> PreDialog["Dialog Penjelasan MOJIJI -> Prompt Browser"]
    NotifPerm -- "Diblokir (denied)" --> BlockedBanner["Banner Merah + Petunjuk Pengaturan Situs (Simpan Nonaktif)"]
    NotifPerm -- "Diizinkan (granted)" --> SaveReminder["Form Judul, Tanggal, Jam -> Simpan & Daftar Pengingat"]
```

---

## 5. Spesifikasi Desain Fitur Reminder / Pengingat (`MJ-110` — Figma Section 5 `652:1034`)

Fitur pengingat (US-006) dirancang lengkap pada Section 5 Figma (`node-id=652:1034`) untuk desktop (`1440 px`) dan mobile (`360 px`) serta kompatibel dengan kontrak API `docs/api/notification.md`.

![Fitur Reminder dan Alur Izin Notifikasi](./assets/07-fitur-reminder-dan-izin.png)

### 5.1 Komponen Halaman Pengingat (Figma `652:167` & Implementasi Web `Pengingat Jadwal`)

![Fitur Reminder dan Alur Izin Notifikasi](./assets/07-fitur-reminder-dan-izin.png)

1. **Header Halaman:**
   * **Figma (`652:167`):** Judul **Pengingat**, subjudul *"Atur waktu sendiri. Notifikasi akan muncul di browser pada waktu yang kamu pilih."*
   * **Web Live:** Judul **Pengingat Jadwal**, subjudul *"Atur jadwal notifikasi pribadi untuk anime dan manga di koleksimu agar episode dan chapter terbaru tidak terlewat."* dilengkapi tombol cepat **`Aktifkan Web Push`** dan tautan kembali `← Kembali ke Tracker`.
2. **Banner Status Izin Notifikasi (3 State):**
   * **State 1 — Belum Mengaktifkan (`652:294` & Web Live):** Banner netral bertuliskan *"Aktifkan notifikasi peramban untuk perangkat ini — Izin notifikasi diperlukan agar pengingat muncul tepat waktu meskipun tab Mojiji sedang ditutup"* (Figma: *"Aktifkan notifikasi agar pengingat bisa muncul"*) disertai tombol CTA **`Aktifkan Notifikasi`**.
   * **State 2 — Izin Aktif (`652:167`):** Banner status hijau (`Status Completed` `#6FB28F`) bertuliskan **"Notifikasi browser aktif"** — *"Pengingat akan muncul pada waktu yang kamu pilih."*
   * **State 3 — Izin Diblokir (`652:384`):** Banner peringatan merah (`Second Accent` `#EC5B75`) bertuliskan **"Notifikasi diblokir di browser"** — *"Buka pengaturan situs, pilih Notifikasi, ubah ke Izinkan, lalu muat ulang halaman ini."* dilengkapi tautan/tombol **`Lihat caranya`**. Pada kondisi ini, tombol `Simpan pengingat` dinonaktifkan disertai pesan bantuan *"Aktifkan notifikasi dulu untuk menyimpan pengingat"*, dan item pengingat yang ada menampilkan keterangan *"Tidak akan muncul sebagai notifikasi"*.
3. **Kartu Ringkasan & Form `Jadwalkan Pengingat` (`Buat pengingat`):**
   * **Ringkasan Status (Web Live):** Kartu `Jadwal Terdekat` serta 3 metrik antrean (`Menunggu`, `Terkirim`, `Gagal`).
   * **Field `Judul dari Tracker`:** Pemilih dropdown judul dari koleksi tracker pengguna (menampilkan preview poster, judul, tipe & status saat ini, misal: `[Manga] One Punch-Man · Completed`).
   * **Field `Tanggal` & `Jam`:** Input tanggal (`DD/MM/YYYY`), jam lokal (`HH:MM`, WIB UTC+7), serta tombol **Pintasan Waktu Cepat** di web live (`+15 mnt`, `+1 jam`, `Malam ini 20:00`, `Besok 19:00`).
   * **Field `Catatan (opsional)`:** Textarea hingga 250 karakter (`0/250`).
   * **Tombol Aksi:** **`+ Simpan Pengingat`** (aktif saat izin `granted` dan waktu valid di masa depan; nonaktif saat izin `denied` / belum aktif).
4. **Panel `Antrean Pengingat` (`Pengingat saya`):**
   * Header memuat judul & tombol refresh; Figma menampilkan hitungan total (`Pengingat saya (4)`).
   * **Tab Filter:** `Menunggu`, `Terkirim`, `Gagal`, `Semua` (di Figma: `Semua`, `Terjadwal`, `Terkirim`).
   * **Empty State & Item Pengingat:** Ketika kosong menampilkan *"Antrean pengingat sedang kosong — Jadwalkan anime atau manga dari koleksi tracker di formulir samping agar notifikasi dikirim tepat waktu."* Ketika terisi menampilkan judul, waktu jadwal (`Sab, 14 Nov 2026 · 20:00`), status, serta tombol batal/hapus.

### 5.2 Alur Izin Notifikasi 4 Langkah & Dialog Pre-Permission (`652:779`, `652:764`)

1. **Pemicu:** Pengguna menekan tombol *"Aktifkan notifikasi"* pada banner halaman Pengingat atau saat menyimpan pengingat pertama.
2. **Dialog Penjelasan MOJIJI (`652:764`, modal `480 px`):**
   * Ikon lonceng bulat (`64 × 64 px`), judul **"Aktifkan notifikasi?"**.
   * Penjelasan: *"MOJIJI hanya mengirim notifikasi untuk pengingat yang kamu buat sendiri. Kamu bisa mematikannya kapan saja lewat pengaturan browser."*
   * Tombol: **`Nanti saja`** (`outline`) dan **`Izinkan notifikasi`** (aksi utama) + catatan kecil *"Setelah ini browser akan menampilkan permintaan izin bawaan."*
3. **Prompt Bawaan Browser:** Memanggil `Notification.requestPermission()` (*Izinkan* atau *Blokir*).
4. **Hasil:** Jika diizinkan, banner berubah hijau (*"Notifikasi browser aktif"*) dan Web Push subscription dikirim ke `POST /api/notifications/subscriptions`; jika diblokir, banner merah tampil dengan panduan membuka pengaturan situs.

### 5.3 Preview Notifikasi Browser (`652:804`) & Layout Mobile (`652:825`)
* **Kartu Preview Notifikasi Browser (`380 px`):** Ikon logo merah `MJ` (`#FF4342`), header `MOJIJI` + jam (`20:00`), judul pesan (*"Waktunya lanjut nonton"* / *"Waktunya lanjut baca"*), dan subteks judul + progres terakhir (*"Shingeki no Kyojin · terakhir di Ep 4"* / *"Berserk · terakhir di Ch 102"*).
* **Layout Mobile (`360 × 1110 px`, `652:825`):** Susunan satu kolom vertikal — banner izin di atas, form `Buat pengingat` di tengah, daftar `Pengingat saya` di bawah, dan *Bottom Navigation Bar* (`Beranda`, `Jelajah`, `Tracker`, `Profil`) menempel di bawah layar.
