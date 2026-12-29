---
title: "Panduan Skrip Operasional, Auto-Rollback & Staging ON/OFF"
sidebar_label: "Skrip Rollback & Staging"
sidebar_position: 11
description: "Inventaris skrip infra/scripts/, perbandingan auto-rollback vs manual rollback, kebijakan Zero Data Loss, dan panduan Staging ON/OFF via GitHub Actions."
tags: [infrastruktur, devops, scripts, rollback, automation, staging, sprint-review]
---

# Panduan Skrip Operasional, Auto-Rollback & Staging ON/OFF

Dokumen ini memuat panduan komprehensif penggunaan skrip otomasi infrastruktur peladen, perbandingan mekanisme rollback otomatis versus manual, tata cara penanganan insiden darurat, pengoperasian lingkungan Staging berbasis tombol (*Staging ON/OFF via GitHub Actions*), serta ringkasan kesiapan infrastruktur produksi.

---

## 1. Inventaris Skrip Operasional Peladen (`infra/scripts/`)

Seluruh skrip otomasi disimpan di dalam direktori `infra/scripts/` pada repositori dan dieksekusi di server VPS dengan hak akses eksekusi (`chmod +x`):

```text
infra/scripts/
├── check-health.sh    # Pemeriksaan berkala /health 6 layanan + DB probe Production & Staging + RAM/Disk VPS
├── deploy.sh          # Orkestrator deployment otomatis (pull, pg_dump prod, migrasi, switch, healthcheck, auto-rollback)
├── rollback.sh        # Skrip darurat manual on-demand untuk kembali ke .last_good_tag
├── staging-up.sh      # Menyalakan 6 microservices staging & reload konfigurasi Caddy
└── staging-down.sh    # Mematikan 6 microservices staging guna membebaskan RAM saat mode hemat
```

### Tabel Rangkuman Peran & Penggunaan Skrip

| Nama Skrip | Lingkup & Peran | Pemicu / Pemanggil | Contoh Perintah Eksekusi |
| :--- | :--- | :--- | :--- |
| **`check-health.sh`** | Memeriksa `/api/health`, `/api/auth/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`, DB probe Supabase, serta RAM/disk/container VPS. | Workflow `health-monitor.yml` (setiap 6 jam) atau DevOps di VPS | `./infra/scripts/check-health.sh all` |
| **`deploy.sh`** | Orkestrasi rilis baru secara menyeluruh: `pg_dump` (production), migrasi database, pull image GHCR, swap kontainer, reload Caddy (`--adapter caddyfile`), dan **auto-rollback** jika healthcheck gagal. | DevOps di VPS atau acuan alur CI/CD | `./infra/scripts/deploy.sh production <image_tag>` |
| **`rollback.sh`** | Pemulihan darurat manual instan ke tag stabil sebelumnya yang tercatat di `.last_good_tag`. | DevOps Engineer via SSH terminal VPS | `./infra/scripts/rollback.sh production` |
| **`staging-up.sh`** | Menghidupkan microservices staging dan memuat ulang reverse proxy Caddy secara *zero-downtime*. | GitHub Actions Workflow Dispatch atau DevOps di VPS | `./infra/scripts/staging-up.sh` |
| **`staging-down.sh`** | Menghentikan kontainer staging untuk menghemat penggunaan RAM VPS saat mode hemat diperlukan. | GitHub Actions Workflow Dispatch atau DevOps di VPS | `./infra/scripts/staging-down.sh` |

---

## 2. Perbandingan: Auto-Rollback (`deploy.sh`) vs Manual Rollback (`rollback.sh`)

Sering kali timbul pertanyaan mengenai perbedaan kedua mekanisme rollback ini. Keduanya saling melengkapi dalam strategi pemulihan bencana (*Disaster Recovery*):

```mermaid
flowchart TD
    subgraph AutoRollbackPath["1. Auto-Rollback (Didorong oleh deploy.sh)"]
        Deploy[CI/CD Menjalankan deploy.sh] --> Migrasi[Migrasi Database dbmate up]
        Migrasi --> UpContainers[Jalankan Kontainer Tag Baru]
        UpContainers --> HealthCheck{Pemeriksaan Healthcheck /api/health}
        HealthCheck -->|Gagal / Timeout 10x| AutoTrigger[Auto-Rollback Terpicu Otomatis!]
        AutoTrigger --> RevertAuto[Kembali ke Tag Stabil .last_good_tag]
        HealthCheck -->|Sukses 200 OK| DeployOK[Deploy Sukses & Simpan Tag Baru]
    end

    subgraph ManualRollbackPath["2. Manual Rollback (Didorong oleh rollback.sh)"]
        LiveBug[Deploy Sukses TAPI Ada Bug Fungsional Kritis di Lapangan] --> DevAlert[QA / User Melaporkan Anomali]
        DevAlert --> SSH[DevOps Login SSH ke VPS]
        SSH --> ExecManual[Jalankan ./infra/scripts/rollback.sh production]
        ExecManual --> RevertManual[Sistem Kembali ke Tag Stabil Sebelumnya]
    end

    style AutoTrigger fill:#f8d7da,stroke:#dc3545,color:#721c24
    style ExecManual fill:#fff3cd,stroke:#ffc107,color:#856404
```

