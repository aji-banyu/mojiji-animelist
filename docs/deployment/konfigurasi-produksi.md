---
title: "Handoff Konfigurasi Produksi Backend"
sidebar_label: "Handoff Produksi Backend"
sidebar_position: 14
description: "Serah terima konfigurasi produksi 6 microservices backend, matriks env Staging vs Production, batas pool koneksi DB max: 3, dan kebijakan fail-closed PROD_INTERNAL_KEY."
tags: [infrastruktur, backend, devops, production, handoff, config, sprint-2]
---

# Handoff Konfigurasi Produksi Backend

Dokumen ini merupakan serah terima teknis (*Engineering Handoff*) konfigurasi lingkungan produksi (**Production Environment**) untuk seluruh **6 microservices backend** Mojiji AnimeList (`api-gateway`, `user-service`, `catalog-service`, `tracker-service`, **`interaction-service`**, dan **`notification-service`**) dari Backend Engineering ke DevOps guna pengoperasian penuh Production.

---

## 1. Lembar Informasi Handoff

| Parameter | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Mojiji AnimeList |
| **Lingkup Layanan** | 6 Microservices Backend (`api-gateway`, `user`, `catalog`, `tracker`, `interaction`, `notification`) |
| **Pengirim (*Sender*)** | Syafii (Backend) |
| **Penerima (*Receiver*)** | Aji (DevOps Engineer) |
| **Tembusan (*CC*)** | Ryan (DBA), Nadia (QA) |
| **Status Handoff** | **Selesai & Live Production Final (`v1.2.0`, 6 Microservices aktif di `https://mojiji.web.id`)** |
| **Pembaruan Terakhir** | 29 Desember 2026 (selaras rilis final `v1.2.0` + aktifnya pencabutan JWT Redis saat logout) |

---

## 2. Diagram Alur Handoff Antar-Peran Tim

```mermaid
sequenceDiagram
    autonumber
    actor BE as Syafii (Backend)
    actor DBA as Ryan (DBA)
    actor DevOps as Aji (DevOps)
    participant VPS as Peladen VPS (/home/aji/mojiji-production)
    participant GH as GitHub Actions (production.yml)

    BE->>DevOps: Serahkan konfigurasi produksi 6 service + VAPID + logging dasar
    DBA->>DevOps: Verifikasi migrasi 001-008 siap dijalankan otomatis oleh pipeline

    activate DevOps
    DevOps->>GH: Pastikan GitHub Secrets PROD_* (DB, Redis, JWT, INTERNAL_KEY, VAPID_*) terisi
    GH->>VPS: Build 6 image GHCR + transfer infra/, database/, frontend-build-prod/
    GH->>VPS: Tulis /home/aji/mojiji-production/.env (chmod 600)
    GH->>VPS: Pre-migration pg_dump + dbmate up (001-008)
    GH->>VPS: docker compose -p mojiji-prod up -d (port internal 5000-5005)
    deactivate DevOps

    Note over DevOps,GH: Rilis Penuh 6 Microservices Live di https://mojiji.web.id
```

---

## 3. Matriks Perbedaan Konfigurasi Production vs Staging (6 Service)

Seluruh nilai rahasia dan prefix antara Production dan Staging **wajib terpisah 100%** (sesuai `.github/workflows/production.yml` dan `docs/deployment/secrets.md`):

