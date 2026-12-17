---
title: "Panduan Deployment, CI/CD Zero-Build & SOP Server (MJ-090)"
sidebar_position: 6
tags: [infrastruktur, devops, deployment, cicd, zero-build, github-actions, rollback, logs, staging, production]
---

# Panduan Deployment, CI/CD Zero-Build & SOP Server (MJ-090)

Dokumen ini merupakan panduan operasional standar (*Standard Operating Procedure / SOP*) bagi seluruh anggota tim pengembang **Mojiji AnimeList** (DevOps, Backend, DBA, Frontend, QA). Panduan ini memuat tata letak arsitektur server VPS, alur otomatisasi deployment CI/CD tanpa beban di server (*Zero-Build Architecture*), penanganan *caching* & *hot-reload* web server, prosedur tanggap darurat (*rollback*), serta tata cara penelusuran log sistem.

---

## 1. Arsitektur Peladen (Server VPS) & Tata Letak Direktori

Peladen VPS Mojiji menggunakan sistem operasi **Ubuntu 24.04 LTS (x86_64)** pada kluster **Xeon Shared (NAT VPS)** dengan spesifikasi **2 vCPU Cores, 2 GB RAM fisik, 2 GB Swap, dan 20 GB NVMe Disk**. Seluruh beban kerja aplikasi dijalankan di dalam kontainer Docker yang diisolasi per lingkungan (*staging* dan *production*).

### A. Kebijakan Keamanan Port Jaringan (Firewall UFW)
* **Port Publik Terbuka:** Hanya port **22** (SSH internal penerima NAT `21185`), **80** (HTTP), dan **443** (HTTPS).
* **Port Internal (Tertutup dari Internet):** Port 6 microservices Staging (`4000–4005`) dan Production (`5000–5005`) **dilarang keras** dipublikasikan ke internet (*no host binding*). Seluruh trafik eksternal wajib melewati **Caddy Reverse Proxy** melalui jaringan Docker internal (`compose_default`).

### B. Struktur Direktori Server di Host VPS (`/home/aji/`)

```text
/home/aji/
├── mojiji-staging/                    # Lingkungan Staging (staging.mojiji.web.id)
│   ├── .env                           # Konfigurasi secret staging (chmod 600, port 4000-4005)
│   ├── infra/
│   │   ├── compose/
│   │   │   └── docker-compose.server.yml  # 6 Microservices staging & Ingress Caddy
│   │   └── caddy/
│   │       └── Caddyfile              # Konfigurasi dual-ingress reverse proxy & auto SSL
│   └── frontend-build/                # Direktori mount /srv untuk Caddy
│       ├── (file statis staging)      # HTML/JS/CSS staging (staging.mojiji.web.id)
│       └── production/                # Mount /srv/production untuk mojiji.web.id
│
└── mojiji-production/                 # Lingkungan Production (mojiji.web.id - MJ-106)
    ├── .env                           # Konfigurasi secret production (chmod 600, port 5000-5005)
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
1. **Pemicu (Trigger):** Setiap kali Pull Request di-merge ke branch **`develop`**.
2. **Tahapan di GitHub Actions Runner:**
   * Linting dan verifikasi kompilasi paket monorepo.
   * Pembuatan Docker Image backend dengan tag commit (`staging-<short-sha>`).
   * Ekspor frontend Next.js statis (`output: "export"` menghasilkan artefak di direktori `out/`).
   * Pengiriman berkas rilis dan artefak frontend ke server VPS melalui jalur aman SSH.
3. **Eksekusi di Peladen VPS (oleh Runner Pipeline):**
   * Migrasi skema database dijalankan otomatis terlebih dahulu:
     ```bash
     docker compose --env-file .env -f infra/compose/docker-compose.server.yml run --rm -e DATABASE_URL="$STAGING_DATABASE_URL" migrate --migrations-dir /db/migrations up
     ```
   * Jika migrasi berhasil, container aplikasi diperbarui:
     ```bash
     docker compose -p mojiji-staging --env-file /home/aji/mojiji-staging/.env -f /home/aji/mojiji-staging/infra/compose/docker-compose.server.yml up -d --remove-orphans
     ```
   * Penukaran file web statis di folder `/home/aji/mojiji-staging/frontend-build` (ter-mount ke `/srv` Caddy).
   * Memuat ulang konfigurasi web server Caddy:
     ```bash
     docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile || docker restart mojiji_caddy_server_staging
     ```
   * Verifikasi kesehatan layanan (*healthcheck*) `/api/health`.

### B. Deployment Lingkungan Production (`mojiji.web.id` - Tiket MJ-106, MJ-107 & MJ-180)
1. **Pemicu (Trigger):** Setelah seluruh Acceptance Criteria diverifikasi oleh QA (Nadia) di Staging, dibuat Pull Request rilis resmi dari `develop` ke **`main`**. Merge ke `main` (atau pemicu manual `workflow_dispatch`) menjalankan pipeline **`.github/workflows/production.yml`**.
2. **Tahapan CI/CD Production:**
   * **Build Frontend:** Kompilasi Next.js static export dengan target API publik `NEXT_PUBLIC_API_URL=https://mojiji.web.id` dan `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
   * **Build Backend:** Kompilasi 6 Docker images microservices dan push ke GitHub Container Registry (`ghcr.io`).
   * **Transfer Berkas:** SCP artefak rilis ke direktori peladen `/home/aji/mojiji-production`.
