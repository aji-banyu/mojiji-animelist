---
title: "Pemantauan Berkala & Penanganan Kegagalan Layanan"
sidebar_label: "Monitoring & Alerting"
sidebar_position: 13
description: "Standar pemantauan berkala tiap 6 jam melalui check-health.sh dan health-monitor.yml untuk Production & Staging, pencegahan auto-pause Supabase, dan SOP pemulihan."
tags: [infrastruktur, devops, monitoring, healthcheck, logs, cron, github-actions, alert]
---

# Pemantauan Berkala & Penanganan Kegagalan Layanan

Dokumen ini menjelaskan standar pemantauan kesehatan layanan (*health monitoring*) secara berkala untuk lingkungan **Production** (`https://mojiji.web.id`) dan **Staging** (`https://staging.mojiji.web.id`), pembacaan log layanan, serta tindakan pemulihan cepat apabila ditemukan kegagalan.

---

## 1. Alur Deteksi & Tindak Lanjut Kegagalan

```mermaid
flowchart TD
    Sched["Pemicu Berkala\n(GitHub Actions tiap 6 jam / Cron VPS)"] --> Script["Jalankan infra/scripts/check-health.sh"]
    Script --> Probe["Cek 5 Endpoint /health + DB Read Probe\n(Production & Staging)"]
    Probe -->|"Semua HTTP 200 & RAM/Disk < 75%"| OK["Status: HEALTHY\n(Simpan report artifact & jaga Supabase tetap aktif)"]
    Probe -->|"Ada HTTP != 200 atau Unhealthy"| Alert["Status: UNHEALTHY (Exit 1)\n(GitHub Actions kirim notifikasi kegagalan)"]
    Alert --> Logs["Periksa Log Kontainer Terkait\ndocker logs --tail 100 <kontainer>"]
    Logs --> Action{"Jenis Gangguan"}
    Action -->|"Service deadlock / putus koneksi"| Restart["Restart 1 service bermasalah\ndocker restart <nama_kontainer>"]
    Action -->|"RAM >= 75%"| ModeB["Matikan Staging sementara\n./infra/scripts/staging-down.sh"]
    Action -->|"Bug pasca-rilis"| Rollback["Rollback ke tag stabil\n./infra/scripts/rollback.sh <env>"]
```

---

## 2. Skrip Pemantauan: `infra/scripts/check-health.sh`

Skrip ini memeriksa ketersediaan seluruh layanan dan kesehatan sumber daya secara ringan tanpa membebani CPU maupun kuota Upstash:

* **Endpoint HTTP yang dipantau pada masing-masing lingkungan:**
  * `GET /api/health` (`api-gateway`)
  * `GET /api/auth/health` (`user-service`)
  * `GET /api/catalog/health` (`catalog-service`)
  * `GET /api/comments/health` (`interaction-service`)
  * `GET /api/notifications/health` (`notification-service`)
  * `GET /api/interaction/comments?mediaType=anime&malId=20&limit=1` *(probe baca ringan PostgreSQL Supabase untuk memastikan koneksi DB aktif sekaligus mencegah *auto-pause* 7 hari pada paket gratis)*
* **Metrik host saat dijalankan langsung di VPS:**
  * `free -m` dengan peringatan otomatis bila utilisasi RAM host $\ge 75\%$ (ambang batas PRD: `1.536 MB`).
  * `df -h /` dengan peringatan otomatis bila penggunaan disk root $\ge 75\%$.
  * Status kontainer `mojiji_*` (`docker ps`) untuk mendeteksi kontainer berstatus `unhealthy`.

### Cara Menjalankan Manual
```bash
# Cek Production & Staging sekaligus (dari laptop atau VPS)
./infra/scripts/check-health.sh all

# Cek khusus Production
./infra/scripts/check-health.sh production

# Cek Production wajib & Staging opsional (saat Mode B / Staging dimatikan)
ALLOW_STAGING_DOWN=true ./infra/scripts/check-health.sh all
```

---

## 3. Penjadwalan Otomatis & Penyimpanan Hasil

