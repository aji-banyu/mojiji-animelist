---
title: "Pengukuran RAM & Kebijakan Alokasi Memori"
sidebar_label: "Alokasi RAM & Kapasitas"
sidebar_position: 8
description: "Data empiris pengukuran RAM 13 kontainer (257.41 MiB / 40.42% RAM host), analisis ambang 75% PRD, kebijakan Mode A Always-On, dan proteksi OOM pada VPS 2 GB."
tags: [infrastruktur, devops, memory, ram, vps, staging, always-on, shared-hosting, sprint-2]
---

# Pengukuran RAM & Kebijakan Alokasi Memori

Dokumen ini mencatat metodologi, hasil pengukuran empiris *live* di peladen NAT VPS Xeon Shared mulai dari **Sprint 1 (4 Microservices)**, **Sprint 2 (6 Microservices Staging + 4 Production)**, hingga pengukuran penuh 13 kontainer (`257.41 MiB`, host `40.42%` pada Bagian 3.G) yang tetap berlaku pada rilis final **`v1.2.0`** (portal `docs.mojiji.web.id` di-host di GitHub Pages sehingga memakai `0 MB` RAM VPS), perbandingan anggaran teoritis versus data riil, serta keputusan resmi operasional lingkungan Staging (**Mode A: Always-On**).

---

## 1. Spesifikasi Perangkat Keras & Konfigurasi Host VPS

Pengukuran memori dilakukan langsung pada peladen VPS (*Virtual Private Server*) Ubuntu yang menjalankan seluruh ekosistem backend dan reverse proxy Mojiji AnimeList:

* **Identitas Peladen:** `mojiji` (`#1966`) - Cluster Xeon Shared Indonesia (Jakarta)
* **Sistem Operasi:** Ubuntu 24.04 LTS (Noble Numbat - x86_64)
* **Processor (vCPU):** 2 Cores vCPU (Intel Xeon Shared)
* **Total RAM Fisik:** 2.048 MB (2.0 GB / terdeteksi 1.967 MB oleh kernel Linux)
* **Partisi Virtual Memory (Swap):** 2.048 MB (2.0 GB / terdeteksi 2.047 MB) aktif dengan parameter kernel `vm.swappiness=10`
* **Penyimpanan:** 20 GB NVMe Disk (terdeteksi 19 GB partisi root `/dev/sda1`)
* **Alamat IP & Port:** Shared IP `31.59.119.246` dengan SSH Port NAT `21185`
* **Docker Runtime:** Docker Engine Community v27+ dengan driver isolasi memori *cgroups v2*

---

## 2. Visualisasi Alokasi & Arsitektur Proteksi Memori (6 Microservices)

```mermaid
flowchart TD
    subgraph HostVPS["Peladen NAT VPS Xeon Shared (Total RAM Fisik: 1.967 MB)"]
        direction TB
        subgraph InGuestLinux["Realita Metrik Linux Host (free -m | 9 Des 2026)"]
            UsedRAM["RAM Terpakai Host (Used): 785 MB (39.91%)"]
            FreeRAM["Memori Tersedia Bebas (Available): 1.182 MB (60.09%)"]
            BuffCache["Page Buff/Cache Kernel: 784 MB (Siap Didaur Ulang)"]
        end

        subgraph StagingContainers["Staging Sprint 2 - 6 Backend + Caddy: 124.99 MiB"]
            GW["API Gateway Staging (14.16 MiB / 96 MiB)"]
            USR["User Service Staging (19.03 MiB / 96 MiB)"]
            CAT["Catalog Service Staging (17.92 MiB / 96 MiB)"]
            TRK["Tracker Service Staging (18.23 MiB / 96 MiB)"]
            INT["Interaction Service Staging (18.86 MiB / 96 MiB)"]
            NTF["Notification Service Staging (21.57 MiB / 96 MiB)"]
            CAD["Caddy Reverse Proxy Shared (15.22 MiB / 64 MiB)"]
        end

        subgraph ProdContainers["Production MVP Aktif Bersamaan - 4 Backend: 121.62 MiB"]
            PGW["API Gateway Prod (24.96 MiB / 96 MiB)"]
            PUSR["User Service Prod (31.40 MiB / 96 MiB)"]
            PCAT["Catalog Service Prod (33.59 MiB / 96 MiB)"]
            PTRK["Tracker Service Prod (31.67 MiB / 96 MiB)"]
        end

        subgraph SafetySwap["Sabuk Pengaman Swap 2 GB"]
            SW["Swap Terpakai: 1 MB / 2.047 MB (0.05% - Sangat Dingin)"]
        end
    end

    style FreeRAM fill:#d4edda,stroke:#28a745,color:#155724
    style StagingContainers fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
    style ProdContainers fill:#ede9fe,stroke:#6d28d9,color:#4c1d95
    style SafetySwap fill:#fff3cd,stroke:#ffc107,color:#856404
```

