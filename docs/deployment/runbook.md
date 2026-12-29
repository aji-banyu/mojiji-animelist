---
title: "Runbook Operasional Peladen"
sidebar_label: "Runbook Operasional"
sidebar_position: 12
description: "Panduan cepat copy-paste operasi harian dan insiden VPS: cek /health, baca log, restart kontainer, deploy ulang, rollback, hemat RAM, dan restore backup pg_dump."
tags: [infrastruktur, devops, runbook, sop, rollback, logs, backup, ram, staging, production]
---

# Runbook Operasional Peladen

Runbook ini adalah panduan cepat langkah demi langkah (*step-by-step*) bagi DevOps (Aji) maupun rekan tim cadangan (Syafii) untuk menangani operasi harian dan situasi darurat di peladen VPS **Mojiji AnimeList** (`31.59.119.246`, SSH port `21185`). Seluruh perintah di bawah dapat langsung disalin dan dijalankan sesuai lingkungan target (**Staging** atau **Production**).

---

## 0. Peta Akses & Lokasi Berkas di VPS

```mermaid
flowchart TD
    Incident["Insiden / Kebutuhan Operasional"] --> NeedSSH{"Bisa via GitHub Actions?"}
    NeedSSH -->|"Ya (Tanpa SSH)"| GHA["Tab Actions:\n• Health Monitor\n• Production Pipeline\n• Staging Toggle (UP/DOWN)\n• Ops - Caddy Server Control"]
    NeedSSH -->|"Perlu Masuk VPS"| SSH["ssh mojiji\n(ssh -p 21185 aji@31.59.119.246)"]
    SSH --> Triage{"Pilih Tindakan"}
    Triage -->|"Cek error"| Logs["Cek /health & docker logs --tail 100"]
    Triage -->|"1 service macet"| Restart["docker restart <kontainer>"]
    Triage -->|"Rilis bermasalah"| Rollback["./infra/scripts/rollback.sh <env>"]
    Triage -->|"RAM >= 75%"| ModeB["./infra/scripts/staging-down.sh"]
    Triage -->|"Data korup"| Restore["Restore backup .sql via psql"]
```

* **Akses SSH ke VPS:**
  ```bash
  ssh mojiji
  # atau eksplisit:
  ssh -p 21185 aji@31.59.119.246
  ```
* **Direktori Kerja di VPS:**
  * **Production (`mojiji.web.id`):** `/home/aji/mojiji-production` (`infra/compose/docker-compose.prod.yml`, project `-p mojiji-prod`, port internal `5000–5005`)
  * **Staging (`staging.mojiji.web.id`):** `/home/aji/mojiji-staging` (`infra/compose/docker-compose.server.yml`, port internal `4000–4005`)
  * **Backup Database Production:** `/home/aji/mojiji-production/backups/`
  * **Portal Dokumentasi (`docs.mojiji.web.id`):** Di-host terpisah di **GitHub Pages** (`.github/workflows/docs.yml`), tidak membutuhkan SSH VPS.

