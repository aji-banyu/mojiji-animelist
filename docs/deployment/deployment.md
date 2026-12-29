---
title: "Panduan Deployment, CI/CD Zero-Build & SOP Server"
sidebar_label: "Pipeline CI/CD & Deploy"
sidebar_position: 10
slug: /deployment/deployment
description: "SOP arsitektur Zero-Build on VPS, alur pipeline staging.yml, production.yml, docs.yml, filter paths-ignore, penanganan cache Caddy, log, dan rollback."
tags: [infrastruktur, devops, deployment, cicd, zero-build, github-actions, rollback, logs, staging, production]
---

# Panduan Deployment, CI/CD Zero-Build & SOP Server

Dokumen ini merupakan panduan operasional standar (*Standard Operating Procedure / SOP*) bagi seluruh anggota tim pengembang **Mojiji AnimeList** (DevOps, Backend, DBA, Frontend, QA). Panduan ini memuat tata letak arsitektur server VPS final (rilis **`v1.2.0`**: 6 microservices Staging, 6 microservices Production, Caddy Ingress, serta portal dokumentasi GitHub Pages), alur otomatisasi deployment CI/CD tanpa beban di server (*Zero-Build Architecture*), filter `paths-ignore`, penanganan *caching* & *hot-reload* web server, prosedur tanggap darurat (*rollback*), serta tata cara penelusuran log sistem.

---

## 1. Arsitektur Peladen (Server VPS) & Tata Letak Direktori

Peladen VPS Mojiji menggunakan sistem operasi **Ubuntu 24.04 LTS (x86_64)** pada kluster **Xeon Shared (NAT VPS)** dengan spesifikasi **2 vCPU Cores, 2 GB RAM fisik, 2 GB Swap, dan 20 GB NVMe Disk**. Seluruh beban kerja aplikasi dijalankan di dalam kontainer Docker yang diisolasi per lingkungan (*staging* dan *production*).

### A. Kebijakan Keamanan Port Jaringan (Firewall UFW & Isolasi Docker)
* **Port Publik Terbuka:** Hanya port **22** (SSH internal penerima NAT `21185`), **80** (HTTP), dan **443** (HTTPS).
* **Port Internal (Tertutup dari Internet):** Port 6 microservices Staging (`4000–4005`) dan Production (`5000–5005`) **dilarang keras** dipublikasikan ke internet (*no host binding*).
* **Isolasi Jaringan Container:**
  * Caddy Reverse Proxy dan API Gateway terhubung ke jaringan Docker eksternal **`compose_default`**.
  * Keenam microservices Production berkomunikasi antar-service melalui jaringan internal terisolasi **`mojiji_prod_internal`** pada `docker-compose.prod.yml` dengan nama container eksplisit (`mojiji_<service>_server_production`), sehingga trafik internal Production tidak pernah bersinggungan dengan container Staging.

### B. Struktur Direktori Server di Host VPS (`/home/aji/`)

```text
/home/aji/
├── mojiji-staging/                    # Lingkungan Staging (staging.mojiji.web.id)
│   ├── .env                           # Konfigurasi secret staging (chmod 600, port 4000-4005)
│   ├── .last_good_tag                 # Tag GHCR stabil terakhir untuk auto/manual rollback
│   ├── infra/
│   │   ├── compose/
│   │   │   └── docker-compose.server.yml  # 6 Microservices staging & Ingress Caddy
│   │   └── caddy/
│   │       └── Caddyfile              # Konfigurasi dual-ingress reverse proxy & auto SSL
│   └── frontend-build/                # Direktori mount /srv untuk Caddy
│       ├── (file statis staging)      # HTML/JS/CSS staging (staging.mojiji.web.id)
│       └── production/                # Mount /srv/production untuk mojiji.web.id
│
└── mojiji-production/                 # Lingkungan Production (mojiji.web.id)
    ├── .env                           # Konfigurasi secret production (chmod 600, port 5000-5005)
    ├── .last_good_tag                 # Tag GHCR stabil terakhir untuk auto/manual rollback
    ├── infra/
    │   └── compose/
    │       └── docker-compose.prod.yml # 6 Microservices backend production (tanpa Caddy duplikat)
    ├── frontend-build-prod/           # Berkas statis ekspor Next.js produksi dari CI/CD
    └── backups/                       # Repositori Backup Otomatis Database Pre-Migration
        └── mojiji_prod_backup_YYYYMMDD_HHMMSS.sql
```