| Aspek Pembeda | `deploy.sh` (Auto-Rollback) | `rollback.sh` (Manual Rollback) |
| :--- | :--- | :--- |
| **Kapan Dijalankan?** | Berjalan otomatis saat proses deployment rilis baru sedang berlangsung di pipeline. | Dijalankan kapan saja secara manual oleh DevOps ketika aplikasi rilis terbaru lolos healthcheck namun ternyata memiliki bug fungsional kritis (misal: halaman putih, tombol tidak berfungsi). |
| **Pemicu Kegagalan** | Endpoint `/api/health` mengembalikan error `500`, koneksi crash, atau *timeout* setelah 10 kali percobaan verifikasi. | Keputusan insinyur DevOps / permintaan darurat dari QA Lead dan Project Manager. |
| **Intervensi Manusia** | **Nol (100% Otomatis).** Pipeline langsung membatalkan deployment dan memulihkan kontainer lama tanpa menunggu manusia bangun di malam hari. | **Manual.** DevOps harus masuk ke VPS via SSH dan menjalankan satu baris perintah. |
| **Penyimpanan State** | Jika sukses, memperbarui isi berkas `.last_good_tag`. Jika gagal, membaca `.last_good_tag` untuk rollback. | Hanya membaca `.last_good_tag` lama dan mengembalikan kontainer ke versi stabil tersebut. |

---

## 3. Panduan Langkah Demi Langkah: Menjalankan Manual Rollback di VPS

Jika terjadi insiden darurat di mana aplikasi rilis terbaru harus segera dikembalikan ke versi sebelumnya:

### Langkah 1: Hubungkan Diri ke Server VPS via SSH
Gunakan kunci SSH privat yang terdaftar pada akun `aji`:
```bash
ssh mojiji
# atau secara eksplisit:
ssh -p 21185 aji@31.59.119.246
```

### Langkah 2: Masuk ke Direktori Kerja Proyek
Seluruh skrip operasional membaca berkas `.env` dan `docker-compose.server.yml` secara relatif dari direktori lingkungan masing-masing:
```bash
# Untuk Production:
cd /home/aji/mojiji-production

# Untuk Staging:
cd /home/aji/mojiji-staging
```

### Langkah 3: Eksekusi Skrip Rollback
Berikan argumen lingkungan yang ingin dipulihkan (`production` atau `staging`):
```bash
# Untuk memulihkan lingkungan Production:
./infra/scripts/rollback.sh production

# Untuk memulihkan lingkungan Staging:
./infra/scripts/rollback.sh staging
```

### Langkah 4: Verifikasi Hasil Pemulihan
Skrip `rollback.sh` akan otomatis menampilkan log pergantian kontainer dan melakukan pengujian status HTTP. Pastikan terminal menampilkan:
```text
[INFO] Verifikasi endpoint kesehatan...
[OK] Layanan sehat kembali (HTTP 200) pada versi stabil sebelumnya!
```

---

## 4. Filosofi Penanganan Database: Mengapa Dilarang Rollback Skema Otomatis?

:::danger[Prinsip Perlindungan Data (Zero Data Loss Policy)]
Baik `deploy.sh` maupun `rollback.sh` **tidak pernah** menjalankan perintah `dbmate down` atau membatalkan migrasi database secara otomatis.
:::

**Alasan Teknis & Bisnis:**
1. **Risiko Kehilangan Data Permanen:** Perintah `migrate down` umumnya berisi `DROP COLUMN` atau `DROP TABLE`. Jika perintah ini dieksekusi secara otomatis saat ada data transaksi pengguna baru yang masuk, data tersebut akan hilang seketika dan tidak dapat dipulihkan.
2. **Backward-Compatible Migration:** Seluruh skema database yang dirancang oleh DBA (Ryan) wajib menganut prinsip *expand-contract*:
   * Kolom baru wajib bersifat `NULLABLE` atau memiliki nilai bawaan (`DEFAULT`).
   * Service versi lama tetap dapat berjalan dengan lancar meskipun kolom baru sudah ada di database.