---

## 3. Data Pengukuran Empiris Live VPS (6 Service Staging + Production Aktif)

Snapshot diambil langsung di host VPS pada **9 Desember 2026** setelah pembaruan 6 layanan penuh, saat **seluruh 6 microservice Staging (termasuk Web Push VAPID scheduler worker)** berjalan serentak bersama **Caddy Reverse Proxy** dan **4 microservice Production MVP** (total **11 kontainer aktif bersamaan**).

### A. Metrik Memori Server Host (`free -m`)

| Kategori Memori | Total (MB) | Terpakai (*Used*) | Bebas (*Free*) | Bersama (*Shared*) | Buffer/Cache | Tersedia (*Available*) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **RAM Fisik** | **1.967 MB** | **785 MB (39.91%)** | 592 MB | 1 MB | 784 MB | **1.182 MB (60.09%)** |
| **Swap Partition** | **2.047 MB** | **1 MB (0.05%)** | 2.046 MB | - | - | **99.95% Utuh** |

:::note[Penjelasan Metrik Linux]
Kolom **Available (1.182 MB / 60.09%)** adalah indikator kesehatan terpenting. Saat kedua lingkungan (*Staging 6 service* dan *Production*) berjalan serentak, sistem masih memiliki ruang memori siap pakai lebih dari **1,1 GB** dengan penggunaan swap hanya **1 MB**.
:::

### B. Metrik Kontainer Docker Riil (`docker stats --no-stream`)

#### 1. Lingkungan Staging (6 Microservices + Caddy Shared)
| Nama Kontainer | Status (`docker ps`) | Konsumsi Riil (RAM) | Batas Plafon (`mem_limit`) | Persentase Plafon | CPU Usage |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `mojiji_gateway_server_staging` | `Up (healthy)` | **14.16 MiB** | 96 MiB | 14.75% | 0.00% |
| `mojiji_user_server_staging` | `Up (healthy)` | **19.03 MiB** | 96 MiB | 19.82% | 0.00% |
| `mojiji_catalog_server_staging` | `Up (healthy)` | **17.92 MiB** | 96 MiB | 18.67% | 0.00% |
| `mojiji_tracker_server_staging` | `Up (healthy)` | **18.23 MiB** | 96 MiB | 18.99% | 0.00% |
| `mojiji_interaction_server_staging` | `Up (healthy)` | **18.86 MiB** | 96 MiB | 19.65% | 0.00% |
| `mojiji_notification_server_staging` | `Up (healthy)` | **21.57 MiB** | 96 MiB | 22.47% | 0.00% |
| **Subtotal 6 Backend Staging** | **6/6 Healthy** | **109.77 MiB** | **576 MiB** | **19.06%** | **0.00%** |
| `mojiji_caddy_server_staging` *(Shared Ingress)* | `Up 3 weeks` | **15.22 MiB** | 64 MiB | 23.79% | 0.00% |
| **TOTAL STAGING + CADDY (7 KONTAINER)** | **Semua Sehat** | **124.99 MiB** | **640 MiB** | **19.53%** | **0.00%** |

#### 2. Lingkungan Production Aktif Bersamaan (4 Microservices MVP)
| Nama Kontainer | Status (`docker ps`) | Konsumsi Riil (RAM) | Batas Plafon (`mem_limit`) | Persentase Plafon | CPU Usage |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `mojiji_gateway_server_production` | `Up 3 weeks (healthy)` | **24.96 MiB** | 96 MiB | 26.00% | 0.00% |
| `mojiji_user_server_production` | `Up 3 weeks (healthy)` | **31.40 MiB** | 96 MiB | 32.71% | 0.00% |
| `mojiji_catalog_server_production` | `Up 3 weeks (healthy)` | **33.59 MiB** | 96 MiB | 34.99% | 0.00% |
| `mojiji_tracker_server_production` | `Up 3 weeks (healthy)` | **31.67 MiB** | 96 MiB | 32.99% | 0.00% |
| **TOTAL PRODUCTION AKTIF (4 KONTAINER)** | **4/4 Healthy** | **121.62 MiB** | **384 MiB** | **31.67%** | **0.00%** |
| **GRAND TOTAL 11 KONTAINER LIVE BERSAMAAN** | **11/11 Aktif** | **246.61 MiB** | **1.024 MiB** | **24.08%** | **0.00%** |

