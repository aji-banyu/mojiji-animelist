# Mojiji AnimeList — User Service (`services/user-service`)

Microservice autentikasi pengguna, pengelolaan profil, media avatar/banner biner, serta pencabutan sesi JWT untuk **Mojiji AnimeList** berbasis **Express 5**, **PostgreSQL (`pg`)**, dan **Redis (`ioredis`)**.

---

## Tanggung Jawab Utama

- **Autentikasi & Sesi (`authController`):** Registrasi (`bcrypt` cost 10, normalisasi email case-insensitive), login (cookie `httpOnly` JWT 7 hari dengan klaim unik `jti`), dan logout (`clearCookie` + pencabutan token JWT di Redis blacklist).
- **Rate Limiting Login:** Pembatasan maksimal 15 percobaan login per IP setiap 15 menit (`429 RATE_LIMITED`).
- **Profil & Media Biner (`mediaController`):** Pengambilan dan pembaruan profil terautentikasi (`displayName`, `bio`, `avatarUrl`, `bannerUrl`), unggah avatar/banner maks 2 MB dengan validasi magic bytes (`JPEG`/`PNG`/`WebP`), penyajian media aman (`X-Content-Type-Options: nosniff`), serta lookup profil publik batch tanpa membocorkan email atau kata sandi.
- **Ketahanan Database:** Pool PostgreSQL dibatasi `max: 3` koneksi dengan `keepAlive` dan 1x retry otomatis pada error koneksi transien.

---

## Daftar Endpoint

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health`, `/api/health`, `/api/auth/health`, `/api/users/health` | Publik | Health check layanan |
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (`201 Created`) |
| `POST` | `/api/auth/login` | Publik (Rate-limited) | Verifikasi kredensial & set cookie sesi JWT |
| `POST` | `/api/auth/logout` | Publik | Hapus cookie sesi & cabut token JWT di Redis |
| `GET` | `/api/users/me` | Privat (`requireAuth`) | Ambil profil pengguna yang sedang login |
| `PATCH` | `/api/users/me` | Privat (`requireAuth`) | Perbarui `displayName`, `bio`, `avatarUrl`, `bannerUrl` |
| `POST` | `/api/users/me/media?kind=avatar\|banner` | Privat (`requireAuth`) | Unggah gambar profil biner maks 2 MB |
| `GET` | `/api/users/media/:id` | Publik | Ambil file media profil dari PostgreSQL |
| `GET` | `/api/users/public-profiles?ids=...` | Publik / Internal | Batch profil ringkas publik (maks 100 UUID) |

---

## Menjalankan & Menguji di Lokal

```bash
cd services/user-service
npm ci
npm start        # Menjalankan server pada PORT / PORT_USER (default 4001)
npm test         # Menjalankan unit test (tests/user.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_USER` | `4001` | Port HTTP User Service (`5001` pada production) |
| `APP_ENV` | `local` | Menentukan flag `secure` cookie dan kebijakan *fail-closed* `INTERNAL_KEY` |
| `DATABASE_URL` | — *(wajib)* | Connection string PostgreSQL (mengakses schema `user_service`) |
| `JWT_SECRET` | — *(wajib)* | Kunci penandatanganan & verifikasi JWT |
| `COOKIE_NAME` | `mojiji_session` | Nama cookie sesi (`mj_session` pada production) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci validasi header gateway (`x-user-id`) |
| `REDIS_URL` | — | URL Redis untuk penulisan key pencabutan token (`auth:revoked:*`) |
| `REDIS_KEY_PREFIX` | `mojiji_local:` | Prefix isolasi key Redis per lingkungan |

---

## Struktur Direktori

```text
services/user-service/
├── src/
│   ├── config/
│   │   ├── db.js                  # Pool pg (max: 3, keepAlive, 1x transient retry)
│   │   └── redis.js               # Klien Redis ioredis untuk token revocation
│   ├── controllers/
│   │   ├── authController.js      # Register, login, logout, me, public-profiles
│   │   └── mediaController.js     # Upload & fetch avatar/banner biner
│   ├── middlewares/
│   │   └── authMiddleware.js      # Verifikasi JWT + cek blacklist Redis / header internal
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   └── tokenBlacklist.js      # Penulisan & pengecekan auth:revoked:* di Redis
│   ├── validators/
│   │   └── authValidator.js       # Skema Zod register, login, & update profil
│   └── index.js                   # Entry point Express 5 & graceful shutdown
├── tests/
│   └── user.test.js               # Unit test auth, profil, media, & logout blacklist (13/13 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