3. **Solusi Standar Industri:** Jika terjadi kesalahan skema DDL, tim DBA dan Backend akan merilis perbaikan cepat (*hotfix*) menggunakan berkas migrasi baru (*forward-fix migration*) daripada melakukan rollback mundur.

---

## 5. Pengoperasian Staging ON/OFF via GitHub Actions (Tanpa Akses SSH)

Bagi anggota tim yang tidak memiliki akses SSH langsung ke peladen VPS (misalnya QA Tester Nadia atau Frontend Developer Andika), disediakan panel kendali berbasis antarmuka web di GitHub Actions:

```mermaid
sequenceDiagram
    actor Tim as Tim QA / Developer (Tanpa SSH)
    participant UI as GitHub Actions UI (Browser)
    participant WF as Workflow staging-toggle.yml
    participant VPS as Peladen VPS (mojiji-1966)

    Tim->>UI: Buka Tab Actions -> Staging Environment Toggle
    Tim->>UI: Klik 'Run workflow' -> Pilih 'UP' atau 'DOWN'
    UI->>WF: Dispatch Workflow Event
    WF->>VPS: Eksekusi SSH Command (Deteksi Dinamis 6 Service)
    alt Pilihan UP
        VPS->>VPS: docker compose up -d (6 Backend Microservices + Caddy)
        VPS->>VPS: caddy reload (Buka Proxy Staging)
        VPS-->>UI: Staging Aktif & Sehat (HTTP 200)
    else Pilihan DOWN
        VPS->>VPS: docker stop (Matikan 6 Backend, Caddy Tetap Hidup)
        VPS-->>UI: Staging Dimatikan (RAM VPS Terbebas)
    end
    UI-->>Tim: Notifikasi Status Hijau Selesai
```

### Panduan Menggunakan Tombol Toggle:
1. Buka repositori **GitHub Mojiji AnimeList**.
2. Masuk ke tab **Actions** pada menu atas repositori.
3. Pada panel samping kiri, klik **`Staging Environment Toggle (ON / OFF)`**.
4. Klik menu tarik-turun **Run workflow**:
   * **Use workflow from:** Pilih branch default (`develop`).
   * **Aksi kontrol lingkungan staging:**
     * Pilih **`UP`** untuk menghidupkan seluruh 6 backend staging.
     * Pilih **`DOWN`** untuk menonaktifkan 6 backend staging saat ingin menghemat RAM server.
5. Klik tombol **Run workflow**. Dalam 10–15 detik, status lingkungan akan langsung berubah di VPS.

:::note[Mengapa Muncul Pilihan Branch ("Use workflow from")?]
Pilihan branch pada tombol *Run workflow* adalah mekanisme bawaan GitHub Actions untuk menentukan dari branch mana file definisi YAML alur kerja akan dibaca. Selalu pilih branch **`develop`** (atau `main`) untuk memastikan parameter dan konfigurasi SSH yang digunakan adalah versi resmi terbaru.
:::

---

## 6. Rekap Kesiapan Infrastruktur Final (`v1.2.0`)

1. **Kestabilan Lingkungan Staging, Production & Portal Dokumentasi:** Staging aktif normal (**Mode A: Always-On**) di `https://staging.mojiji.web.id`, Production rilis final **`v1.2.0`** aktif penuh di `https://mojiji.web.id` dengan sertifikat SSL otomatis Let's Encrypt, serta portal dokumentasi live di `https://docs.mojiji.web.id` (GitHub Pages, `0 MB` beban VPS).
2. **Kesehatan Endpoint Inti & Fitur Lanjutan:** Seluruh 6 microservice di kedua lingkungan (`api-gateway`, `user-service`, `catalog-service`, `tracker-service`, `interaction-service`, `notification-service`) telah teruji dan dipantau setiap 6 jam melalui `check-health.sh` & workflow `health-monitor.yml`.
3. **Ketahanan Sistem (*Reliability*):** Mekanisme auto-rollback (`deploy.sh` & workflow `staging.yml`/`production.yml`), skrip pemulihan manual (`rollback.sh`), isolasi jaringan `mojiji_prod_internal`, backup pre-migrasi `pg_dump`, filter `paths-ignore` untuk dokumen, dan kontrol dinamis 6 service (`staging-toggle.yml`) telah tervalidasi pada peladen VPS.
4. **Efisiensi Beban RAM:** Pada pengukuran aktual 13 kontainer aktif bersamaan (`6 Staging + Caddy + 6 Production`, 20 Desember 2026), total beban kontainer hanya **`257.41 MiB`** dan RAM host **`795 MB` (`40.42%`)**, menyisakan **`1.172 MB` (`59.58%`)** RAM *available* pada VPS 2 GB.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
