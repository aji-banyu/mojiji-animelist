---
title: "Ringkasan Arsitektur Sistem"
sidebar_label: "Ringkasan Arsitektur"
sidebar_position: 1
description: "Gambaran menyeluruh arsitektur 6 microservices Express, Next.js static export, Caddy Reverse Proxy, isolasi jaringan Docker, Redis cache, dan PostgreSQL multi-schema."
tags: [architecture, backend, microservices, gateway, database, cache, docusaurus]
---

# Ringkasan Arsitektur Sistem

* **Pemilik Dokumen:** Tim Backend & Arsitektur Mojiji AnimeList
* **Status:** Terverifikasi terhadap rilis final Production **`v1.2.0`** (`https://mojiji.web.id`)

---

## 1. Gambaran Umum

Mojiji AnimeList adalah aplikasi web pelacakan anime dan manga yang dirancang menggunakan arsitektur **microservices ringan** di balik **Caddy Reverse Proxy** dan **API Gateway** tunggal pada host VPS 2 GB RAM.

Frontend dibangun menggunakan **Next.js Static Export** (`output: "export"`) yang disajikan langsung sebagai berkas statis oleh Caddy, sementara seluruh trafik API (`/api/*`) diteruskan melalui `api-gateway` ke 5 layanan domain terpisah (`user-service`, `catalog-service`, `tracker-service`, `interaction-service`, dan `notification-service`).

```mermaid
flowchart TB
    Browser["Browser / PWA + Service Worker (/sw.js)"] -->|HTTPS :443 mojiji.web.id| Caddy["Caddy Reverse Proxy"]
    Caddy -->|Static Assets /srv/production| Web["Next.js Static Export (apps/web)"]
    Caddy -->|/api/*| GW["API Gateway (:5000 / :4000)"]

    GW -->|/api/auth, /api/users| UserSvc["User Service (:5001 / :4001)"]
    GW -->|/api/catalog| CatalogSvc["Catalog Service (:5002 / :4002)"]
    GW -->|/api/tracker| TrackerSvc["Tracker Service (:5003 / :4003)"]
    GW -->|/api/comments, /api/interaction| InteractSvc["Interaction Service (:5004 / :4004)"]
    GW -->|/api/notifications, /api/notification| NotifSvc["Notification Service (:5005 / :4005)"]

    TrackerSvc -.->|/internal/catalog/* + x-internal-key| CatalogSvc
    InteractSvc -.->|GET /api/users/public-profiles| UserSvc
    GW --> Redis["Upstash Redis (Cache & JWT Blacklist)"]
    UserSvc --> Redis
    CatalogSvc --> Redis
    CatalogSvc -->|Max 4 req/s| Tenrai["Tenrai API v1"]

    UserSvc -->|Pool max 3| PG["Supabase PostgreSQL (4 Logical Schemas)"]
    TrackerSvc -->|Pool max 3| PG
    InteractSvc -->|Pool max 3| PG
    NotifSvc -->|Pool max 3| PG
    NotifSvc -->|VAPID ES256 + aes128gcm| Push["Web Push Service (FCM / Mozilla)"]
```

---

## 2. Tanggung Jawab Layanan & Alokasi Port

Seluruh port microservice bersifat internal dalam jaringan Docker (`mojiji_prod_internal` untuk Production dan `compose_default` untuk ingress Caddy/Staging) dan tidak dipublikasikan ke internet; hanya port `22`, `80`, dan `443` yang terbuka pada host VPS.

| Layanan | Direktori | Port Production | Port Staging / Lokal | Penyimpanan / Upstream | Tanggung Jawab Utama |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **API Gateway** | `services/api-gateway` | `5000` | `4000` | Stateless + Redis Blacklist | Entry point `/api/*`, sanitasi header (`sanitizeHeaders`), verifikasi JWT cookie (`mj_session`/`mojiji_session`) atau Bearer, cek blacklist token logout Redis, proteksi rute privat & mutasi komentar (`requireAuthForMutations`), dan injeksi `x-user-*` + `x-internal-key`. |
| **User Service** | `services/user-service` | `5001` | `4001` | PostgreSQL (`user_service`) + Redis | Registrasi (`bcryptjs` cost 10), normalisasi email lowercase, login/logout cookie `HttpOnly` + pencabutan JWT Redis, rate limit login (15/15m), profil kustom `PATCH /api/users/me`, unggah media biner `user_media` (`2 MB`, magic bytes), dan `GET /api/users/public-profiles`. |
| **Catalog Service** | `services/catalog-service` | `5002` | `4002` | Upstash Redis + Tenrai API | Pencarian & detail anime/manga, adapter normalisasi metadata, antrean rate limit Tenrai (`4 req/detik`) + 1x retry error jaringan, cache TTL + stale fallback, serta rute internal `/internal/catalog/*`. |
| **Tracker Service** | `services/tracker-service` | `5003` | `4003` | PostgreSQL (`tracker_service`) + Catalog Internal | Manajemen watchlist (`GET`/`POST`/`PATCH`/`DELETE`), increment progres `+1`, status canonical lowercase, log historis `tracker_activities` (`GET`/`DELETE /activities`), dan isolasi kepemilikan data per `user_id`. |
| **Interaction Service** | `services/interaction-service` | `5004` | `4004` | PostgreSQL (`interaction_service`) + User Service | Komentar publik & thread balasan (`parent_id`), SSE stream realtime (`/stream`), riwayat komentar profil (`/me`), pengayaan profil publik, sanitasi XSS + anti-spam 5/menit, dan hapus milik sendiri. |
| **Notification Service** | `services/notification-service` | `5005` | `4005` | PostgreSQL (`notification_service`) + Web Push | Penyajian `VAPID_PUBLIC_KEY`, UPSERT Web Push subscription, CRUD pengingat (`remindAt >= +1m`), serta background worker polling 60 detik (`LIMIT 50`, auto-cleanup `404`/`410`). |

