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
* **Referensi Kode Frontend (`v1.2.0`):** `apps/web/app/globals.css`, `apps/web/app/layout.js`, `apps/web/store/themeStore.js`, `apps/web/components/Navbar.js`, `apps/web/components/ui/*`

---

## 1. Design System: Palet Warna (Dark Mode & Light Mode)

Sistem warna MOJIJI `v1.2.0` menggunakan CSS variables pada `apps/web/app/globals.css` (kelas `:root` untuk Light Mode dan `.dark` untuk Dark Mode — dikelola lewat `useThemeStore` dengan kunci `localStorage` `mojiji_theme`) yang telah dikalibrasi hingga lolos standar kontras **WCAG 2.1 AA** dari acuan Figma `Dok UI UX Mojiji` (`578:18`).

![Style Guide dan Design Tokens](./assets/01-style-guide-dan-tokens.png)

### 1.1 Token Warna Permukaan, Teks & Aksen (`apps/web/app/globals.css`)

| Peran Token | Token Kode (`globals.css`) | Dark Mode (`.dark`) | Light Mode (`:root`) | Catatan Peran & Acuan Figma |
|---|---|---|---|---|
| **Latar Utama** | `--bg` / `--background` | `#16171b` | `#f2f7fa` | Latar kanvas utama (`578:18` terkalibrasi WCAG AA) |
| **Kartu / Panel** | `--surface` / `--card` | `#1c1d22` | `#f8fbfd` | Kartu katalog, panel tracker, form pengingat, modal |
| **Kontainer Sekunder / Chip** | `--surface-2` | `#25262c` | `#e6edf2` | Sidebar field, badge tag metadata, skeleton loader |
| **Border & Input** | `--border` / `--input` | `rgba(212, 228, 237, 0.10)` | `#d4e0e7` | Garis pemisah kartu, kontainer input, divider tabel |
| **Teks Utama** | `--text` / `--foreground` | `#d4e4ed` | `#16242c` | Judul halaman, judul kartu, body text utama |
| **Teks Sekunder / Metadata** | `--text-2` | `#8fa5b2` | `#475c69` | Sinopsis, label metadata, deskripsi seksi |
| **Teks Redup / Placeholder** | `--text-3` | `#788e9b` | `#5a6f7d` | Label overline kecil, placeholder, info waktu sekunder |
| **Aksen Utama (CTA & Fokus)** | `--primary` / `--primary-foreground` | `#17789c` / `#f7fbfe` | `#17789c` / `#f7fbfe` | Tombol aksi utama (`Lihat detail`, `Simpan`, CTA aktif) |
| **Tautan & Teks Aksen** | `--primary-text` | `#56c9f5` | `#146a8a` | Teks link aksen, sorotan angka aktif, fokus navigasi |
| **Aksen Sekunder (Pill & CTA Tracker)** | `--secondary` / `--secondary-foreground` | `#30427b` / `#e4ecf5` | `#5d4ac9` / `#f7f5ff` | Tombol sekunder Hero (`Tracker`), switch aktif pil |
| **Aksen Tersier / Teks Aksen Lembut** | `--accent` / `--accent-text` | `#bfa5c2` / `#dfcfe2` | `#bfa5c2` / `#6f4575` | Indikator strip hero aktif & sorotan lembut |
| **Aksi Destruktif / Error** | `--destructive` | `#be374b` | `#b83244` | Tombol hapus tracker/pengingat, pesan error form |
| **Badge Skor Rating** | `--score-bg` / `--score-text` | `#e2a63e` / `#07171f` | `#e2a63e` / `#16242c` | Badge skor bintang pada Hero, Kartu & Detail |
| **Label Tipe Media** | `--media-anime` / `--media-manga` | `#4fc3f0` / `#f08c42` | `#17789c` / `#c4561b` | Pembeda visual entitas Anime vs Manga |