:::tip[Efisiensi Node.js Express & Zero-Build (6 Microservices)]
Total konsumsi riil seluruh **6 microservices backend Staging** hanya **109.77 MiB** (termasuk `notification-service` yang menjalankan *polling worker* Web Push VAPID setiap 60 detik di **21.57 MiB**). Bahkan saat Staging + Production + Caddy menyala bersamaan (11 kontainer), total beban seluruh kontainer Docker hanya **246.61 MiB (~12.54% dari kapasitas 1.967 MB RAM host)**.
:::

### C. Metrik Penyimpanan Disk & Keamanan Berkas Rahasia
* **Partisi Root (`/` via `df -h /`):** Terpakai **7.3 GB** dari total kapasitas **19 GB** (utilitas **40%**, tersisa **12 GB** ruang bebas).
* **Izin Berkas `.env` Staging (`ls -la`):** `-rw-------` (**`chmod 600`**) pada `/home/aji/mojiji-staging/.env`, hanya dapat dibaca oleh pemilik akun `aji`.

### D. Bukti Verifikasi Endpoint Publik Staging (`https://staging.mojiji.web.id`)
Pengujian langsung melalui URL publik HTTPS Staging (Caddy → API Gateway → 6 Microservices):

| Endpoint Uji | Service Tujuan | Hasil HTTP & Respons | Status |
| :--- | :--- | :--- | :---: |
| `GET /api/health` | `api-gateway` | `200 OK`: `{"status":"ok","service":"api-gateway"}` | Lulus |
| `GET /api/interaction/health` | `interaction-service` | `200 OK`: `{"status":"ok","service":"interaction-service"}` | Lulus |
| `GET /api/interaction/comments?mediaType=anime&malId=20` | `interaction-service` + Supabase | `200 OK`: mengembalikan data komentar publik & paginasi | Lulus |
| `GET /api/notifications/health` | `notification-service` | `200 OK`: `{"status":"ok","service":"notification-service"}` | Lulus |
| `GET /api/notifications/public-key` | `notification-service` (VAPID) | `200 OK`: mengembalikan `STAGING_VAPID_PUBLIC_KEY` valid | Lulus |
| `GET /api/auth/*`, `/api/catalog/*`, `/api/tracker` | `user`, `catalog`, `tracker` | Routing Gateway aktif, proteksi auth `401` & header keamanan Caddy aktif | Lulus |

### E. Data Baseline Pembanding: Mode Hemat Sumber Daya (Staging DOWN & Production UP)
Berdasarkan snapshot pembanding saat **Staging Environment Toggle** dimatikan (`DOWN`) sementara **Production** tetap aktif:
* **RAM Host (`free -m`):** Used **606 MB**, Available **1.361 MB (69.2%)**, Swap **0 MB**.
* **Kontainer Aktif:** 4 backend Production + Caddy (**134.41 MiB** total).
* **Status Staging (`docker ps -a`):** Seluruh 6 kontainer backend staging berhenti bersih tanpa memutus koneksi Caddy maupun Production.

### F. Klarifikasi Indikator RAM Panel Provider vs Realita Kontainer
Dashboard hypervisor provider (KVM/Proxmox) terkadang menampilkan persentase penggunaan RAM lebih tinggi karena turut menghitung *page buffer/cache* kernel Linux (**784 MB**). Di dalam sistem operasi Linux (`free -m`), memori cache tersebut langsung dilepaskan otomatis ketika aplikasi membutuhkan ruang tambahan, sehingga kapasitas bebas riil host tetap **1.182 MB (60.09%)**.

### G. Verifikasi Empiris Penuh 13 Kontainer Aktif (Produksi Penuh `v1.1.0` & `v1.2.0`)

Snapshot riil diambil langsung dari log pipeline `production.yml` saat rilis **`v1.1.0`** (`5b537d6`, image `prod-5b537d67891ccd14c4e1f619b6bc56834dd908b2`), ketika **seluruh 13 kontainer** (**6 Production + 6 Staging + Caddy**) berjalan bersamaan (topologi kontainer identik dipertahankan pada rilis final **`v1.2.0`**, dengan `docs.mojiji.web.id` di-host di GitHub Pages = `0 MB` beban VPS):