Pemantauan berkala dijalankan melalui **GitHub Actions** (`.github/workflows/health-monitor.yml`):
1. **Jadwal Otomatis (`schedule`):** Berjalan setiap **6 jam** (`0 */6 * * *`) untuk mengecek `https://mojiji.web.id` dan `https://staging.mojiji.web.id`, memeriksa metrik RAM/Disk/Docker VPS via SSH, serta mengunggah berkas hasil (`health-monitor-report` / `health-report.txt`) sebagai artifact selama 14 hari.
2. **Pemicu Manual (`workflow_dispatch`):** Dapat dijalankan kapan saja dari tab **Actions → Health Monitor (Scheduled & Manual)**, termasuk opsi `auto_restart_on_fail` jika ingin me-restart otomatis kontainer `unhealthy` saat pengecekan gagal.

### Opsi Tambahan: Cron Lokal di VPS (Opsional)
Jika ingin menyimpan log pemantauan lokal langsung di peladen VPS (misal tiap 30 menit ke `/home/aji/health-monitor.log`):
```bash
# Tambahkan lewat crontab -e pada user aji di VPS:
*/30 * * * * /home/aji/mojiji-production/infra/scripts/check-health.sh production >> /home/aji/health-monitor.log 2>&1
```

---

## 4. Tindakan Standar Bila Terjadi Kegagalan

Jika workflow `Health Monitor` gagal atau ditemukan kontainer tidak sehat:

1. **Periksa log kontainer yang bermasalah (`ssh mojiji`):**
   ```bash
   # Cek status seluruh kontainer
   docker ps -a --filter "name=mojiji_" --format "table {{.Names}}\t{{.Status}}"

   # Baca 100 baris log terakhir service terkait (contoh: user-service production)
   docker logs --tail 100 mojiji_user_server_production
   ```
2. **Restart satu service yang mengalami deadlock/gangguan sesaat:**
   ```bash
   docker restart <nama_kontainer>
   # Contoh:
   docker restart mojiji_user_server_production
   ```
3. **Jika Caddy tidak merespons atau berkas statis tidak sinkron:**
   ```bash
   docker exec mojiji_caddy_server_staging caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
   ```
   *(Atau jalankan workflow GitHub Actions **`Ops - Caddy Server Control`**.)*
4. **Jika RAM host melewati 75% (`>= 1.536 MB`):**
   Matikan sementara layanan backend Staging via workflow **`Staging Environment Toggle`** (`DOWN`) atau di VPS:
   ```bash
   cd /home/aji/mojiji-staging && ./infra/scripts/staging-down.sh
   ```
5. **Verifikasi ulang setelah tindakan:**
   ```bash
   ./infra/scripts/check-health.sh all
   ```

---

## 5. Bukti Verifikasi Live (`v1.1.0` hingga `v1.2.0`)

Pengujian eksekusi pertama workflow **`Health Monitor (Scheduled & Manual)`** (`19 Desember 2026`) maupun pemeriksaan rutin terbaru pasca-rilis final **`v1.2.0`** (Run `#27`, `29 Desember 2026`) konsisten menghasilkan status **`HEALTHY`** (`0` kegagalan, `0` peringatan):

| Lingkungan | Endpoint & Probe Diuji | Hasil Aktual |
| :--- | :--- | :---: |
| **Production (`https://mojiji.web.id`)** | `/api/health`, `/api/auth/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`, DB Read Probe (`/api/interaction/comments`) | **6 / 6 HTTP 200** |
| **Staging (`https://staging.mojiji.web.id`)** | `/api/health`, `/api/auth/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`, DB Read Probe (`/api/interaction/comments`) | **6 / 6 HTTP 200** |

*(Catatan: Pengecekan HTTP pada runner GitHub Actions dijalankan dengan `CHECK_LOCAL_HOST=false` agar laporan HTTP tidak bercampur dengan spesifikasi RAM runner GitHub, sementara metrik RAM/Disk/Docker VPS yang asli dipantau pada job `vps-resource-and-recovery` via SSH.)*

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