3. **Prosedur Pengamanan & Eksekusi di Peladen VPS:**
   * **Isolasi Port Jaringan:** Layanan backend production berjalan pada rentang port terpisah (**5000** Gateway, **5001** User, **5002** Catalog, **5003** Tracker, **5004** Interaction, **5005** Notification) melalui `docker-compose.prod.yml` untuk mencegah bentrokan dengan staging (port `4000–4005`).
   * **Backup Otomatis Wajib (`pg_dump`):** Sebelum migrasi skema dieksekusi, runner secara otomatis melakukan backup database menggunakan image `postgres:17-alpine` ke `backups/mojiji_prod_backup_YYYYMMDD_HHMMSS.sql`.
   * **Migrasi Skema Otomatis:** Menjalankan container ephemeral `dbmate up` pada database Supabase Production (`PROD_DATABASE_URL`).
   * **Zero-Downtime Static Sync & Caddy Reload:** Berkas frontend produksi disinkronkan ke direktori `/home/aji/mojiji-staging/frontend-build/production` (terbaca oleh Caddy sebagai `/srv/production`), lalu Caddy dimuat ulang secara aman:
     ```bash
     docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile
     ```
   * **Healthcheck:** Verifikasi otomatis respons API Gateway production di `http://localhost:5000/health` dan `https://mojiji.web.id/api/health`.

---

## 4. Pelajaran Kritis Operasional: Caddy Configuration & In-Memory Cache

> [!WARNING] Catatan Penanganan Insiden Caddy (Incident Retrospective)
> Saat melakukan deployment perubahan konfigurasi Caddyfile atau penggantian berkas statis frontend:
> 1. **Perilaku Docker Compose:** Docker Compose hanya mendeteksi perubahan konfigurasi kontainer pada file YAML. Jika image tag kontainer Caddy (`caddy:2-alpine`) tidak berubah, Docker Compose akan menandai Caddy sebagai *up-to-date* dan **TIDAK AKAN me-restart kontainer Caddy**.
> 2. **In-Memory Cache Caddy:** Caddy memuat konfigurasi `Caddyfile` ke dalam memori RAM saat proses awal dinyalakan. Jika file `Caddyfile` yang di-mount berubah, Caddy tetap menggunakan konfigurasi lama di memori hingga diperintahkan *reload*.
> 3. **Solusi Standar:** Setiap skrip deployment (`deploy.sh` dan `staging-up.sh`) wajib menyertakan perintah eksplisit pemuatan ulang Caddy:
>    ```bash
>    docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile 2>/dev/null || docker restart mojiji_caddy_server_staging
>    ```

---

## 5. Panduan Pemantauan & Pengecekan Log (Perintah Harian DevOps)

Seluruh anggota tim yang memiliki akses ke server dapat memeriksa status sistem menggunakan perintah-perintah standar berikut:

### A. Melihat Status Container
```bash
# Cek status seluruh kontainer Staging & Production
docker ps --format "table {{.Names}}\t{{.Status}}"
```

### B. Memeriksa Log Aplikasi (Troubleshooting Error)
Gunakan opsi `--tail 100` dan `-f` (*follow*) untuk memantau log secara real-time tanpa membebani memori terminal:
```bash
# Log 6 Microservices Staging & Caddy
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
    Check --> Action["Eksekusi ./infra/scripts/rollback.sh staging"]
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
   cd /home/aji/mojiji-staging
   ./infra/scripts/rollback.sh staging
   ```
3. Skrip akan membaca tag stabil dari `.last_good_tag`, menghidupkan kembali kontainer versi sebelumnya, memuat ulang Caddy, dan mengonfirmasi respons status `200 OK`.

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
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-090** (Minggu 7) dan pembaruan 6 layanan Sprint 2.*
