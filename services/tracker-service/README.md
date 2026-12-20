# Mojiji AnimeList — Tracker Service (`services/tracker-service`)

Microservice manajemen *watchlist*, progres episode/chapter, dan riwayat aktivitas pelacakan pengguna untuk **Mojiji AnimeList** berbasis **Express 5** dan **PostgreSQL (`pg`)**.

---

## Tanggung Jawab Utama

- **CRUD Watchlist & Isolasi Pemilik (`trackerController`):** Seluruh query memakai parameter SQL dan memfilter kepemilikan `user_id` berdasarkan header tervalidasi API Gateway (`x-user-id` + `x-internal-key`).
- **Status Canonical Lowercase:** Menyeragamkan status tersimpan ke `plan`, `watching`, `reading`, `completed`, `on_hold`, `dropped` (tetap menerima alias seperti `plan_to_watch` atau huruf kapital saat filter/masukan API).
- **Progress +1 & Otomatis `completed`:** Menambah progres +1 (dengan pemeriksaan batas `total` bila tersedia) dan otomatis memindahkan status ke `completed` saat progres mencapai total episode/chapter.
- **Riwayat Aktivitas (`tracker_activities`):** Mencatat dan menyajikan log perubahan progres/status pengguna secara kronologis serta mendukung pembersihan log (dengan fallback snapshot bila tabel aktivitas belum termigrasi).
- **Integrasi Katalog (`catalogClient`):** Mengambil metadata & batas total episode/chapter dari `/internal/catalog/:type/:malId` bila payload tidak menyertakan detail lengkap.

---

## Daftar Endpoint

Seluruh endpoint di bawah rute `/api/tracker` dilindungi `verifyInternalAccess` (wajib dari API Gateway / membawa `x-user-id` terverifikasi dan `x-internal-key` yang valid).

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/health`, `/api/health` | Health check layanan |
| `GET` | `/api/tracker?status=...` | Ambil daftar tracker milik pengguna (mendukung filter status) |
| `POST` | `/api/tracker` | Tambahkan anime/manga baru ke watchlist (`201 Created`) |
| `PATCH` | `/api/tracker/:id/status`, `/api/tracker/:id` | Ubah status (dan/atau progres opsional) item tracker |
| `POST` | `/api/tracker/:id/increment` | Tambah progres +1 dan evaluasi status `completed` |
| `DELETE` | `/api/tracker/:id` | Hapus item tracker milik pengguna |
| `GET` | `/api/tracker/activities?page=1&limit=15&order=desc` | Ambil riwayat aktivitas pelacakan pengguna |
| `DELETE` | `/api/tracker/activities` | Hapus seluruh riwayat aktivitas pelacakan pengguna |

---

## Menjalankan & Menguji di Lokal

```bash
cd services/tracker-service
npm ci
npm start        # Menjalankan server pada PORT / PORT_TRACKER (default 4003)
npm test         # Menjalankan unit test (tests/tracker.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_TRACKER` | `4003` | Port HTTP Tracker Service (`5003` pada production) |
| `APP_ENV` | `local` | Menentukan kebijakan *fail-closed* `INTERNAL_KEY` di production |
| `DATABASE_URL` | — *(wajib)* | Connection string PostgreSQL (mengakses schema `tracker_service`) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci validasi akses dari API Gateway |
| `CATALOG_SERVICE_URL` | OS-aware `:4002` | Base URL internal `catalog-service` |

---

## Struktur Direktori

```text
services/tracker-service/
├── src/
│   ├── config/
│   │   └── db.js                     # Pool pg (max: 3, keepAlive, 1x transient retry)
│   ├── controllers/
│   │   └── trackerController.js      # Logika watchlist, status canonical, +1, & aktivitas
│   ├── middlewares/
│   │   └── internalAuthMiddleware.js # Verifikasi x-internal-key & x-user-id
│   ├── routes/
│   │   └── trackerRoutes.js
│   ├── services/
│   │   └── catalogClient.js          # HTTP client ke internal catalog-service
│   ├── validators/
│   │   └── trackerValidator.js       # Skema validasi Zod tracker
│   └── index.js                      # Entry point Express 5 & graceful shutdown
├── tests/
│   └── tracker.test.js               # Unit test status canonical, CRUD, & aktivitas (10/10 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