---

## 2. Diagram Alur CI/CD Zero-Build Pipeline

Prinsip utama arsitektur deployment Mojiji AnimeList adalah **Zero-Build on VPS**. Server VPS berkapasitas 2 GB RAM **tidak pernah** menjalankan proses kompilasi berat seperti `docker build` atau `npm run build`. Seluruh kompilasi diselesaikan oleh runner GitHub Actions di cloud.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / QA
    participant GH as GitHub Repo (develop/main)
    participant GHA as GitHub Actions Runner (Cloud)
    participant GHCR as GitHub Container Registry (ghcr.io)
    participant VPS as Peladen VPS (mojiji-1966)
    participant DB as Supabase PostgreSQL

    Dev->>GH: Merge Pull Request (Ke develop / main)
    GH->>GHA: Trigger Pipeline Deployment
    Note over GHA: 1. Jalankan Linter & Unit Test<br/>2. docker build 6 Microservices (Sprint 2)<br/>3. npm run build (Next.js Static Export)
    GHA->>GHCR: Push Docker Images (:staging-<sha> atau :latest)
    GHA->>VPS: Kirim File Statis Web & Salin Compose via SSH / rsync
    
    activate VPS
    Note over VPS: Eksekusi deploy.sh
    VPS->>DB: Jalankan Migrasi Skema: dbmate up (Ephemeral Container)
    alt Migrasi Skema Berhasil
        DB-->>VPS: Migrasi Selesai (200 OK)
        VPS->>GHCR: Pull Image Baru dari GHCR
        VPS->>VPS: docker compose up -d (Switch Kontainer)
        VPS->>VPS: caddy reload / restart (Flush Cache Konfigurasi)
        VPS->>VPS: Healthcheck /api/health (Max 10 Retries)
        alt Healthcheck Sukses (200 OK)
            VPS->>VPS: Simpan SHA ke .last_good_tag
            VPS-->>GHA: Deployment Selesai Berhasil (Status OK)
        else Healthcheck Gagal / Timeout
            VPS->>VPS: AUTO-ROLLBACK ke .last_good_tag
            VPS-->>GHA: Deployment Gagal (Rollback Terpicu)
        end
    else Migrasi Skema Gagal
        DB-->>VPS: Migration Error
        VPS-->>GHA: Batalkan Deployment (Versi Lama Tetap Utuh)
    end
    deactivate VPS
```

---

## 3. Detail Pelaksanaan Tahapan Deployment

### A. Deployment Lingkungan Staging (`staging.mojiji.web.id`)
1. **Pemicu (Trigger):** Setiap kali Pull Request di-merge ke branch **`develop`** (atau manual `workflow_dispatch` pada `.github/workflows/staging.yml`).
2. **Tahapan di GitHub Actions Runner:**
   * Kompilasi ekspor statis Next.js (`output: "export"` ke `apps/web/out/`) dengan `NEXT_PUBLIC_API_URL=https://staging.mojiji.web.id` dan `STAGING_VAPID_PUBLIC_KEY`.
   * Pembuatan dan unggah 6 Docker image backend ke GHCR dengan tag `staging-<github.sha>` dan `latest`.
   * Pengiriman `infra/`, `frontend-build/`, dan `database/` ke `/home/aji/mojiji-staging` via SCP.
3. **Eksekusi di Peladen VPS (oleh Pipeline `staging.yml`):**
   * Penulisan `/home/aji/mojiji-staging/.env` dari GitHub Secrets dengan izin `chmod 600 .env`.
   * Pull 6 image backend terbaru dari GHCR, lalu migrasi skema database otomatis:
     ```bash
     docker compose --env-file .env -f infra/compose/docker-compose.server.yml run --rm -e DATABASE_URL="$STAGING_DATABASE_URL" migrate --migrations-dir /db/migrations --no-dump-schema up
     ```
   * Jika migrasi berhasil, container aplikasi dan Caddy diperbarui:
     ```bash
     docker compose --env-file .env -f infra/compose/docker-compose.server.yml up -d --remove-orphans caddy api-gateway user-service catalog-service tracker-service interaction-service notification-service
     ```
   * Memuat ulang konfigurasi web server Caddy (*zero-downtime*):
     ```bash
     docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || docker restart mojiji_caddy_server_staging
     ```
   * Verifikasi healthcheck seluruh layanan internal (`/health`, `/api/auth/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`) serta ingress Caddy (`https://staging.mojiji.web.id/api/health`) hingga 12x5 detik; bila gagal, pipeline memicu **auto-rollback** ke `PREV_TAG` (`.last_good_tag`).