---

## 3. Prinsip Keamanan & Isolasi Lintas Service

1. **Zero-Trust Header Eksternal:** `api-gateway` membersihkan seluruh header `x-user-id`, `x-user-name`, `x-user-email`, dan `x-internal-key` dari klien eksternal sebelum memverifikasi JWT dan menyuntikkan identitas resmi ke downstream.
2. **Otorisasi Internal Fail-Closed:** Komunikasi downstream dilindungi `x-internal-key`. Pada lingkungan `production`, middleware internal menerapkan mode *fail-closed* (menolak permintaan bila `INTERNAL_KEY` belum terkonfigurasi).
3. **Isolasi Kepemilikan Data (*Multi-Tenancy*):** Seluruh operasi baca/ubah/hapus data personal di `tracker-service`, `interaction-service`, dan `notification-service` memverifikasi kepemilikan terhadap `x-user-id` dari gateway dan mengembalikan `404 NOT_FOUND` untuk upaya akses lintas pengguna.
4. **Logical Schema Separation:** Empat skema PostgreSQL (`user_service`, `tracker_service`, `interaction_service`, `notification_service`) terisolasi tanpa *cross-service foreign key*, dikelola sepenuhnya melalui migrasi bernomor `dbmate` (`001`–`008`), dengan 0 runtime DDL di kode aplikasi.
5. **Ketahanan Koneksi Database & Upstream:** Keempat service ber-database menerapkan `keepAlive`, `idleTimeoutMillis: 15000`, `connectionTimeoutMillis: 5000`, dan 1x *transient retry* saat koneksi pooler Supabase terputus, sementara `catalog-service` melakukan 1x retry error jaringan (tanpa mengulang `429`).

---

## 4. Strategi Caching, Rate Limiting, & Sumber Daya VPS

* **Caching Catalog (`catalog-service`):**
  * Pencarian (`TTL_SEARCH`): `3600 detik` (1 jam)
  * Detail (`TTL_DETAIL`): `86400 detik` (24 jam)
  * Cadangan *stale* (`TTL_STALE`): `604800 detik` (7 hari) untuk *graceful degradation* saat upstream Tenrai mengalami gangguan.
  * Isolasi prefix Redis: `mojiji_local:` (lokal), `mojiji_staging:` (staging), dan `mojiji_prod:` (production).
* **Batas Memori & Pool Koneksi:**
  * Setiap kontainer Node.js dibatasi `mem_limit: 96m` dengan `NODE_OPTIONS="--max-old-space-size=64"` dan berjalan sebagai non-root `USER node`.
  * Setiap service ber-database mengunci pool koneksi `max: 3` (`4 x 3 = 12` koneksi maksimum per lingkungan, aman di bawah batas 15 koneksi Session Pooler Supabase).
* **Graceful Shutdown:** Seluruh 6 service menangani sinyal `SIGTERM` dan `SIGINT` untuk menutup HTTP server, pool PostgreSQL, klien Redis, dan scheduler pengingat secara bersih.

---

## 5. Rujukan Dokumentasi Terkait

* Pengantar & Peta API: [docs/api/README.md](../api/README.md)
* Kontrak API Inti: [docs/api/api-contract-mvp.md](../api/api-contract-mvp.md)
* Kontrak API Komentar: [docs/api/interaction.md](../api/interaction.md)
* Kontrak API Notifikasi & Reminder: [docs/api/notification.md](../api/notification.md)
* Audit Keamanan Backend: [docs/api/keamanan.md](../api/keamanan.md)
* Performa Cache & Batas Free Hosting: [docs/api/performa-dan-batas-hosting.md](../api/performa-dan-batas-hosting.md)
* Uji Routing Gateway Production: [docs/api/hasil-uji-routing-production.md](../api/hasil-uji-routing-production.md)
* Cek Akhir Backend Production (`v1.2.0`): [docs/api/cek-akhir-production.md](../api/cek-akhir-production.md)
* Technical Review Lintas Service: [docs/architecture/technical-review.md](./technical-review.md)
* Catatan Keputusan Arsitektur & Pelajaran Teknis: [docs/architecture/keputusan.md](./keputusan.md)
* Skema Database Lengkap Sprint 2: [docs/database/skema-sprint2.md](../database/skema-sprint2.md)
* Review Migrasi Production (`004`–`008`): [docs/database/review-migrasi-production.md](../database/review-migrasi-production.md)
* Konfigurasi Produksi Backend: [docs/deployment/konfigurasi-produksi.md](../deployment/konfigurasi-produksi.md)