> **Catatan Evolusi Token UI/UX (`Sprint 1 → v1.2.0`):** Pada fase MVP (Sprint 1), eksplorasi desain awal di Section 1 Figma (`592:167`) memakai **Periwinkle Violet (`#6B68C6`)**. Memasuki Sprint 2 (`Dok UI UX Mojiji` `578:18` & Section 5 `652:1034`), aksen utama berevolusi ke **Cyan (`#2BA7D8` / `#17779F`)**, lalu pada kalibrasi akhir `v1.2.0` distandardisasi ke token **Teal Cyan (`#17789c`)** dengan permukaan lembut (`#f2f7fa` Light / `#1c1d22` Dark) agar seluruh rasio teks utama, `--text-3`, dan `--destructive` lulus audit WCAG 2.1 AA ([audit-dan-usability-report.md](./audit-dan-usability-report.md)).

### 1.2 Token 5 Status Tracker (`apps/web/app/globals.css`)

| Status | Token Kode (`--st-*-badge` / `--st-*-soft` / `--st-*-soft-text`) | Dark Mode (`.dark`) | Light Mode (`:root`) |
|---|---|---|---|
| **Plan** | `--st-plan-badge` / `soft` / `soft-text` | `#2a626b` / `rgba(74, 158, 168, 0.16)` / `#a9dce2` | `#95cbd1` / `#e3f2f4` / `#16464d` |
| **Watching / Reading** | `--st-watching-badge` / `soft` / `soft-text` | `#856526` / `rgba(214, 168, 72, 0.15)` / `#edd59d` | `#e6ca8d` / `#faf3e1` / `#5c4310` |
| **On-Hold** | `--st-hold-badge` / `soft` / `soft-text` | `#85523c` / `rgba(209, 130, 96, 0.15)` / `#ecc3b0` | `#e4baa1` / `#f9eee7` / `#5e331c` |
| **Completed** | `--st-done-badge` / `soft` / `soft-text` | `#2f6b43` / `rgba(72, 160, 98, 0.16)` / `#aee0bc` | `#a2d6ad` / `#e6f4e9` / `#184d27` |
| **Dropped** | `--st-drop-badge` / `soft` / `soft-text` | `#9e3545` / `rgba(219, 88, 107, 0.14)` / `#f6c4cc` | `#eba5af` / `#fae8eb` / `#6e1c28` |

### 1.3 Warna Statis (Tetap di Kedua Tema)
* **Logo Icon (`MJ`):** `#FF4342`
* **Badge Skor (`--score-bg`):** `#e2a63e` (dengan `--score-text` `#07171f` di Dark Mode dan `#16242c` di Light Mode)
* **Backdrop Overlay Modal:** `rgba(0, 0, 0, 0.60–0.70)`
* **Brand Google Badge (Auth):** `#4285F4`, `#34A853`, `#FBBC05`, `#EA4335`

---

## 2. Tipografi, Spasi, Radius & Grid

### 2.1 Skala Tipografi (`apps/web/app/layout.js` & `globals.css`)

Sistem tipografi MOJIJI `v1.2.0` dimuat secara lokal melalui `next/font/local` pada `apps/web/app/layout.js` untuk performa optimal tanpa dependensi font eksternal: **`Outfit`** (`outfit-variable.woff2` untuk `--font-heading` & `--font-display`) dan **`Plus Jakarta Sans`** (`plus-jakarta-sans-variable.woff2` untuk `--font-sans`). *(Catatan: Pada rancangan awal Sprint 1 di Figma sempat dicatat `Bricolage Grotesque`, lalu pada kalibrasi UI/UX menuju `v1.2.0` dipadukan dan distandardisasi ke `Outfit` agar keterbacaan angka dan judul pada viewport kecil lebih seimbang.)*