### B. Deployment Lingkungan Production (`mojiji.web.id`)
1. **Pemicu (Trigger):** Setelah seluruh Acceptance Criteria diverifikasi oleh QA (Nadia) di Staging, dibuat Pull Request rilis resmi dari `develop` ke **`main`**. Merge ke `main` (atau pemicu manual `workflow_dispatch`) menjalankan pipeline **`.github/workflows/production.yml`**.
2. **Tahapan CI/CD Production:**
   * **Build Frontend:** Kompilasi Next.js static export dengan target API publik `NEXT_PUBLIC_API_URL=https://mojiji.web.id` dan `PROD_VAPID_PUBLIC_KEY`.
   * **Build Backend:** Kompilasi 6 Docker images microservices dan push ke GHCR dengan tag `prod-<github.sha>` dan `latest`.
   * **Transfer Berkas:** SCP `infra/`, `frontend-build-prod/`, dan `database/` ke direktori peladen `/home/aji/mojiji-production`.
3. **Prosedur Pengamanan & Eksekusi di Peladen VPS:**
   * **Penjagaan Secret Fail-Closed:** Menulis `.env` produksi (`chmod 600 .env`, `COOKIE_NAME=mj_session`, `REDIS_KEY_PREFIX=mojiji_prod:`) dan memastikan `PROD_INTERNAL_KEY` tidak kosong sebelum deploy dilanjutkan.
   * **Isolasi Port & Jaringan:** Layanan backend production berjalan pada rentang port terpisah (**5000** Gateway, **5001** User, **5002** Catalog, **5003** Tracker, **5004** Interaction, **5005** Notification) melalui project `mojiji-prod`, `docker-compose.prod.yml`, dan jaringan `mojiji_prod_internal` untuk mencegah bentrokan dengan staging (`4000–4005`).
   * **Backup Otomatis Wajib (`pg_dump`):** Sebelum migrasi skema dieksekusi, runner melakukan backup database menggunakan `postgres:17-alpine` (`set -a && . /tmp/.env && set +a && pg_dump "$DATABASE_URL"`) ke `backups/mojiji_prod_backup_YYYYMMDD_HHMMSS.sql`. Jika berkas backup kosong atau gagal, deploy dihentikan.
   * **Migrasi Skema Otomatis:** Menjalankan container ephemeral `dbmate up` (`docker compose -p mojiji-prod --env-file .env -f infra/compose/docker-compose.prod.yml run --rm migrate --migrations-dir /db/migrations --no-dump-schema up`).
   * **Zero-Downtime Static Sync & Caddy Reload:** Berkas frontend produksi disinkronkan ke `/home/aji/mojiji-staging/frontend-build/production` (terbaca oleh Caddy sebagai `/srv/production`), lalu Caddy dimuat ulang secara aman:
     ```bash
     docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || docker restart mojiji_caddy_server_staging
     ```
   * **Healthcheck Fail-Closed & Auto-Rollback:** Verifikasi internal `mojiji_gateway_server_production` port `5000` untuk semua 6 service ditambah `https://mojiji.web.id/api/health` (maksimal 12x5 detik). Bila gagal, pipeline mengembalikan container Production ke `PREV_TAG` (`.last_good_tag`).

### C. Deployment Portal Dokumentasi (`docs.mojiji.web.id`) & Optimasi `paths-ignore`
1. **Pipeline Khusus Dokumentasi (`.github/workflows/docs.yml`):**
   * Setiap Pull Request ke `develop` atau `main` yang mengubah `docs/**` atau `apps/docs/**` otomatis menjalankan verifikasi build statis Docusaurus (`npm ci && npm run build`) termasuk indeks pencarian lokal.
   * Setiap `push` ke cabang **`main`** (atau `workflow_dispatch`) otomatis men-deploy hasil build statis ke **GitHub Pages** pada custom domain **`https://docs.mojiji.web.id`** (`0 MB` beban VPS).