| Lingkungan | Rincian Konsumsi Kontainer (`docker stats --no-stream`) | Subtotal RAM |
| :--- | :--- | :---: |
| **6 Microservices Production** | `api-gateway` (`17.21 MiB`), `user-service` (`22.28 MiB`), `catalog-service` (`23.62 MiB`), `tracker-service` (`20.71 MiB`), `interaction-service` (`20.89 MiB`), `notification-service` (`22.29 MiB`) | **127.00 MiB** |
| **6 Microservices Staging + Caddy** | `api-gateway` (`13.86 MiB`), `user-service` (`19.63 MiB`), `catalog-service` (`18.10 MiB`), `tracker-service` (`17.91 MiB`), `interaction-service` (`18.40 MiB`), `notification-service` (`20.89 MiB`), `caddy` (`21.62 MiB`) | **130.41 MiB** |
| **TOTAL 13 KONTAINER AKTIF** | Seluruh stack Production & Staging menyala serentak | **257.41 MiB** |

* **Metrik Host (`free -m`):** Used **`795 MB`** (**40.42%** dari `1.967 MB`), Available **`1.172 MB`** (**59.58%**), Buff/Cache `1.278 MB`, Swap `23 MB / 2.047 MB`, **lebih rendah dari proyeksi awal `845 MB` (`42.96%`)** dan jauh di bawah ambang batas 75% PRD (`1.536 MB`).

---

## 4. Perbandingan Anggaran Teoritis vs Pengukuran Riil (6 Microservices)

| Komponen | Anggaran Plafon (`mem_limit`) | Pengukuran Riil Live | Efisiensi / Sisa Ruang | Keterangan |
| :--- | :---: | :---: | :---: | :--- |
| **6 Microservices Staging** | 576 MiB | **109.77 MiB** | Hemat 80.94% | Termasuk worker polling `notification-service` |
| **Caddy Reverse Proxy (Shared)** | 64 MiB | **15.22 MiB** | Hemat 76.21% | Single binary Go stabil (uptime 3 minggu) |
| **Total Staging + Caddy (7 Kontainer)** | 640 MiB | **124.99 MiB** | Hemat 80.47% | Jauh di bawah estimasi awal Sprint 1 |
| **Total 11 Kontainer (Staging + Prod MVP)** | 1.024 MiB | **246.61 MiB** | Hemat 75.92% | Hanya 12.54% dari RAM fisik VPS |

---

## 5. Analisis Ambang Batas Keamanan PRD (75% Threshold)

Ketentuan dalam Dokumen PRD Mojiji Bab 19 menyatakan:
* **Kapasitas RAM Fisik Host:** 2.048 MB (terdeteksi kernel: 1.967 MB)
* **Batas Toleransi Maksimum (75%):**
  $$75\% \times 2.048\text{ MB} = 1.536\text{ MB}$$
* **Ruang Kosong Wajib (*Safety Headroom* 25%):** 512 MB

### Proyeksi Dua Lingkungan Penuh (6 Staging + 6 Production + Caddy = 13 Kontainer):
Saat `interaction-service` dan `notification-service` ditambahkan ke Production, dengan asumsi konservatif masing-masing ~30 MiB saat stabilisasi produksi (+60 MiB):
$$\text{RAM Host Terpakai Aktual (6 Staging + 4 Prod + Caddy)} = 785\text{ MB } (39.91\%)$$
$$\text{Proyeksi RAM Host Penuh (6 Staging + 6 Prod + Caddy)} \approx 785\text{ MB} + 60\text{ MB} = 845\text{ MB}$$
$$\text{Persentase Proyeksi terhadap Total RAM Kernel} = \frac{845\text{ MB}}{1.967\text{ MB}} \times 100\% = 42.96\%$$

```mermaid
flowchart LR
    A["Total RAM Kernel: 1.967 MB"] --> B["Ambang Batas PRD (75%): 1.536 MB"]
    B --> C["Aktual 6 Staging + 4 Prod: 785 MB (39.91%)"]
    C --> D["Proyeksi Penuh 6 Staging + 6 Prod: ~845 MB (42.96%)"]
    D --> E["STATUS: AMAN JAUH DI BAWAH 75%"]
```

---

## 6. Keputusan Resmi Operasional Staging: Mode A (Always-On)