| Nama Style | Font Family (`globals.css`) | Bobot | Ukuran / Line Height | Contoh Penggunaan |
|---|---|---|---|---|
| `Display/Hero` | `Outfit` (`--font-display`) | Black (900) / ExtraBold (800) | `24–48 px` (`text-2xl` s.d. `lg:text-5xl`) | Judul anime pada Hero Beranda |
| `Heading/H1 Detail` | `Outfit` (`--font-heading`) | ExtraBold (800) | `30 / 38 px` | Judul utama halaman Detail |
| `Heading/H1 Halaman` | `Outfit` (`--font-heading`) | Bold–ExtraBold (700–800) | `26 / 34 px` | Judul halaman (`Jelajah Katalog`, `Koleksi Tracker`, `Pengingat Jadwal`) |
| `Heading/H2 Bagian` | `Outfit` (`--font-heading`) | Bold (700) | `20 / 28 px` | Judul seksi di Beranda (`Sedang Tayang`, `Top Rated`, `Baru Diperbarui`) |
| `Heading/H3 Kartu` | `Outfit` (`--font-heading`) | Bold (700) | `17 / 24 px` | Judul kartu konten (`Characters & Voice Actors`, `Staff`) |
| `Heading/H4 Sub` | `Outfit` (`--font-heading`) | Bold (700) | `15 / 22 px` | Sub-judul (`Alternative Titles`, `Koleksi Status`) |
| `Body/Large` | `Plus Jakarta Sans` (`--font-sans`) | Regular–Medium (400–500) | `15 / 24 px` | Sinopsis hero & paragraf pembuka |
| `Body/Regular` | `Plus Jakarta Sans` (`--font-sans`) | Regular (400) | `14 / 22 px` | Sinopsis detail & teks isi umum |
| `Body/Strong` | `Plus Jakarta Sans` (`--font-sans`) | SemiBold (600) | `14 / 22 px` | Label tombol (`Lihat detail`, `Tracker`) & penekanan |
| `Body/Small` | `Plus Jakarta Sans` (`--font-sans`) | Medium (500) | `13 / 20 px` | Chip, tab, badge, deskripsi sekunder |
| `Caption/Regular` | `Plus Jakarta Sans` (`--font-sans`) | Regular (400) | `12 / 18 px` | Keterangan hasil (`Menampilkan 30 judul`) |
| `Caption/Kecil` | `Plus Jakarta Sans` (`--font-sans`) | Regular (400) | `11 / 16 px` | Metadata kartu (`25 Eps · 2013`) |
| `Label/Overline` | `Plus Jakarta Sans` (`--font-sans`) | Bold (700) | `11–12 / 16 px` (`tracking-wider`) | Label seksi sidebar (`FILTER KATALOG`, `TOTAL ANIME & MANGA`) |
| `Metric/Numeric` | `Outfit` / `Plus Jakarta Sans` (`tabular-nums`) | Bold–Black (700–900) | `12–36 px` | Angka statistik Profil & progres episode/chapter |

### 2.2 Skala Spasi, Radius & Layout Grid (`578:335`, `580:2`)
* **Skala Spasi (kelipatan 4 px):** `4 px` (ikon–teks), `8 px` (antar chip), `12 px` (antar tombol), `16 px` (antar kartu & padding kartu), `20 px` (padding panel), `24 px` (antar bagian kecil), `32 px` (antar seksi besar), `48 px` (margin besar).
* **Skala Radius:** `6 px` (badge rating), `8 px` (chip kecil / input `rounded-lg`), `10 px` (tombol kecil / `--radius: 0.625rem`), `12 px` (kartu poster & tombol standar `rounded-xl`), `14 px` (kolom cari & panel kecil), `16 px` (kartu konten `rounded-2xl`), `20 px` (panel filter), `24 px` (modal pop-up), `9999 px` (pill switch & tab navigasi).
* **Grid & Kontainer:**
  * **Desktop (`1440 px` Figma / `max-w-7xl` `1280 px` kode):** Kontainer utama `max-w-7xl` (`1216–1280 px`), 12 kolom, gutter `16 px`.
  * **Jelajah:** Sidebar kiri `ExploreFilterSidebar`, grid kartu poster responsif 2–5 kolom.
  * **Detail:** Banner atas dengan 2 kolom di bawahnya (`DetailInfoSidebar` di kiri; trailer/karakter/staf/tema/komentar di kanan).
  * **Tracker:** Kontainer `max-w-7xl`, filter status & kartu progres responsif.
  * **Mobile (`360 px`):** Padding `12–16 px`, 2 kolom kartu, *Bottom Navigation Bar* tetap (`Beranda`, `Jelajah`, `Tracker`, `Profil`).

---