2. **Isolasi Pembaruan Dokumentasi (`paths-ignore`):**
   * Kedua workflow aplikasi (`.github/workflows/staging.yml` dan `.github/workflows/production.yml`) menerapkan `paths-ignore` untuk `docs/**`, `apps/docs/**`, `**/*.md`, `.env.example`, `.github/PULL_REQUEST_TEMPLATE.md`, dan `.github/workflows/docs.yml`.
   * Dengan aturan ini, perubahan yang hanya menyentuh dokumentasi tidak pernah memicu rebuild 6 kontainer backend, migrasi database, maupun restart layanan produksi di VPS.

---

## 4. Pelajaran Kritis Operasional: Caddy Configuration & In-Memory Cache

:::warning[Penanganan Insiden Caddy (In-Memory Cache)]
Saat melakukan deployment perubahan konfigurasi `Caddyfile` atau penggantian berkas statis frontend:
1. **Perilaku Docker Compose:** Docker Compose hanya mendeteksi perubahan konfigurasi kontainer pada file YAML. Jika image tag kontainer Caddy (`caddy:2-alpine`) tidak berubah, Docker Compose akan menandai Caddy sebagai *up-to-date* dan **tidak akan me-restart kontainer Caddy**.
2. **In-Memory Cache Caddy:** Caddy memuat konfigurasi `Caddyfile` ke dalam memori RAM saat proses awal dinyalakan. Jika file `Caddyfile` yang di-mount berubah, Caddy tetap menggunakan konfigurasi lama di memori hingga diperintahkan *reload* (wajib menyertakan flag `--adapter caddyfile`).
3. **Solusi Standar:** Setiap skrip dan workflow deployment menyertakan perintah eksplisit pemuatan ulang Caddy:
   ```bash
   docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || docker restart mojiji_caddy_server_staging
   ```
:::

---

## 5. Panduan Pemantauan & Pengecekan Log (Perintah Harian DevOps)

Seluruh anggota tim yang memiliki akses ke server dapat memeriksa status sistem menggunakan perintah-perintah standar berikut:

### A. Melihat Status Container
```bash
# Cek status seluruh kontainer Staging & Production
docker ps --format "table {{.Names}}\t{{.Status}}"
```

### B. Memeriksa Log Aplikasi & Kesehatan Berkala (Troubleshooting Error)
Selain pemeriksaan otomatis terjadwal setiap 6 jam oleh **`.github/workflows/health-monitor.yml`**, pemantauan manual dapat dilakukan melalui `./infra/scripts/check-health.sh all` atau memeriksa log masing-masing kontainer dengan opsi `--tail 100` dan `-f` (*follow*):
```bash
# Cek kesehatan seluruh endpoint Production & Staging sekaligus
./infra/scripts/check-health.sh all

# Log 6 Microservices Production
docker logs --tail 100 -f mojiji_gateway_server_production
docker logs --tail 100 -f mojiji_user_server_production
docker logs --tail 100 -f mojiji_catalog_server_production
docker logs --tail 100 -f mojiji_tracker_server_production
docker logs --tail 100 -f mojiji_interaction_server_production
docker logs --tail 100 -f mojiji_notification_server_production

# Log 6 Microservices Staging & Caddy Shared
docker logs --tail 100 -f mojiji_gateway_server_staging
docker logs --tail 100 -f mojiji_user_server_staging
docker logs --tail 100 -f mojiji_catalog_server_staging
docker logs --tail 100 -f mojiji_tracker_server_staging
docker logs --tail 100 -f mojiji_interaction_server_staging
docker logs --tail 100 -f mojiji_notification_server_staging
docker logs --tail 100 -f mojiji_caddy_server_staging
```

### C. Memeriksa Konsumsi Memori & Kesehatan Server
```bash
# Cek statistik penggunaan RAM dan CPU per container
docker stats --no-stream

# Cek ketersediaan memori fisik & swap server host
free -m

# Cek sisa ruang penyimpanan disk VPS
df -h /
```

