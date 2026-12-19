# Mojiji AnimeList — Frontend (`apps/web`)

Aplikasi antarmuka web **Mojiji AnimeList** dibangun menggunakan **Next.js 15 (App Router, Turbopack)**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, dan **Zustand 5** dengan mode **Static Export** (`output: "export"`).

Aplikasi ini berfungsi sebagai antarmuka pengguna untuk menjelajahi katalog anime & manga, melihat detail judul dan komentar komunitas, mencatat progres watchlist (*tracker*), mengatur profil, serta menjadwalkan pengingat rilis dengan Web Push Notification.

---

## Prasyarat

- **Node.js 20 LTS** dan **npm**
- *(Opsional)* **Docker Desktop** jika ingin menjalankan layanan backend & database secara penuh di lokal via `docker-compose.dev.yml` di root repositori.

> **Catatan Docker untuk Frontend:**  
> Saat mengembangkan frontend, Anda tidak wajib menjalankan container Node khusus untuk `apps/web`. Jalankan frontend langsung dari direktori `apps/web` menggunakan `npm run dev`, lalu hubungkan ke backend lokal (`http://localhost:4000`), mode Mock API, atau server staging sesuai kebutuhan.

---

## Cara Menjalankan di Lokal

1. **Masuk ke direktori frontend dan pasang dependensi:**

   ```bash
   cd apps/web
   npm ci
   ```

2. **Siapkan berkas environment lokal (`.env.local`):**

   Buat berkas `apps/web/.env.local` sesuai mode pengujian yang diinginkan:

   - **Mode Backend Lokal / Docker Compose (direkomendasikan untuk integrasi API):**

     ```env
     NEXT_PUBLIC_USE_MOCK=false
     NEXT_PUBLIC_API_URL=http://localhost:4000
     NEXT_PUBLIC_TENRAI_BASE_URL=https://api.tenrai.org/v1
     NEXT_PUBLIC_VAPID_PUBLIC_KEY=
     ```

   - **Mode Mock API (tanpa menyalakan backend):**

     ```env
     NEXT_PUBLIC_USE_MOCK=true
     ```

   > Jangan pernah menaruh rahasia (*secret*, token JWT, atau kredensial database) pada variabel `NEXT_PUBLIC_*`, dan **jangan commit** `.env` atau `.env.local` ke Git.

3. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

   Aplikasi dapat diakses melalui `http://localhost:3000`.

---

## Variabel Environment Publik

Seluruh konfigurasi client-side di `apps/web` menggunakan prefix `NEXT_PUBLIC_`:

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_USE_MOCK` | `"true"` *(jika tidak bernilai `"false"`)* | Menentukan apakah `lib/api.js` memakai data mock lokal (`lib/mock/`) atau memanggil API Gateway asli (`"false"`). |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL API Gateway yang dipanggil oleh `apiClient` (`lib/api.js`) dan resolusi URL media profil (`lib/profilePresets.js`). Pada staging/production diisi URL domain publik HTTPS. |
| `NEXT_PUBLIC_TENRAI_BASE_URL` | `https://api.tenrai.org/v1` | Base URL fallback katalog publik Tenrai API yang digunakan di `lib/homeData.js` dan `lib/catalogEnricher.js`. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | `""` *(kosong)* | Kunci publik VAPID *build-time* untuk berlangganan Web Push (`/reminder/`). Jika kosong, aplikasi otomatis mengambilnya dari endpoint `GET /api/notifications/public-key`. |
| `NEXT_PUBLIC_APP_ENV` | — | Penanda lingkungan build di pipeline CI/CD (misalnya `staging` atau `production`). |

---

## Daftar Route (`apps/web/app/`)

Konfigurasi `trailingSlash: true` di `next.config.mjs` membuat setiap route statis diekspor dengan akhiran `/`.