| Variabel Lingkungan | Production (`main`) | Staging (`develop`) | Dipakai Oleh |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | `production` | `staging` | Semua 6 service |
| `NODE_ENV` | `production` | `production` | Semua 6 service |
| `DATABASE_URL` | `PROD_DATABASE_URL` (Supabase #2) | `STAGING_DATABASE_URL` (Supabase #1) | `user`, `tracker`, `interaction`, `notification`, `migrate` |
| `REDIS_URL` | `PROD_REDIS_URL` (Upstash) | `STAGING_REDIS_URL` (Upstash) | `api-gateway`, `user`, `catalog` |
| `REDIS_KEY_PREFIX` | `mojiji_prod:` | `mojiji_staging:` | Isolasi key cache & pencabutan JWT Redis |
| `COOKIE_NAME` | `mj_session` | `mojiji_session` | `api-gateway`, `user-service` |
| `JWT_SECRET` | `PROD_JWT_SECRET` | `STAGING_JWT_SECRET` | `api-gateway`, `user-service` |
| `INTERNAL_KEY` | `PROD_INTERNAL_KEY` | `INTERNAL_KEY` | Semua 6 service (anti-bypass internal) |
| `TENRAI_BASE_URL` | `https://api.tenrai.org/v1` | `https://api.tenrai.org/v1` | `catalog-service` |
| `PORT_GATEWAY` | `5000` | `4000` | `api-gateway` |
| `PORT_USER` | `5001` | `4001` | `user-service` |
| `PORT_CATALOG` | `5002` | `4002` | `catalog-service` |
| `PORT_TRACKER` | `5003` | `4003` | `tracker-service` |
| `PORT_INTERACTION` | `5004` | `4004` | `interaction-service` |
| `PORT_NOTIFICATION` | `5005` | `4005` | `notification-service` |
| `VAPID_PUBLIC_KEY` | `PROD_VAPID_PUBLIC_KEY` | `STAGING_VAPID_PUBLIC_KEY` | `notification-service` & Frontend build (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`) |
| `VAPID_PRIVATE_KEY` | `PROD_VAPID_PRIVATE_KEY` | `STAGING_VAPID_PRIVATE_KEY` | `notification-service` (rahasia, tidak pernah ke Frontend/log) |
| `VAPID_SUBJECT` | `PROD_VAPID_SUBJECT` (`mailto:admin@mojiji.web.id`) | `STAGING_VAPID_SUBJECT` | `notification-service` |

---

## 4. Template Konfigurasi `/home/aji/mojiji-production/.env` (Disuntikkan oleh `production.yml`)

Nilai rahasia asli disuntikkan otomatis oleh GitHub Actions Secrets saat deploy ke `main` dengan izin berkas **`chmod 600 .env`** (selaras dengan `.env.server.example` & `infra/compose/docker-compose.prod.yml`):

```ini
# ==========================================
# PRODUCTION ENVIRONMENT - MOJIJI ANIMELIST
# ==========================================
APP_ENV=production
NODE_ENV=production

# Database Supabase Production (Session Pooler IPv4)
DATABASE_URL=postgres://postgres.<project-ref-prod>:<PASSWORD_PROD>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require

# Upstash Redis Cache Production (Isolasi Prefix mojiji_prod:)
REDIS_URL=rediss://default:<UPSTASH_PASSWORD_PROD>@<UPSTASH_ENDPOINT_PROD>.upstash.io:6379
REDIS_KEY_PREFIX=mojiji_prod:

# Provider Katalog Tenrai API v1
TENRAI_BASE_URL=https://api.tenrai.org/v1

# Keamanan Sesi & Komunikasi Internal (Generate: openssl rand -hex 32)
JWT_SECRET=<PROD_JWT_SECRET_DARI_GITHUB_SECRETS>
INTERNAL_KEY=<PROD_INTERNAL_KEY_DARI_GITHUB_SECRETS>
COOKIE_NAME=mj_session

# Port Microservices Internal Production (jaringan docker compose_default)
PORT_GATEWAY=5000
PORT_USER=5001
PORT_CATALOG=5002
PORT_TRACKER=5003
PORT_INTERACTION=5004
PORT_NOTIFICATION=5005

# Web Push Notifications VAPID Production (Pasangan kunci terpisah dari Staging)
VAPID_PUBLIC_KEY=<PROD_VAPID_PUBLIC_KEY_DARI_GITHUB_SECRETS>
VAPID_PRIVATE_KEY=<PROD_VAPID_PRIVATE_KEY_DARI_GITHUB_SECRETS>
VAPID_SUBJECT=mailto:admin@mojiji.web.id
```

:::danger[Keamanan Rahasia Produksi]
Jangan pernah menaruh nilai asli `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `INTERNAL_KEY`, maupun `VAPID_PRIVATE_KEY` ke dalam repositori Git. Seluruh pasangan kunci VAPID Production wajib berbeda dari pasangan kunci VAPID Staging.
:::

---

## 5. Verifikasi Batas Memori, Pool Koneksi, & Hardening Sprint 2

Hasil verifikasi terhadap `infra/compose/docker-compose.prod.yml`, `services/interaction-service`, dan `services/notification-service`:

1. **Container Memory Limit (`mem_limit: 96m`):**
   * Seluruh 6 service backend pada `docker-compose.prod.yml` (termasuk `interaction-service` dan `notification-service`) dibatasi maksimal **96 MiB RAM** per kontainer (`6 x 96 MiB = 576 MiB` batas teoritis maksimum, aman untuk VPS 2 GB bersama stack Staging).
2. **Node.js V8 Heap Limit (`NODE_OPTIONS`):**
   * Kedua Dockerfile (`services/interaction-service/Dockerfile` & `services/notification-service/Dockerfile`) serta `docker-compose.prod.yml` menetapkan `NODE_OPTIONS="--max-old-space-size=64"`, memakai `node:20-alpine`, `npm ci --omit=dev`, dan berjalan sebagai non-root `USER node`.
3. **Database Connection Pool (`max: 3` per service DB):**
   * Keempat service ber-database (`user-service`, `tracker-service`, `interaction-service`, `notification-service`) mengunci `max: 3` koneksi pada `src/config/db.js`.
   * Total maksimal koneksi aktif dari seluruh stack produksi adalah **`4 x 3 = 12` koneksi**, aman di bawah plafon 15 koneksi Session Pooler Supabase.
4. **Hardening Produksi `interaction-service` & `notification-service`:**
   * **Nonaktifkan In-Memory Fallback di Staging/Production:** `services/interaction-service/src/controllers/commentController.js` kini membatasi fallback `inMemoryComments` hanya pada lingkungan lokal/dev (`APP_ENV !== "production" && APP_ENV !== "staging"`), sehingga gangguan database di produksi tidak pernah diam-diam menulis data ke RAM sementara.
   * **Logging Dasar Aman (*Basic Request & Startup Logging*):** Kedua service kini mencatat ringkasan konfigurasi startup (`env`, `port`, `poolMax=3`, `internalKey`, `vapidConfigured`) dan log permintaan HTTP dasar (`METHOD PATH -> STATUS (DURATIONms)`) tanpa mencatat noise `/health`, cookie, header rahasia, kunci VAPID, maupun request body.
   * **Kebijakan Fail-Closed `INTERNAL_KEY` di Production:** Seluruh middleware internal dan jalur header gateway `user-service` menolak permintaan bila `PROD_INTERNAL_KEY` kosong di lingkungan `production`, sehingga variabel `PROD_INTERNAL_KEY` di GitHub Secrets bersifat wajib.
   * **Healthcheck Docker & Gateway:** Seluruh service mengekspos `/health` internal serta rute publik via Gateway (`/api/health`, `/api/auth/health`, `/api/users/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`).
   * **Isolasi Port & Jaringan:** Tidak ada port microservice (`5000`–`5005`) yang dipublikasikan ke internet; trafik publik masuk melalui Caddy (`:80`/`:443`) ke `api-gateway` lewat `compose_default`, sedangkan komunikasi internal 6 service Production diisolasi di jaringan **`mojiji_prod_internal`**.

---

## 6. Prosedur Verifikasi `/health` Setelah Deploy Production

Setelah menjalankan workflow `production.yml`, verifikasi kesehatan seluruh 6 service:

```bash
# Verifikasi internal di dalam host VPS (kontainer mojiji-prod)
docker compose -p mojiji-prod ps

# Verifikasi publik melalui Caddy -> API Gateway Production (https://mojiji.web.id)
curl -fsS https://mojiji.web.id/api/health
curl -fsS https://mojiji.web.id/api/auth/health
curl -fsS https://mojiji.web.id/api/catalog/health
curl -fsS https://mojiji.web.id/api/comments/health
curl -fsS https://mojiji.web.id/api/notifications/health
curl -fsS https://mojiji.web.id/api/notifications/public-key
```

Respons yang diharapkan:
* `/api/health` → `{"status":"ok","service":"api-gateway","message":"API Gateway is running"}`
* `/api/auth/health` → `{"status":"ok","service":"user-service","message":"User Service is running"}`
* `/api/catalog/health` → `{"status":"ok","service":"catalog-service","message":"Catalog Service is running"}`
* `/api/comments/health` → `{"status":"ok","service":"interaction-service","message":"Interaction Service is running"}`
* `/api/notifications/health` → `{"status":"ok","service":"notification-service","message":"Notification Service is running"}`
* `/api/notifications/public-key` → `{"success":true,"data":{"publicKey":"..."}}` (berbeda dari Staging)

---

## 7. Checklist Handoff ke DevOps

- [x] Daftar variabel environment produksi untuk `interaction-service` & `notification-service` (`DATABASE_URL`, `REDIS_KEY_PREFIX=mojiji_prod:`, `INTERNAL_KEY`, `PORT_INTERACTION=5004`, `PORT_NOTIFICATION=5005`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) selaras 100% dengan `.github/workflows/production.yml` dan `infra/compose/docker-compose.prod.yml`.
- [x] Batas memori (`mem_limit: 96m`, `NODE_OPTIONS=--max-old-space-size=64`) dan batas pool DB (`max: 3`, total 12 koneksi) terverifikasi.
- [x] Logging dasar aman dan nonaktifnya dev in-memory fallback di lingkungan produksi sudah diterapkan & teruji.
- [x] Review migrasi (`004–008`) & kesiapan pre-migration `pg_dump` + `dbmate up` otomatis di Production selesai ([`review-migrasi-production.md`](../database/review-migrasi-production.md)).
- [x] **Verifikasi Deploy Production:** Seluruh GitHub Secrets `PROD_*` (termasuk `PROD_INTERNAL_KEY` dan `PROD_VAPID_*` terpisah) telah terisi, rilis `v1.1.0` (`5b537d6`) hingga rilis final **`v1.2.0`** (`9778576`, termasuk pencabutan JWT Redis saat logout) berhasil deploy otomatis (`pg_dump` + migrasi `001–008`), dan keenam `/health` serta `/api/notifications/public-key` live di `https://mojiji.web.id`.