### D. Merestart Container Tertentu yang Mengalami Kendala
Jika salah satu service mengalami *deadlock* atau *unresponsive*:
```bash
docker restart <nama_kontainer>
```

---

## 6. Prosedur Tanggap Darurat: Rollback Versi Aplikasi

Jika rilis terbaru menimbulkan bug kritis di lingkungan Staging maupun Production:

```mermaid
flowchart TD
    Issue["Insiden / Bug Kritis Ditemukan Pasca Deploy"] --> Check["Periksa Ketersediaan .last_good_tag"]
    Check --> Action["Eksekusi ./infra/scripts/rollback.sh production"]
    Action --> ReadTag["Ambil Tag Stabil Sebelumnya"]
    ReadTag --> Recreate["docker compose up -d dengan Tag Lama"]
    Recreate --> ReloadCaddy["docker restart / reload caddy"]
    ReloadCaddy --> Verify["curl /api/health -> 200 OK"]
    Verify --> Resolved["Sistem Kembali Normal Tanpa Merusak Database"]
```

### A. Prosedur Rollback Cepat via Skrip VPS
1. Masuk ke terminal VPS via SSH:
   ```bash
   ssh mojiji
   # atau secara eksplisit:
   ssh -p 21185 aji@31.59.119.246
   ```
2. Masuk ke direktori lingkungan terkait dan jalankan skrip pemulihan darurat:
   ```bash
   # Untuk Production:
   cd /home/aji/mojiji-production
   ./infra/scripts/rollback.sh production

   # Untuk Staging:
   cd /home/aji/mojiji-staging
   ./infra/scripts/rollback.sh staging
   ```
3. Skrip akan membaca tag stabil dari `.last_good_tag`, menghidupkan kembali kontainer versi sebelumnya, memuat ulang Caddy (`--adapter caddyfile`), dan mengonfirmasi respons status `200 OK`. Untuk panduan langkah demi langkah insiden dan restore database, rujuk [`runbook.md`](runbook.md).

### B. Filosofi Penanganan Database: Tidak Ada Rollback Skema Otomatis
* **Aturan Baku:** Skrip deployment dan rollback **dilarang keras** menjalankan perintah `dbmate down` secara otomatis saat terjadi kegagalan aplikasi.
* **Alasan:** Menjalankan rollback skema otomatis (`DROP COLUMN` atau `DROP TABLE`) dapat melenyapkan data pengguna yang baru saja masuk secara permanen.
* **Standar Rekayasa Tim:** Seluruh migrasi DDL wajib bersifat *backward-compatible* (menambahkan kolom baru bersifat `NULLABLE` atau dengan `DEFAULT`). Jika terjadi kesalahan rancangan skema, solusinya adalah membuat tiket perbaikan cepat (*hotfix*) dengan file migrasi baru (*forward-fix migration*).

---

## 7. Tindak Lanjut Kolaborasi Tim (Handoff Antar-Peran)

Untuk menjaga kesinambungan antar-peran dalam tim Mojiji:
1. **Untuk Tim Backend (Syafii):**
   * Pastikan setiap dari 6 service mengimplementasikan endpoint `/health` yang mengembalikan status `200 OK` dan payload JSON `{ "status": "ok" }`.
   * Pastikan *connection pool* PostgreSQL dibatasi maksimal 3 koneksi per service (`max: 3`).
2. **Untuk Tim DBA (Ryan):**
   * Seluruh berkas migrasi SQL baru di `database/migrations/` wajib memakai nama skema eksplisit (*fully qualified name*) seperti `tracker_service.trackers` dan dilarang menyertakan perintah `SET search_path`.
   * Skema baru harus kompatibel dengan versi aplikasi sebelumnya (*backward-compatible*).
3. **Untuk Tim Frontend (Andika):**
   * Pastikan build Next.js berformat ekspor statis (`output: "export"`) dan seluruh rute API backend diakses via relative path `/api/*` agar ditangani oleh Caddy tanpa kendala CORS.
4. **Untuk Tim QA (Nadia):**
   * Verifikasi pengujian Staging dapat dilakukan kapan saja di `https://staging.mojiji.web.id` (Mode Always-On) tanpa perlu meminta DevOps menyalakan server secara manual.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
