---
title: "Peta Environment & Manajemen Rahasia (MJ-035)"
sidebar_position: 1
tags: [infrastruktur, devops, environment, secrets, config, staging, production]
---

# Peta Lingkungan & Manajemen Rahasia (MJ-035)

Dokumen ini memetakan seluruh lingkungan komputasi (*environments*), topologi isolasi infrastruktur, kamus variabel konfigurasi, serta tata kelola pengelolaan rahasia (*secret management*) untuk proyek **Mojiji AnimeList** sesuai tiket **MJ-035**.

---

## 1. Topologi Arsitektur Tiga Lingkungan

Aplikasi Mojiji beroperasi dalam tiga zona lingkungan yang terisolasi secara ketat: **Lokal (*Development*)**, **Staging (*Pre-Production*)**, dan **Production (*Live Public*)**.

```mermaid
flowchart LR
    subgraph LOCAL ["1. Lingkungan Lokal (Dev)"]
        A1["Docker Desktop / Laptop"] --> A2["PostgreSQL Container :5432"]
        A1 --> A3["Redis Container :6379"]
        A1 --> A4["Next.js Dev :3000"]
    end

    subgraph STAGING ["2. Lingkungan Staging (develop)"]
        B1["VPS Host (Ubuntu 24.04 - Xeon Shared)"] --> B2["Supabase DB (mojiji-staging)"]
        B1 --> B3["Upstash Redis (mojiji_staging:)"]
        B1 --> B4["Caddy -> staging.mojiji.web.id"]
    end

    subgraph PROD ["3. Lingkungan Production (main)"]
        C1["VPS Host (Ubuntu 24.04 - Xeon Shared)"] --> C2["Supabase DB (mojiji-production)"]
        C1 --> C3["Upstash Redis (mojiji_prod:)"]
        C1 --> C4["Caddy -> mojiji.web.id"]
    end
```

---

## 2. Matriks Pemetaan Lingkungan Komputasi

Seluruh nilai rahasia, koneksi database, dan domain publik wajib dipisahkan agar aktivitas pengujian tidak mencemari data produksi:

| Parameter Konfigurasi | Lingkungan Lokal (*Dev*) | Lingkungan Staging (*develop*) | Lingkungan Production (*main*) |
| :--- | :--- | :--- | :--- |
| **Lokasi Peladen** | Komputer / Laptop Pengembang | Host VPS Ubuntu (`/home/aji/mojiji-staging`) | Host VPS Ubuntu (`/home/aji/mojiji-production`) |
| **Pemicu Rilis (CI/CD)** | Manual (`npm run dev` / Compose) | Otomatis saat PR di-merge ke `develop` | Otomatis saat PR di-merge ke `main` (atau `workflow_dispatch`) |
| **Alamat URL Publik** | `http://localhost:3000` | `https://staging.mojiji.web.id` | `https://mojiji.web.id` |
| **Port Internal Backend** | `4000–4005` | `4000–4005` | `5000–5005` |
| **Database PostgreSQL** | Kontainer Docker Lokal (`postgres:15-alpine`) | Supabase Project 1 (`mojiji-staging`) | Supabase Project 2 (`mojiji-production`) |
| **Cache & Session (Redis)** | Kontainer Docker Lokal (`redis:7-alpine`) | Upstash Cloud (`mojiji_staging:`) | Upstash Cloud (`mojiji_prod:`) |
| **Nama Cookie Sesi** | `mojiji_session` | `mojiji_session` | `mj_session` |
| **Logging Level** | `debug` (verbose di terminal) | `info` (tercatat di Docker logs) | `warn` / `error` (tercatat di Docker logs) |

> [!NOTE]
> Meskipun Staging dan Production berbagi satu peladen fisik VPS (Shared VPS 2 GB RAM), kedua lingkungan tersebut diisolasi secara total menggunakan Docker Compose Project terpisah (`mojiji-staging` dan `mojiji-prod`), jaringan internal terpisah, serta berkas `.env` yang berlainan.

---

## 3. Kamus Variabel Konfigurasi (`.env.example`)

Seluruh repositori wajib memiliki berkas `.env.example` di tingkat *root* dan sub-layanan tanpa memuat nilai rahasia asli:

```ini
# ==============================================================================
# Mojiji AnimeList - Environment Variable Template (.env.example)
# DILARANG MENYIMPAN NILAI RAHASIA / KREDENSIAL ASLI DI BERKAS INI
# ==============================================================================

# Identitas Lingkungan (local | staging | production)
APP_ENV=local

# Kredensial Database Postgres (Docker Lokal)
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=mojiji
DATABASE_URL=postgres://postgres:postgres@db:5432/mojiji?sslmode=disable

# Cache / Redis
REDIS_URL=redis://redis:6379
REDIS_KEY_PREFIX=mojiji_local:

# Integrasi Eksternal API Katalog Anime (Tenrai API v1)
TENRAI_BASE_URL=https://api.tenrai.org/v1

# Keamanan Sesi & Komunikasi Internal
JWT_SECRET=ganti_dengan_rahasia_lokal_anda
COOKIE_NAME=mojiji_session
INTERNAL_KEY=ganti_dengan_kunci_internal_rahasia

# Port 6 Microservices (Internal)
PORT_GATEWAY=4000
PORT_USER=4001
PORT_CATALOG=4002
PORT_TRACKER=4003
PORT_INTERACTION=4004
PORT_NOTIFICATION=4005

# Web Push Notifications (VAPID - Kosongkan di lokal jika tidak menguji push sungguhan)
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@mojiji.web.id
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
```

*Catatan:* Untuk template variabel server Staging dan Production (termasuk pemetaan port `5000–5005`), rujuk berkas `.env.server.example` di root repositori.

---

## 4. Kebijakan Manajemen Rahasia (*Secret Management Policy*)

Untuk menjamin keamanan kredensial dan mencegah kebocoran data (*credential leak*):

```mermaid
flowchart TD
    A["Sumber Nilai Rahasia"] --> B["1. Komputer Lokal: .env (Masuk .gitignore)"]
    A --> C["2. GitHub Actions: Repository Secrets (Terenkripsi)"]
    A --> D["3. Server VPS: /home/aji/mojiji-*/.env (Hak Akses chmod 600)"]
    
    B --> E["Dilarang Keras Commit ke Git Repo"]
    C --> F["Diinjeksi saat Pipeline Build / Deploy SSH"]
    D --> G["Hanya User 'aji' dan root yang Dapat Membaca"]
```

### A. Aturan Ketat Repositori Git
* **Pantangan Mutlak:** Dilarang keras menaruh kata sandi, URL database asli, kunci JWT, kunci privat VAPID, atau private key SSH di dalam file kode (`.js`, `.yml`, `.json`, `.md`).
* **Proteksi `.gitignore`:** Berkas `.env`, `.env.*` (kecuali `.env.example` dan `.env.server.example`), serta berkas kunci `.pem` / `.key` wajib terdaftar di `.gitignore`.

### B. Penyimpanan Rahasia di GitHub Secrets
Rahasia untuk akses VPS (`HOST_VPS`, `USERNAME_VPS`, `PORT_VPS`, `SSH_PRIVATE_KEY`), Staging (`STAGING_DATABASE_URL`, `STAGING_REDIS_URL`, `STAGING_JWT_SECRET`, `INTERNAL_KEY`, `STAGING_VAPID_*`), dan Production (`PROD_DATABASE_URL`, `PROD_REDIS_URL`, `PROD_JWT_SECRET`, `PROD_INTERNAL_KEY`, `PROD_VAPID_*`) dikelola di panel **GitHub Repository Settings > Secrets and variables > Actions**. Inventaris lengkap beserta prosedur rotasi kunci VAPID didokumentasikan pada [`secrets.md`](secrets.md).

### C. Keamanan Berkas di Peladen VPS Host
Di peladen VPS, berkas konfigurasi disimpan pada direktori terlindungi dengan hak akses terbatas yang ditegakkan otomatis oleh pipeline deploy:
```bash
# Mengunci izin berkas agar hanya bisa dibaca oleh pemilik akun (aji)
chmod 600 /home/aji/mojiji-staging/.env
chmod 600 /home/aji/mojiji-production/.env
```

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-035** (Minggu 4) dan pembaruan arsitektur 6 layanan Sprint 2.*