## 3. Katalog Komponen UI (`580:135` & `apps/web/components/`)

| Komponen | Lokasi Kode / Node Figma | Varian & State Utama |
|---|---|---|
| **Navbar** | `apps/web/components/Navbar.js` / `561:150`, `665:496` | Tinggi `64–65 px` (`h-16`), 2 mode: *Belum Login* (`Logo`, menu pil `Beranda/Jelajah/Tracker`, `NavbarSearch`, tombol tema, `Masuk`) dan *Sudah Login* (pintasan `Pengingat` + menu profil dengan dropdown `Profil Saya`, `Tracker Saya`, `Keluar` + dialog konfirmasi). Di Mobile (`< 768 px`) tampil *Bottom Tab Bar*. |
| **HeroBanner** | `apps/web/components/home/HeroBanner.jsx` | Auto-slide 6 detik (otomatis jeda saat `prefers-reduced-motion: reduce`), tombol jeda manual, radial scrim adaptif `var(--bg)` untuk Light & Dark Mode, CTA `Lihat detail` (`bg-primary`) dan `+ Tracker` / `Di Tracker` (`bg-secondary`). |
| **Button** | `apps/web/components/ui/button.jsx` | Varian (`primary`, `secondary`, `outline`, `surface`, `ghost`), ukuran minimum touch target mobile `44 px`, state `loading`, serta efek tekan `active:scale-[0.98]`. |
| **Input & SearchInput** | `components/ui/input.jsx`, `SearchInput.jsx` | Label terhubung (`htmlFor`), toggle show/hide password, pesan error `role="alert"`, kolom pencarian dengan ikon `Search` & tombol clear `X`. |
| **SegmentedSwitch** | `components/ui/SegmentedSwitch.jsx` | Kontainer pill kapsul dengan highlight geser aktif (`Semua` / `Anime` / `Manga`). |
| **CatalogCard** | `components/CatalogCard.js` | Rasio poster `3:4`, fallback inisial judul, `RatingBadge`, badge tipe, judul, metadata episode/tahun & views. |
| **TrackerCards & Modal Kelola** | `components/tracker/TrackerCards.jsx`, `TrackerEditModal.js` / `460:3022` | Badge status berwarna semantik (`--st-*-badge`/`soft`), progress bar, tombol cepat `+1` (Optimistic UI + rollback), `Kelola`, `Detail`, `Hapus`, serta modal dialog konfirmasi `TrackerDeleteDialog.jsx`. |
| **Reminder Suite** | `components/reminder/ReminderWorkspace.jsx`, `ReminderFormCard.jsx`, `ReminderListCard.jsx`, `NotificationPermissionBanner.jsx` | Banner 3 state izin browser, form jadwal + 4 pintasan waktu cepat, antrean pengingat dengan pencarian real-time & filter tab status (`Semua`, `Menunggu`, `Terkirim`, `Gagal`). |
| **Profile Suite** | `components/profile/ProfileHeader.jsx`, `ProfileTabs.jsx`, `ProfileStats.jsx`, `RecentStatus.jsx`, `RecentActivity.jsx`, `ProfileComments.jsx`, `EditProfileModal.jsx` | Banner profil & avatar (`AvatarCropper`), 3 tab navigasi dengan animasi slide, 3 kartu statistik + bar proporsi Anime vs Manga, serta daftar `Koleksi Status` & `Sedang Ditonton & Dibaca`. |
| **Footer · Situs** | `apps/web/components/Footer.jsx` / `683:283` | Tampil global pada rute utama (`["/", "/explore", "/tracker", "/profile", "/reminder"]`), berisi tautan navigasi, genre populer, copyright, dan kredit *"Sumber data katalog: Tenrai API & MyAnimeList."* |

---

## 4. Handoff Sprint 2 & User Flow Lengkap (`MJ-109` & `MJ-149`)

### 4.1 Rincian Handoff Desain Sprint 2 ke Frontend (`MJ-109`)