Sesuai kriteria ambang batas memori operasional pada PRD:
* Jika beban memori $> 75\%$ (1.536 MB) saat dua lingkungan menyala $\rightarrow$ Aktifkan **Mode B (On-Demand)**.
* Jika beban memori $\le 75\%$ (1.536 MB) saat dua lingkungan menyala $\rightarrow$ Pertahankan **Mode A (Always-On)**.

### KEPUTUSAN OPERASIONAL RESMI: **MODE A (ALWAYS-ON)** DIPERTAHANKAN
1. **Status Operasional:** Staging (6 Microservices penuh) tetap beroperasi secara **24/7** di `https://staging.mojiji.web.id`.
2. **Justifikasi Empiris (6 Service Live):**
   * Penggunaan RAM aktual host hanya **39.91% (785 MB)** saat Staging 6 service dan Production menyala serentak, menyisakan **1.182 MB (60.09%)** RAM *available* dan swap terpakai hanya **1 MB**.
   * Proyeksi ekspansi 6 service penuh di Production pun hanya menyentuh **~42.96%**, masih memiliki margin keamanan lebih dari **32% di bawah ambang batas PRD**.
3. **Keuntungan Tim Sprint 2:**
   * Tim QA (Nadia) dapat menjalankan regresi Postman Sprint 2 (Komentar & Notifikasi) kapan pun tanpa perlu menyalakan staging secara manual.
   * Tim Frontend (Dika) & Backend (Syafii) mendapatkan umpan balik integrasi langsung setiap kali PR di-merge ke `develop`.

:::note[Kesiagaan Mode B (On-Demand Darurat)]
Skrip `infra/scripts/staging-down.sh`, `staging-up.sh`, dan workflow GitHub Actions `staging-toggle.yml` tetap terpelihara penuh (mendukung 6 service secara dinamis) sebagai SOP darurat apabila sewaktu-waktu terjadi lonjakan trafik atau beban memori melampaui 75%.
:::

---

## 7. Mekanisme Proteksi Memori & Pencegahan Out-Of-Memory (OOM)

```mermaid
graph TD
    A["Beban Permintaan / Trafik Masuk"] --> B{"Batas Memori Node.js"}
    B -->|"Heap <= 64 MB"| C["Garbage Collector V8 Dijalankan Normal"]
    B -->|"Heap Menembus Batas"| D["V8 OOM Crash Terisolasi pada 1 Kontainer"]

    A --> E{"Batas Kontainer Docker"}
    E -->|"RAM Kontainer <= 96 MB"| F["Cgroup v2 Mengizinkan Alokasi"]
    E -->|"RAM Melebihi 96 MB"| G["Docker Cgroup Menghentikan Kontainer Terkait Saja"]

    A --> H{"Sabuk Pengaman Host VPS"}
    H -->|"Lonjakan Sesaat"| I["Partisi Swap 2 GB Menampung Spike Tanpa Kernel Freeze"]
```

1. **Docker Hard Limit (`mem_limit: 96m`):** Setiap dari 6 microservice dibatasi maksimal 96 MiB pada level cgroup kernel Linux.
2. **Node.js Heap Management (`NODE_OPTIONS="--max-old-space-size=64"`):** Memaksa V8 melakukan *garbage collection* sebelum heap melampaui 64 MB.
3. **Database Connection Pool Limiting (`max: 3`):** Membatasi koneksi PostgreSQL ke Supabase maksimal 3 koneksi per microservice.
4. **Buffer Swap Aktif (`2 GB`, `vm.swappiness=10`):** Menjaga kestabilan host jika terjadi lonjakan memori mendadak.
5. **Docker Log Rotation (`max-size: 10m`, `max-file: 3`):** Mencegah berkas log kontainer memenuhi disk NVMe 19 GB.

---

## 8. Panduan Perintah Pemantauan Harian DevOps

Untuk memantau stabilitas memori di server VPS via SSH Port `21185`:

```bash
# 1. Cek ringkasan penggunaan RAM dan Swap fisik server
free -m

# 2. Pantau penggunaan resource seluruh kontainer secara instan
docker stats --no-stream

# 3. Cek status healthcheck seluruh kontainer aktif
docker ps --format "table {{.Names}}\t{{.Status}}"

# 4. Cek apakah ada peristiwa OOM Killer yang dipicu oleh kernel Linux
sudo dmesg -T | grep -i -E "oom|killed process"
```

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