:::danger[Aturan Keselamatan VPS]
1. **Jangan** pernah menjalankan `docker build` atau `npm run build` di VPS (build hanya di GitHub Actions).
2. **Jangan** pernah menjalankan `docker compose down -v` atau `docker volume rm compose_caddy_data` (menghapus sertifikat HTTPS Let's Encrypt).
3. **Jangan** mengeksekusi `dbmate down` otomatis di Production saat rollback aplikasi.
:::

---

## 1. Cek Kesehatan Layanan (`/health`) & Membaca Log

### A. Cek Kesehatan Tanpa SSH (GitHub Actions)
1. Buka repositori GitHub → tab **Actions** → **`Health Monitor (Scheduled & Manual)`**.
2. Klik **Run workflow** → pilih `all` / `production` / `staging`.

### B. Cek Kesehatan via Terminal (Laptop atau VPS)
```bash
# Dari direktori /home/aji/mojiji-production (atau root repo lokal)
./infra/scripts/check-health.sh all
# Atau khusus satu lingkungan:
./infra/scripts/check-health.sh production
./infra/scripts/check-health.sh staging
```

### C. Melihat Status Kontainer & Membaca Log di VPS
```bash
# 1. Cek status seluruh kontainer Staging, Production, dan Caddy
docker ps -a --format "table {{.Names}}\t{{.Status}}"

# 2. Baca 100 baris log terakhir (tambahkan -f jika ingin memantau live)
# --- Production ---
docker logs --tail 100 mojiji_gateway_server_production
docker logs --tail 100 mojiji_user_server_production
docker logs --tail 100 mojiji_catalog_server_production
docker logs --tail 100 mojiji_tracker_server_production
docker logs --tail 100 mojiji_interaction_server_production
docker logs --tail 100 mojiji_notification_server_production

# --- Staging & Caddy Shared ---
docker logs --tail 100 mojiji_gateway_server_staging
docker logs --tail 100 mojiji_user_server_staging
docker logs --tail 100 mojiji_catalog_server_staging
docker logs --tail 100 mojiji_tracker_server_staging
docker logs --tail 100 mojiji_interaction_server_staging
docker logs --tail 100 mojiji_notification_server_staging
docker logs --tail 100 mojiji_caddy_server_staging
```

---

## 2. Restart Satu Service (atau Reload Caddy)

Gunakan saat hanya satu microservice mengalami gangguan koneksi atau tidak merespons `/health`:

```bash
# 1. Restart kontainer yang bermasalah saja (contoh: user-service production)
docker restart mojiji_user_server_production

# 2. Tunggu 5 detik lalu cek status dan /health
sleep 5
docker ps --filter "name=mojiji_user_server_production" --format "table {{.Names}}\t{{.Status}}"
curl -fsS https://mojiji.web.id/api/auth/health
```

Jika yang perlu disegarkan adalah **Caddy Reverse Proxy**:
* **Tanpa SSH:** GitHub **Actions → `Ops - Caddy Server Control` → Run workflow → `reload`** (atau `restart`).
* **Via SSH VPS:**
  ```bash
  docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
  ```

---

## 3. Deploy Ulang (*Re-Deploy*)

### A. Cara Utama Tanpa SSH (Direkomendasikan)
* **Production:** Buka GitHub **Actions → `Production Pipeline (Build, Backup & Release)` → Run workflow** pada branch **`main`** (otomatis build frontend/backend, backup `pg_dump`, migrasi `dbmate up`, `up -d`, reload Caddy, dan verifikasi `/health`).
* **Staging:** Merge PR ke `develop` (memicu `Staging Pipeline`).
* **Portal Dokumentasi (`docs.mojiji.web.id`):** Merge perubahan `docs/**` atau `apps/docs/**` ke `main` (atau jalankan **Actions → `Docs Portal (Docusaurus -> GitHub Pages)`**). Berkat `paths-ignore`, pembaruan docs saja tidak memicu deploy ulang VPS.

### B. Deploy Ulang Langsung di VPS (Memakai Image GHCR yang Sudah Ada)
Pastikan tag image target (`prod-<sha>` / `staging-<sha>` atau `latest`) sudah tersedia di GHCR (lihat `.last_good_tag` untuk tag stabil saat ini):

```bash
# --- Re-deploy Production ---
cd /home/aji/mojiji-production
cat .last_good_tag
./infra/scripts/deploy.sh production prod-<sha_atau_latest>

# --- Re-deploy Staging ---
cd /home/aji/mojiji-staging
cat .last_good_tag
./infra/scripts/deploy.sh staging staging-<sha_atau_latest>
```

---

## 4. Rollback Sederhana ke Versi Sebelumnya

Gunakan jika rilis terbaru menimbulkan bug kritis di lapangan. Skrip membaca tag stabil terakhir dari `.last_good_tag`, memperbarui `TAG=` di `.env`, menarik image lama, me-restart kontainer, me-reload Caddy, dan memverifikasi `/health` (**tanpa** menurunkan skema database).

```bash
# Rollback Production (https://mojiji.web.id)
cd /home/aji/mojiji-production
cat .last_good_tag
./infra/scripts/rollback.sh production

# Rollback Staging (https://staging.mojiji.web.id)
cd /home/aji/mojiji-staging
cat .last_good_tag
./infra/scripts/rollback.sh staging
```

**Verifikasi pasca-rollback:**
```bash
./infra/scripts/check-health.sh production   # atau staging
```

---

## 5. Cek RAM, Swap, Disk & Pembersihan Aman

```bash
# 1. Cek RAM fisik & Swap host (ambang batas PRD < 75% = 1.536 MB)
free -m

# 2. Cek konsumsi memori tiap kontainer
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"

# 3. Cek kapasitas disk NVMe (bersihkan jika >= 75%)
df -h /

# 4. Cek apakah ada proses yang dimatikan kernel (OOM Killer)
sudo dmesg -T | grep -i -E "oom|killed process" || true
```

Jika disk root `/` mendekati atau melewati 75%, bersihkan **hanya** image Docker tak terpakai (jangan gunakan `docker system prune --volumes`):
```bash
docker image prune -f
```

---

## 6. Menyalakan & Mematikan Staging (Mode B On-Demand / Hemat RAM)

Jika beban RAM host VPS melampaui 75% (`>= 1.536 MB`), matikan sementara 6 backend Staging (Caddy dan Production tetap menyala):

* **Tanpa SSH (GitHub Actions):**
  Tab **Actions → `Staging Environment Toggle (ON / OFF)` → Run workflow** → pilih **`DOWN`** (mematikan) atau **`UP`** (menyalakan kembali).
* **Via SSH VPS:**
  ```bash
  # Mematikan 6 backend Staging (Caddy tetap hidup melayani Production)
  cd /home/aji/mojiji-staging
  ./infra/scripts/staging-down.sh

  # Menyalakan kembali 6 backend Staging + reload Caddy
  cd /home/aji/mojiji-staging
  ./infra/scripts/staging-up.sh
  ```

---

## 7. Memulihkan Database dari Backup (`pg_dump`)

Setiap kali `production.yml` atau `deploy.sh production` berjalan, sistem otomatis membuat dump SQL polos (*plain SQL*) sebelum migrasi di `/home/aji/mojiji-production/backups/mojiji_prod_backup_YYYYMMDD_HHMMSS.sql`.

:::warning[Prosedur Wajib Sebelum Restore ke Production]
1. **Uji pulihkan dulu ke database lokal** (PostgreSQL Docker dev) untuk memastikan berkas `.sql` utuh dan tidak rusak.
2. Ambil **snapshot backup kondisi terbaru** sebelum menimpa data saat ini agar masih bisa kembali bila terjadi kesalahan.
3. Gunakan container `postgres:17-alpine` + `psql` (karena format dump dari `production.yml` adalah plain SQL `.sql`, bukan format custom `-Fc`).
:::

### A. Daftar Berkas Backup yang Tersedia
```bash
cd /home/aji/mojiji-production
ls -lh backups/
head -n 20 backups/mojiji_prod_backup_<TIMESTAMP>.sql
```

### B. Uji Restore ke Database Lokal (Aman)
```bash
# Salin berkas backup ke mesin lokal, lalu uji ke Postgres Docker dev:
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d db
docker run --rm -i postgres:17-alpine psql "postgres://postgres:postgres@host.docker.internal:5432/mojiji" < backups/mojiji_prod_backup_<TIMESTAMP>.sql
```

### C. Restore ke Database Production di VPS (Darurat)
```bash
cd /home/aji/mojiji-production

# 1. Buat backup pengaman dari kondisi Production saat ini terlebih dahulu
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
docker run --rm -v "$(pwd)/.env:/tmp/.env:ro" postgres:17-alpine \
  sh -c 'set -a && . /tmp/.env && set +a && pg_dump "$DATABASE_URL"' > "backups/pre_restore_${TIMESTAMP}.sql"
ls -lh "backups/pre_restore_${TIMESTAMP}.sql"

# 2. Jalankan restore berkas backup target ke Supabase Production
BACKUP_FILE="mojiji_prod_backup_<TIMESTAMP>.sql"
docker run --rm -v "$(pwd)/.env:/tmp/.env:ro" -v "$(pwd)/backups:/backups:ro" postgres:17-alpine \
  sh -c "set -a && . /tmp/.env && set +a && psql \"\$DATABASE_URL\" -v ON_ERROR_STOP=1 -f /backups/${BACKUP_FILE}"

# 3. Verifikasi layanan kembali sehat
./infra/scripts/check-health.sh production
```

---

## 8. Mitigasi Free Tier: Anti Auto-Pause Supabase & Cek Kuota Upstash Redis

1. **Mencegah Hibernasi Supabase (Auto-Pause 7 Hari Inaktif):**
   * Workflow `.github/workflows/health-monitor.yml` menjalankan *DB read probe* (`GET /api/interaction/comments?mediaType=anime&malId=20&limit=1`) ke Production dan Staging setiap **6 jam** (`0 */6 * * *`).
   * Menjelang demo atau evaluasi dosen (**H-1 & H-2 jam**), verifikasi kedua proyek (`mojiji-staging` & `mojiji-production`) berstatus **Healthy / Active** di `https://supabase.com/dashboard` lalu jalankan:
     ```bash
     ./infra/scripts/check-health.sh all
     ```
   * Jika proyek sempat berstatus *Paused*, klik **Restore Project** di dashboard Supabase minimal 15 menit sebelum sesi demo.
2. **Memantau Kuota Upstash Redis (`500.000` commands/bulan & `250 MB`):**
   * Periksa metrik *Monthly Commands* dan *Data Size* di `https://console.upstash.com` setiap awal pekan dan H-1 demo (audit aktual: `420` commands/bulan = `0.08%`).
   * Jika Upstash mendekati batas atau sementara tidak dapat diakses, `catalog-service`, `api-gateway`, dan `user-service` memiliki *graceful fallback* sehingga layanan tetap beroperasi. Rincian lengkap ambang batas dan mitigasi tercatat pada [`batas-hosting.md`](batas-hosting.md).

---

## 9. Verifikasi Review & Keterbacaan Runbook Bersama Rekan Tim

Runbook ini telah ditinjau oleh rekan lintas-peran untuk memastikan prosedur darurat dapat dijalankan tanpa ketergantungan pada satu operator:

| Parameter Verifikasi | Catatan Aktual |
| :--- | :--- |
| **Review Keterbacaan Runbook** | **Approved** oleh `andika-as` (Frontend) pada **19 Desember 2026** (`PR #474`) |
| **Peer Review Operasional Final** | **Approved** oleh `spycy123` (Syafii, Backend / Secondary DevOps) pada **23 Desember 2026** (`PR #488`) |
| **Status Kesiapan Prosedur** | Seluruh perintah `check-health.sh`, `deploy.sh`, `rollback.sh`, `staging-up/down.sh`, `caddy reload --adapter caddyfile`, dan restore `psql` selaras dengan konfigurasi live VPS |

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