1. **Toggle Tema Terang & Gelap (`US-011`):**
   * Tombol ikon Bulan/Matahari pada `Navbar` mengubah kelas `.dark` / `:root` pada elemen `<html>` secara instan (`themeStore.js`) dan menyimpan preferensi ke `localStorage` (`mojiji_theme`).
   * Seluruh token permukaan (`--bg`, `--surface`, `--surface-2`, `--border`) dan teks (`--text`, `--text-2`, `--text-3`) beradaptasi seketika tanpa reload halaman.
2. **Halaman Profil Pengguna (`US-010` — Figma `716:705` / `470:3078`):**
   * **Header Profil (`ProfileHeader.jsx`):** Banner profil (`ProfileBannerArt.jsx`), Avatar dengan fitur crop (`AvatarCropper.jsx`), `Username`, info waktu bergabung, serta tombol aksi `Pengingat` dan `Edit Profil`.
   * **Tab Navigasi Profil (`ProfileTabs.jsx`):** **3 tab utama** sesuai implementasi `PROFILE_TABS` di Frontend — **`Statistik`**, **`Aktivitas`**, dan **`Komentar`** — lengkap dengan indikator garis bawah dinamis & navigasi keyboard (`ArrowLeft`/`ArrowRight`/`Home`/`End`).
   * **Kartu Statistik & Koleksi Status (`ProfileStats.jsx`, `RecentStatus.jsx`):** Kartu utama `Total Anime & Manga` beserta bar proporsi nyata Anime vs Manga, kartu rincian Anime (judul & episode) dan Manga (judul & chapter), daftar *Sedang Ditonton & Dibaca* lengkap dengan empty state, serta ringkasan status koleksi 5 status tracker.
3. **Seksi Komentar di Halaman Detail (`US-005` — `DetailComments.jsx`):**
   * Ditempatkan pada `/detail/` di bawah informasi media/karakter/staf.
   * Memuat total jumlah komentar, formulir textarea komentar, daftar kartu komentar (avatar, username, stempel waktu relatif, isi komentar), ajakan login bagi tamu, serta empty state ramah saat komentar kosong.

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
    ProfilePage --> ReminderPage["Halaman Pengingat (/reminder/ - US-006)"]
    DetailPage --> ReminderPage
    ReminderPage --> NotifPerm{"Cek Izin Notifikasi Browser"}
    NotifPerm -- "Belum Diminta" --> PreDialog["Dialog Penjelasan MOJIJI -> Prompt Browser"]
    NotifPerm -- "Diblokir (denied)" --> BlockedBanner["Banner Diblokir + Tombol Cek Ulang Izin (Simpan Nonaktif)"]
    NotifPerm -- "Diizinkan (granted)" --> SaveReminder["Form Judul, Tanggal, Jam -> Simpan & Antrean Pengingat"]
