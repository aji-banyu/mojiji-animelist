# Mojiji AnimeList — Catalog Service (`services/catalog-service`)

Microservice penyedia data katalog anime dan manga yang membungkus API eksternal **Tenrai API v1** dengan normalisasi adapter, pembatas kecepatan antrean (`4 req/detik`), dan caching bertingkat **Redis (Upstash)**.

---

## Tanggung Jawab Utama

- **Pencarian & Detail Katalog (`catalogController`):** Menyediakan endpoint pencarian (`anime`/`manga`) serta detail lengkap termasuk sinopsis, skor, genre, studio/author, karakter, staf, lagu tema, dan relasi.
- **Adapter Normalisasi (`catalogAdapter`):** Menyeragamkan respons eksternal menjadi kontrak JSON Mojiji yang konsisten dan aman tanpa membocorkan struktur mentah penyedia eksternal.
- **Cache-Aside & Stale Fallback (`cacheService`):**
  - Search cache TTL `3600` detik (1 jam), detail cache TTL `86400` detik (24 jam), dan cadangan `:stale` `604800` detik (7 hari).
  - Menyertakan header `X-Cache` (`HIT`, `MISS`, `STALE`) pada respons publik.
- **Rate Limiter & Ketahanan Upstream (`tenraiClient`):** `RateLimitedQueue(4)` menjaga batas maks 4 permintaan/detik ke Tenrai, 1x retry otomatis pada error jaringan sesaat, tidak mengulang `429 Too Many Requests`, serta memutus request menggantung melalui timeout `8000 ms` (`504 GATEWAY_TIMEOUT`).
- **Endpoint Internal:** Melayani `GET /internal/catalog/:type/:malId` untuk `tracker-service` dengan verifikasi `x-internal-key`.

---

## Daftar Endpoint

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health`, `/api/health`, `/api/catalog/health` | Publik | Health check layanan |
| `GET` | `/api/catalog/search?type=anime\|manga&q=...&page=1&limit=20` | Publik | Pencarian katalog dengan Redis cache |
| `GET` | `/api/catalog/:type/:malId` | Publik | Detail lengkap satu item anime/manga |
| `GET` | `/internal/catalog/:type/:malId` | Internal (`verifyInternalKey`) | Detail katalog tervalidasi untuk `tracker-service` |

---

## Menjalankan & Menguji di Lokal

```bash
cd services/catalog-service
npm ci
npm start        # Menjalankan server pada PORT / PORT_CATALOG (default 4002)
npm test         # Menjalankan unit test (tests/catalog.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_CATALOG` | `4002` | Port HTTP Catalog Service (`5002` pada production) |
| `APP_ENV` | `local` | Kebijakan *fail-closed* `INTERNAL_KEY` di production |
| `TENRAI_BASE_URL` | `https://api.tenrai.org/v1` | Base URL penyedia data katalog eksternal |
| `REDIS_URL` | `redis://localhost:6379` | URL Redis untuk cache & cadangan `:stale` |
| `REDIS_KEY_PREFIX` | `mojiji_local:` | Prefix isolasi key Redis (`mojiji_staging:`, `mojiji_prod:`) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci akses internal rute `/internal/catalog/*` |

---

## Struktur Direktori

```text
services/catalog-service/
├── src/
│   ├── adapters/
│   │   └── catalogAdapter.js         # Normalisasi metadata anime/manga dari Tenrai
│   ├── config/
│   │   └── redis.js                  # Klien Redis ioredis + graceful degradation
│   ├── controllers/
│   │   └── catalogController.js      # Logika search, detail, & stale cache fallback
│   ├── middlewares/
│   │   └── internalAuthMiddleware.js # Verifikasi header x-internal-key
│   ├── routes/
│   │   ├── catalogRoutes.js
│   │   └── internalCatalogRoutes.js
│   ├── services/
│   │   ├── cacheService.js           # Pembacaan/penulisan cache & key :stale
│   │   └── tenraiClient.js           # RateLimitedQueue(4), timeout 8s, retry non-429
│   └── index.js                      # Entry point Express 5 & graceful shutdown
├── tests/
│   └── catalog.test.js               # Unit test adapter, internal auth, & Tenrai/stale (10/10 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
