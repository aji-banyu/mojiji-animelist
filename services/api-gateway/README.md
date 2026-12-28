# Mojiji AnimeList — API Gateway (`services/api-gateway`)

Pintu masuk tunggal (*single entry point*) untuk seluruh permintaan klien ke microservices backend **Mojiji AnimeList** berbasis **Express 5** dan **http-proxy-middleware**.

---

## Tanggung Jawab Utama

- **Sanitasi Anti-Spoofing (`sanitizeHeaders`):** Menghapus header internal (`x-user-id`, `x-user-name`, `x-user-email`, `x-internal-key`) yang dikirim klien eksternal sebelum diproses atau diteruskan ke microservice.
- **Verifikasi Sesi & Pencabutan Token (`extractSession`):** Memvalidasi JWT dari cookie sesi (`COOKIE_NAME`) maupun header `Authorization: Bearer <token>`, sekaligus memeriksa blacklist token pasca-logout di Redis (`auth:revoked:*`).
- **Gerbang Autentikasi (`requireAuth`, `requireAuthForMutations`):**
  - Rute privat (`/api/users/me`, `/api/tracker*`, `/api/comments/me`, `/api/notifications/subscriptions`, `/api/notifications/reminders*`) menolak akses tamu dengan `401 UNAUTHORIZED`.
  - Rute campuran komentar (`/api/comments*`, `/api/interaction*`) membolehkan `GET`/`HEAD`/`OPTIONS` publik dan mewajibkan login pada seluruh mutasi (`POST`/`PUT`/`PATCH`/`DELETE`).
- **Reverse Proxy & Injeksi Identitas:** Meneruskan request ke microservice tujuan sambil menyuntikkan header terverifikasi (`x-user-id`, `x-user-name`, `x-user-email`, dan `x-internal-key`).

---

## Port & Rute Forwarding

| Awalan Path Publik | Target Downstream | Port Lokal / Staging | Port Production | Proteksi Gateway |
| :--- | :--- | :---: | :---: | :--- |
| `/health`, `/api/health` | Self (`api-gateway`) | `4000` | `5000` | Publik |
| `/api/auth/*` | `user-service` | `4001` | `5001` | Publik |
| `/api/users/me*` | `user-service` | `4001` | `5001` | Wajib Login (`requireAuth`) |
| `/api/users/*` *(lainnya)* | `user-service` | `4001` | `5001` | Publik |
| `/api/catalog/*` | `catalog-service` | `4002` | `5002` | Publik |
| `/api/tracker*` | `tracker-service` | `4003` | `5003` | Wajib Login (`requireAuth`) |
| `/api/comments/me` | `interaction-service` | `4004` | `5004` | Wajib Login (`requireAuth`) |
| `/api/comments*`, `/api/interaction*` | `interaction-service` | `4004` | `5004` | `GET` Publik / Mutasi Wajib Login |
| `/api/notifications/public-key` | `notification-service` | `4005` | `5005` | Publik |
| `/api/notifications/subscriptions`, `/reminders*` | `notification-service` | `4005` | `5005` | Wajib Login (`requireAuth`) |

---

## Menjalankan & Menguji di Lokal

```bash
cd services/api-gateway
npm ci
npm start        # Menjalankan server pada PORT / PORT_GATEWAY (default 4000)
npm test         # Menjalankan unit test (tests/gateway.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_GATEWAY` | `4000` | Port HTTP API Gateway |
| `APP_ENV` | `local` | Menentukan mode CORS (`production`/`staging` menonaktifkan CORS lokal wildcard) |
| `JWT_SECRET` | — *(wajib)* | Kunci verifikasi JWT sesi pengguna |
| `COOKIE_NAME` | `mojiji_session` | Nama cookie sesi (`mj_session` pada production) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci otorisasi internal yang disuntikkan ke downstream |
| `REDIS_URL` | — | URL Redis untuk pengecekan token blacklist pasca-logout (*fail-open* jika kosong/offline) |
| `REDIS_KEY_PREFIX` | `mojiji_local:` | Prefix isolasi key Redis (`mojiji_staging:`, `mojiji_prod:`) |
| `USER_SERVICE_URL` | OS-aware `:4001` | Base URL internal `user-service` |
| `CATALOG_SERVICE_URL` | OS-aware `:4002` | Base URL internal `catalog-service` |
| `TRACKER_SERVICE_URL` | OS-aware `:4003` | Base URL internal `tracker-service` |
| `INTERACTION_SERVICE_URL` | OS-aware `:4004` | Base URL internal `interaction-service` |
| `NOTIFICATION_SERVICE_URL` | OS-aware `:4005` | Base URL internal `notification-service` |

---

## Struktur Direktori

```text
services/api-gateway/
├── src/
│   ├── config/
│   │   └── redis.js              # Klien Redis ioredis untuk cek token revocation
│   ├── middlewares/
│   │   └── authMiddleware.js     # sanitizeHeaders, extractSession, requireAuth, requireAuthForMutations
│   ├── services/
│   │   └── tokenBlacklist.js     # Ekstraksi token & pengecekan auth:revoked:* di Redis
│   └── index.js                  # Entry point Express 5, proxy routes, dan graceful shutdown
├── tests/
│   └── gateway.test.js           # Unit test middleware gateway & token revocation (8/8 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
