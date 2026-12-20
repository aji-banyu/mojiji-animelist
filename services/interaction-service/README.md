# Mojiji AnimeList — Interaction Service (`services/interaction-service`)

Microservice komentar publik, balasan berulir (*threaded replies* 1-tingkat), riwayat komentar pengguna, serta pembaruan *real-time* via **Server-Sent Events (SSE)** untuk **Mojiji AnimeList**.

---

## Tanggung Jawab Utama

- **Komentar Publik & Balasan (`commentController`):** Membaca daftar komentar berpaginasi berdasarkan akar komentar (`totalRoots`, `replies[]`), menulis komentar baru (maks 500 karakter setelah trim), dan mendukung balasan melalui `parentId` (meratakan kedalaman bersarang ke komentar akar).
- **Keamanan & Anti-Spam (`commentValidator`, `rateLimiter`):** Melakukan HTML entity escaping untuk mitigasi XSS, menerapkan pembatasan anti-spam maks 5 komentar per menit per pengguna (`429 RATE_LIMITED`), memblokir in-memory fallback di staging/production, dan menegakkan *strict ownership* saat menghapus komentar.
- **Pengayaan Profil Publik (`userClient`):** Mengambil nama tampilan (`displayName`) dan `avatarUrl` penulis secara *best-effort* (timeout 2 detik) dari `GET /api/users/public-profiles` tanpa membocorkan data privat.
- **Streaming SSE:** Memancarkan event `comment_update` (`comment_created` / `comment_deleted`) serta heartbeat `: ping` setiap 25 detik ke klien pada halaman detail yang sama.

---

## Daftar Endpoint

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health`, `/api/health`, `/api/comments/health`, `/api/interaction/health` | Publik | Health check layanan |
| `GET` | `/api/comments/:mediaType/:malId` | Publik | Daftar komentar & balasan berpaginasi |
| `GET` | `/api/comments/:mediaType/:malId/stream` | Publik | Aliran Server-Sent Events komentar *real-time* |
| `GET` | `/api/comments/me` | Privat (`Gateway Auth`) | Riwayat komentar milik pengguna yang sedang login |
| `POST` | `/api/comments/:mediaType/:malId` | Privat (`Rate-limited`) | Buat komentar baru atau balasan (`parentId`) |
| `DELETE` | `/api/comments/:id` | Privat (`Ownership`) | Hapus komentar milik sendiri (`204 No Content`) |

*(Rute alias di bawah `/api/interaction/comments*` juga didukung penuh.)*

---

## Menjalankan & Menguji di Lokal

```bash
cd services/interaction-service
npm ci
npm start        # Menjalankan server pada PORT / PORT_INTERACTION (default 4004)
npm test         # Menjalankan unit & integrasi test (tests/comment.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_INTERACTION` | `4004` | Port HTTP Interaction Service (`5004` pada production) |
| `APP_ENV` | `local` | Menonaktifkan fallback in-memory pada `staging`/`production` |
| `DATABASE_URL` | — *(wajib)* | Connection string PostgreSQL (schema `interaction_service`) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci validasi akses mutasi & rute privat dari Gateway |
| `USER_SERVICE_URL` | OS-aware `:4001` | Base URL internal `user-service` untuk pengayaan profil |

---

## Struktur Direktori

```text
services/interaction-service/
├── src/
│   ├── config/
│   │   └── db.js                     # Pool pg (max: 3, keepAlive, 1x transient retry)
│   ├── controllers/
│   │   └── commentController.js      # CRUD komentar, replies, SSE stream, & profil enrich
│   ├── middlewares/
│   │   ├── authMiddleware.js         # Ekstrak x-user-id / x-user-name dari Gateway
│   │   ├── internalAuthMiddleware.js # Verifikasi x-internal-key (fail-closed prod)
│   │   └── rateLimiter.js            # Pembatas 5 komentar/menit per pengguna
│   ├── routes/
│   │   └── commentRoutes.js
│   ├── services/
│   │   └── userClient.js             # Lookup best-effort profil publik ke user-service
│   ├── validators/
│   │   └── commentValidator.js       # Validasi Zod & sanitasi HTML escape
│   └── index.js                      # Entry point Express 5 & graceful shutdown
├── tests/
│   └── comment.test.js               # Unit & integrasi komentar, replies, & profil (23/23 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