| Route | Berkas | Proteksi / Catatan | Deskripsi |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.js` | Publik | Halaman Beranda: hero banner, lanjutkan tracker, slider kategori anime/manga, top rated, dan strip genre. |
| `/home/` | `app/home/page.js` | Publik | Redirect ke `/` untuk kompatibilitas tautan lama. |
| `/explore/` | `app/explore/page.js` | Publik (`Suspense`) | Halaman Jelajah katalog dengan filter jenis, genre, format, pengurutan, pencarian, dan paginasi. |
| `/detail/` | `app/detail/page.js` | Publik (`Suspense`) | Halaman Detail anime/manga (`?type=anime\|manga&id=...`) memuat sinopsis, info, karakter, staf, lagu tema, relasi, quick tracker, dan komentar. |
| `/tracker/` | `app/tracker/page.js` | Publik (Tamu → Teaser, Login → Penuh) | Manajemen watchlist: filter status & media, mode grid/list, tombol `+1` (optimistic UI), edit progres, dan hapus item. |
| `/dashboard/` | `app/dashboard/page.js` | Publik | Redirect ke `/tracker/` untuk kompatibilitas tautan lama. |
| `/profile/` | `app/profile/page.js` | `AuthGuard` | Profil pengguna: banner & avatar server, edit profil + crop avatar, statistik, riwayat aktivitas, dan komentar saya. |
| `/reminder/` | `app/reminder/page.js` | `AuthGuard` & `Suspense` | Pengingat jadwal pribadi, daftar pengingat (menunggu/terkirim/gagal), serta aktivasi izin Web Push Service Worker. |
| `/login/` | `app/(auth)/login/page.js` | Publik (Auth Layout) | Halaman masuk akun dengan validasi client-side dan dukungan `?redirect=...`. |
| `/register/` | `app/(auth)/register/page.js` | Publik (Auth Layout) | Halaman registrasi akun baru dengan indikator kekuatan kata sandi. |
| `404` | `app/not-found.js` | Publik | Halaman tidak ditemukan (menyembunyikan `Navbar` via atribut `data-not-found="true"`). |

---

## Struktur Direktori `apps/web`

```text
apps/web/
├── app/                         # Route Next.js App Router, layout global, font, & styling
│   ├── (auth)/                  # Route group halaman login & register
│   ├── dashboard/               # Redirect ke /tracker/
│   ├── detail/                  # Halaman detail anime & manga (+ loading.js & layout.js)
│   ├── explore/                 # Halaman jelajah katalog (+ loading.js & layout.js)
│   ├── fonts/                   # Font lokal variable WOFF2 (Plus Jakarta Sans & Outfit)
│   ├── home/                    # Redirect legacy ke /
│   ├── profile/                 # Halaman profil pengguna (+ loading.js & layout.js)
│   ├── reminder/                # Halaman pengingat jadwal (+ loading.js & layout.js)
│   ├── tracker/                 # Halaman tracker watchlist (+ loading.js & layout.js)
│   ├── globals.css              # Design tokens Tailwind v4, tema dark/light, & animasi
│   ├── layout.js                # RootLayout: font, script tema awal, Navbar, Footer, GlobalTrackerOverlay
│   ├── not-found.js             # Halaman 404
│   └── page.js                  # Halaman Beranda (/)
├── components/                  # Komponen UI & fitur
│   ├── auth/                    # Tab autentikasi, form login/register, kolase poster, strength meter
│   ├── detail/                  # Sidebar info, komentar, relasi, lagu tema, karakter/staf/trailer
│   ├── home/                    # HeroBanner, ContinueTrackerSection, slider beranda, leaderboard
│   ├── profile/                 # ProfileHeader, EditProfileModal, AvatarCropper, ProfileBannerArt, statistik & riwayat
│   ├── reminder/                # ReminderWorkspace, ReminderFormCard, ReminderListCard, NotificationPermissionBanner
│   ├── tracker/                 # TrackerGridCard, TrackerListRow, TrackerDeleteDialog
│   ├── ui/                      # Primitif shadcn/ui & komponen bersama (Button, Card, Pagination, Tag, TrackerAuthModal, dll.)
│   ├── AuthGuard.js             # Penjaga route terproteksi (/profile/, /reminder/)
│   ├── CatalogCard.js           # Kartu katalog anime/manga dengan quick-add tracker
│   ├── ExploreFilterSidebar.js  # Sidebar filter halaman Jelajah
│   ├── ExploreToolbar.js        # Toolbar urutan & filter cepat Jelajah
│   ├── Footer.jsx               # Footer global aplikasi
│   ├── GlobalTrackerOverlay.jsx # Sinkronisasi tracker global, modal auth tamu, & toast quick-add
│   ├── Navbar.js                # Header responsif, segmented nav pill, tema, avatar menu, & bottom bar mobile
│   ├── NavbarSearch.js          # Pencarian cepat di Navbar (debounce + AbortController + shortcut `/`)
│   ├── TrackerEditModal.js      # Modal ubah status & progres tracker
│   └── TrackerList.js           # Daftar lengkap tracker & kontrol filter/view
├── hooks/
│   └── useQuickTracker.js       # Hook status & aksi tambah cepat tracker per item
├── lib/                         # Klien API, utilitas, helper, & mock data
│   ├── mock/                    # authMock.js, catalogMock.js, trackerMock.js
│   ├── api.js                   # Instance Axios terpusat (withCredentials: true) & endpoint backend
│   ├── apiError.js              # Parser pesan error API yang ramah & deteksi AbortError/Canceled
│   ├── catalogEnricher.js       # Pengayaan metadata katalog (banner, karakter, staf, lagu tema)
│   ├── homeData.js              # Pengambilan data kategori beranda & jelajah dengan cache TTL in-memory
│   ├── homeScrollState.js       # Penyimpanan posisi scroll kembali ke Beranda
│   ├── profilePresets.js        # Preset banner SVG editorial, resolusi URL media, & kompresi gambar
│   ├── pushNotification.js      # Registrasi Service Worker (/sw.js) & alur izin Web Push VAPID
│   ├── trackerHelper.js         # Perhitungan total episode/chapter & persentase progres
│   ├── utils.js                 # Helper `cn` (clsx + tailwind-merge)
│   └── validate.js              # Validasi input form autentikasi client-side
├── public/
│   ├── images/                  # Aset statis gambar & logo
│   └── sw.js                    # Service Worker untuk Web Push Notification
├── store/                       # Zustand state management
├── next.config.mjs              # Konfigurasi static export Next.js
└── package.json                 # Skrip npm & dependensi frontend
```

---

## Penjelasan State Management (`apps/web/store/`)

Frontend menggunakan **5 store Zustand** dengan pemisahan tanggung jawab yang jelas:

| Store | Berkas | Tanggung Jawab | Persistensi & Keamanan |
| :--- | :--- | :--- | :--- |
| `useAuthStore` | `store/authStore.js` | Menyimpan data profil akun non-sensitif (`id`, `username`, `displayName`, `bio`, `avatarUrl`, `bannerUrl`, `createdAt`), status `hasCheckedSession`, serta aksi `login`, `logout`, `checkSession`, `updateProfile`, dan `uploadProfileMedia`. | Persist data profil non-sensitif di storage browser dan membersihkan key lama. **Tidak menyimpan token/JWT**; sesi diautentikasi melalui cookie `HttpOnly` dari `user-service` (`withCredentials: true`). |
| `useTrackerStore` | `store/trackerStore.js` | Mengelola daftar koleksi watchlist (`items`), cache dengan TTL 2 menit, deduplikasi request `fetchTrackerList`, serta aksi CRUD (`addTrackerItem`, `updateTrackerItem`, `incrementTrackerItem` dengan *optimistic UI & rollback*, `deleteTrackerItem`). | In-memory (di-reset saat `logout()`). |
| `useTrackerUiStore` | `store/trackerUiStore.js` | Mengelola modal login tamu (`authModalItem`) dan toast notifikasi global untuk aksi *quick-add* tracker (`GlobalTrackerOverlay`). | In-memory. |
| `useFilterStore` | `store/filterStore.js` | Menyimpan posisi tab/slider aktif di Beranda (`homeTabs`), filter & mode tampilan Tracker (`trackerFilters`), cache halaman Jelajah (`exploreCache` maks 24 entri, TTL 5 menit), serta data preloaded Beranda. | `homeTabs` & `trackerFilters` disimpan ke `localStorage` (`mojiji_home_tabs`, `mojiji_tracker_filters`). |
| `useThemeStore` | `store/themeStore.js` | Mengatur tema tampilan (`dark` atau `light`) serta menyinkronkan class `dark`/`light` pada `document.documentElement`. | Tersimpan di `localStorage` dengan key `mojiji_theme` (juga dibaca skrip inline di `app/layout.js` sebelum *first paint* untuk mencegah kedipan tema). |

---

## Build Statis & Alur Deploy

### Aturan Static Export (`next.config.mjs`)

Berkas [next.config.mjs](file:///d:/mojiji-animelist/apps/web/next.config.mjs) mengaktifkan ekspor statis penuh:

```js
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  devIndicators: false,
};
```

Karena situs diekspor menjadi berkas HTML/CSS/JS statis:
- **Dilarang** memakai fitur runtime server Next.js (`getServerSideProps`, Server Actions, API Route Next.js, Next Middleware, `rewrites`, atau Image Optimization bawaan Next.js).
- Komponen client yang memakai `useSearchParams()` (seperti `/explore/`, `/detail/`, `/reminder/`) wajib dibungkus `<Suspense>`.

### Perintah Verifikasi Sebelum Pull Request

Jalankan dari `apps/web` sebelum commit/PR:

```bash
npm run lint
npm run build
```

Perintah `npm run build` akan memvalidasi kompilasi Turbopack, linting/tipe, dan menghasilkan seluruh artefak statis siap saji di direktori **`apps/web/out/`**.

### Alur Deployment (CI/CD ke Staging & Production)

1. Saat push/merge ke `develop` (`.github/workflows/staging.yml`) atau `main` (`.github/workflows/production.yml`), runner **GitHub Actions** menjalankan `npm ci` dan `npm run build` di `./apps/web` dengan variabel `NEXT_PUBLIC_*` sesuai lingkungan target.
2. Folder hasil build `apps/web/out/` diunggah sebagai artefak build dan disalin ke host peladen (`/srv` pada kontainer edge **Caddy**).
3. Di VPS, frontend **tidak** dijalankan memakai container Node.js; **Caddy** langsung menyajikan berkas statis tersebut dan meneruskan request `/api/*` ke `api-gateway`.

---

## Dokumen Terkait

- [Dokumentasi Utama Proyek](../../README.md)
- [Panduan Kontribusi & Konvensi Git](../../CONTRIBUTING.md)
- [Catatan Teknis Frontend](../../docs/architecture/frontend-technical-notes.md)
- [Kontrak API MVP](../../docs/api/api-contract-mvp.md)
- [Laporan Verifikasi Fitur Produksi](../../docs/architecture/verifikasi-fitur-produksi.md)