```

---

## 5. Spesifikasi Desain Fitur Reminder / Pengingat (`MJ-110` — Figma Section 5 `652:1034`)

Fitur pengingat (`US-006`) dirancang lengkap pada Section 5 Figma (`node-id=652:1034`) untuk desktop dan mobile (`360 px`) serta direalisasikan di rute `/reminder/` (`ReminderWorkspace.jsx`) sesuai kontrak API `docs/api/notification.md`.

![Fitur Reminder dan Alur Izin Notifikasi](./assets/07-fitur-reminder-dan-izin.png)

### 5.1 Spesifikasi Halaman Pengingat (`/reminder/` — Acuan Figma `652:167` & Realisasi Frontend)

1. **Header Halaman:**
   * **Desain Acuan (`652:167`):** Judul **Pengingat**, subjudul *"Atur waktu sendiri. Notifikasi akan muncul di browser pada waktu yang kamu pilih."*
   * **Realisasi Frontend (`Pengingat Jadwal`):** Menampilkan subjudul *"Atur jadwal notifikasi pribadi untuk anime dan manga di koleksimu agar episode dan chapter terbaru tidak terlewat"*, tombol cepat **`Aktifkan Web Push`**, dan tautan `← Kembali ke Tracker`.
2. **Banner Status Izin Notifikasi (`NotificationPermissionBanner.jsx` — 3+ State):**
   * **State 1 — Belum Mengaktifkan / Belum Tersinkronisasi:** Banner ajakan mengaktifkan notifikasi peramban disertai tombol CTA **`Aktifkan Notifikasi`** / **`Aktifkan Web Push`**.
   * **State 2 — Izin Aktif & Tersinkron (`652:167`):** Banner status hijau menandakan **"Notifikasi browser aktif"** sehingga pengingat siap dikirim sesuai jadwal.
   * **State 3 — Izin Diblokir (`denied`) / Browser Tidak Mendukung:** Banner peringatan merah menjelaskan cara mengubah pengaturan izin situs menjadi *Izinkan* dan dilengkapi tombol **`Cek Ulang Izin`** (`min-h-[44px] sm:min-h-[38px]`), sementara tombol simpan pengingat dinonaktifkan.
3. **Kartu Ringkasan & Form Penjadwalan (`ReminderFormCard.jsx`):**
   * **Ringkasan Status:** Kartu `Jadwal Terdekat` serta metrik antrean (`Menunggu`, `Terkirim`, `Gagal`).
   * **Field `Judul dari Tracker`:** Pemilih judul dari koleksi tracker pengguna lengkap dengan pratinjau poster, tipe (`Anime` / `Manga`), dan status.
   * **Field `Tanggal` & `Jam`:** Input tanggal, jam lokal, dilengkapi 4 pintasan waktu cepat (**`+15 mnt`**, **`+1 jam`**, **`Malam ini 20:00`**, **`Besok 19:00`**) untuk mempercepat input pengguna.
   * **Field `Catatan (opsional)`:** Textarea hingga 250 karakter (`MAX_REMINDER_MESSAGE_LENGTH`, dengan indikator batas karakter `0/250`).
   * **Tombol Aksi:** **`+ Simpan Pengingat`** (aktif saat izin valid dan waktu di masa depan).
4. **Panel `Antrean Pengingat` (`ReminderListCard.jsx`):**
   * Header memuat judul, jumlah pengingat, pencarian judul, dan tombol refresh.
   * **Tab Filter:** `Semua`, `Menunggu`, `Terkirim`, `Gagal`.
   * **Empty State & Item Pengingat:** Ketika kosong menampilkan *"Antrean pengingat sedang kosong — Jadwalkan anime atau manga dari koleksi tracker di formulir samping agar notifikasi dikirim tepat waktu."* Ketika terisi menampilkan judul, waktu jadwal lokal, countdown, badge status, dan aksi hapus/batal.

### 5.2 Alur Izin Notifikasi 4 Langkah & Dialog Pre-Permission (`652:779`, `652:764`)

1. **Pemicu:** Pengguna menekan tombol *"Aktifkan Notifikasi"* / *"Aktifkan Web Push"* pada banner halaman `/reminder/`.
2. **Dialog Penjelasan (`652:764`):** Menjelaskan bahwa MOJIJI hanya mengirim notifikasi untuk pengingat yang dibuat sendiri oleh pengguna dan dapat dimatikan kapan saja lewat pengaturan browser.
3. **Prompt Bawaan Browser:** Memanggil `Notification.requestPermission()` (*Izinkan* atau *Blokir*).
4. **Hasil:** Jika diizinkan, subscription Web Push didaftarkan ke `POST /api/notifications/subscriptions`; jika diblokir, banner peringatan merah + tombol **`Cek Ulang Izin`** tampil agar pengguna mudah memulihkan izin.

### 5.3 Preview Notifikasi Browser (`652:804`) & Layout Mobile (`652:825`)
* **Kartu Preview Notifikasi Browser (`380 px`):** Ikon logo merah `MJ` (`#FF4342`), header `MOJIJI`, judul pengingat (*"Waktunya lanjut nonton"* / *"Waktunya lanjut baca"*), dan subteks judul + progres terakhir.
* **Layout Mobile (`360 × 1110 px`, `652:825`):** Susunan satu kolom vertikal — banner izin di atas, form `Jadwalkan Pengingat` di tengah, daftar `Antrean Pengingat` di bawah, dan *Bottom Navigation Bar* (`Beranda`, `Jelajah`, `Tracker`, `Profil`) menempel di bawah layar.
