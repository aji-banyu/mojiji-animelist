---
title: "Inventaris Batasan Free Hosting & Mitigasi Risiko"
sidebar_label: "Batasan Hosting & Mitigasi"
sidebar_position: 9
description: "Inventaris kuota aktual Supabase, Upstash Redis, NAT VPS 2 GB RAM, dan GitHub Pages, matriks risiko kegagalan, fallback caching, dan checklist pra-demo."
tags: [infrastruktur, devops, free-hosting, supabase, upstash, vps, shared-hosting, quota, mitigasi]
---

# Inventaris Batasan Free Hosting & Mitigasi Risiko

Dokumen ini mencatat batasan teknis (*quotas & limitations*), hasil pemeriksaan angka kuota aktual (**baseline 9 Desember 2026** serta pembaruan pengukuran penuh 13 kontainer pada **20 Desember 2026** yang berlanjut pada rilis final **`v1.2.0`**), potensi risiko kegagalan sistem, strategi mitigasi defensif, serta prosedur langkah antisipasi sebelum demo (*pre-demo checklist*) pada proyek **Mojiji AnimeList**.

---

## 1. Snapshot Pemeriksaan Kuota Aktual (`v1.2.0`)

Pemeriksaan langsung dilakukan terhadap seluruh komponen infrastruktur *free-tier* (audit baseline **9 Desember 2026** saat 11 kontainer menyala), diperbarui dengan pengukuran VPS penuh **13 kontainer** (`6 Staging + 1 Caddy + 6 Production`, **20 Desember 2026**), dan dilengkapi isolasi portal dokumentasi `docs.mojiji.web.id` di **GitHub Pages** pada rilis final **`v1.2.0`** (**29 Desember 2026**):

| Layanan & Lingkungan | Status Operasional | Konsumsi Aktual | Batas Free Tier / Kapasitas | Persentase Terpakai | Status Kuota |
| :--- | :---: | :--- | :--- | :---: | :---: |
| **Supabase Staging** *(Singapore `ap-southeast-1`)* | **Healthy / Active** *(8/60 conns, CPU 2%, RAM 53%)* | **11 MB** *(11.556.531 bytes)* | 500 MB DB Storage | **2.20%** | Sangat Aman |
| **Supabase Production** *(Singapore `ap-southeast-1`, verifikasi 23 Des 2026)* | **Healthy / Active** *(8/8 migrasi, 30 constraint)* | **11.36 MB** | 500 MB DB Storage | **2.27%** | Sangat Aman |
| **Upstash Redis** *(Shared Staging & Prod, TLS `ap-southeast-1`)* | **Active ($0.00 Free Tier)** *(81 keys, `mojiji_staging:` / `mojiji_prod:`)* | • Commands: **420 / bulan**<br>• Storage: **606 KB**<br>• Bandwidth: **2 MB** | • 500.000 commands/bulan<br>• 250 MB Storage<br>• 10 GB Bandwidth | • **0.08%**<br>• **0.24%**<br>• **0.02%** | Sangat Aman |
| **VPS RAM Fisik** *(NAT VPS Ubuntu 24.04 - `#1966`, 13 Kontainer)* | **13 Kontainer Live Healthy** *(6 Staging + Caddy + 6 Prod)* | • Used Host: **795 MB**<br>• Available: **1.172 MB**<br>• Beban 13 Kontainer: **257.41 MiB** | 1.967 MB RAM Kernel *(Ambang 75% PRD: 1.536 MB)* | **40.42%** *(Available 59.58%)* | Sangat Aman |
| **VPS Swap** *(snapshot 13 Kontainer)* | **Aktif (`vm.swappiness=10`)** | **23 MB** | 2.047 MB | **1.12%** | Stabil / Aman |
| **VPS Disk NVMe** (`/dev/sda1`) | **Sehat** | **7.3 GB** *(tersisa 12 GB)* | 19 GB Partisi Root *(20 GB NVMe)* | **40.00%** | Aman |
| **GitHub Pages** *(Portal `docs.mojiji.web.id`)* | **Live HTTPS (`200 OK`)** | **~15 MB** static build (`0 MB` beban VPS) | 1 GB site size / 100 GB bandwidth per bulan | **~1.50%** | Sangat Aman |

:::tip[Kesimpulan Audit Kuota Final]
Seluruh kuota *free hosting* berada pada level utilisasi sangat rendah (**< 3%** di Supabase, **< 1%** di Upstash Redis, **~1.5%** di GitHub Pages), serta beban VPS penuh **13 kontainer** (`6 Staging + Caddy + 6 Production`) hanya berada di **40.42% RAM host** (`795 MB` used, `1.172 MB` available, dan total kontainer **`257.41 MiB`**), jauh di bawah ambang batas 75% PRD (`1.536 MB`). Detail per kontainer tercatat pada [`ram.md`](ram.md).
:::

---

## 2. Peta Risiko Infrastruktur & Alur Penanganan Otomatis

```mermaid
flowchart TD
    subgraph RequestFlow["Alur Permintaan Pengguna"]
        Client["Pengguna / Browser Web"] --> EdgeRouter["Router Edge Provider: 31.59.119.246"]
        EdgeRouter -->|"SNI Domain Routing"| Caddy["Caddy Reverse Proxy"]
        Caddy --> Backend["6 Express Microservices Backend"]
    end

    subgraph FreeTierRisks["Penyedia Layanan Cloud & Potensi Risiko"]
        Backend -->|"Kueri SQL"| Supabase["Supabase PostgreSQL (2 Project Terpisah)"]
        Backend -->|"Cache / Rate Limit"| Upstash["Upstash Redis (Prefix mojiji_staging: & mojiji_prod:)"]
        Caddy & Backend --> VPS["NAT VPS Ubuntu 24.04 Xeon Shared"]

        S_Risk["Risiko Supabase:\n• Auto-Pause 7 Hari Inaktif\n• Kuota DB 500 MB (Aktual: 11 MB)\n• Max 2 Projects"]
        U_Risk["Risiko Upstash:\n• 500k Commands/Bulan (Aktual: 420)\n• Storage 250 MB (Aktual: 606 KB)\n• Bandwidth 10 GB (Aktual: 2 MB)"]
        V_Risk["Risiko NAT VPS Shared:\n• Shared IP: Port SSH 21185\n• Raw IP 80/443 Ditutup\n• Disk 20 GB NVMe (Aktual: 7.3 GB / 40%)\n• Blokir Port SMTP & ICMP ping"]

        Supabase -.-> S_Risk
        Upstash -.-> U_Risk
        VPS -.-> V_Risk
    end

    subgraph Mitigations["Strategi Mitigasi Teruji"]
        S_Risk ==> M_Supa["1. Health Monitor 6 Jam + Warm Query H-1\n2. Automated pg_dump di VPS\n3. Pool Koneksi Max 3/service"]
        U_Risk ==> M_Upst["1. Pasang TTL Wajib pada Cache\n2. Graceful Fallback (Try-Catch)\n3. Isolasi Prefix mojiji_staging: & mojiji_prod:"]
        V_Risk ==> M_VPS["1. Akses SSH via Port 21185 (ssh mojiji)\n2. Routing Web via Domain Resmi\n3. Docker Log Rotation & Prune Berkala\n4. Staging Mode A Always-On (40.42% RAM / 13 Kontainer)"]
    end

    style FreeTierRisks fill:#fff3cd,stroke:#ffc107,color:#856404
    style Mitigations fill:#d4edda,stroke:#28a745,color:#155724
```

---

## 3. Matriks Rinci Batasan Layanan, Risiko & Mitigasi

| Komponen & Provider | Kuota Paket Gratis (*Free Tier Limit*) | Dampak / Risiko Kegagalan | Strategi Mitigasi Proaktif Tim DevOps & Backend |
| :--- | :--- | :--- | :--- |
| **Supabase**<br>*(PostgreSQL Multi-Schema)* | • **Maksimal 2 project aktif** per organisasi (*Staging* & *Production*).<br>• Kuota penyimpanan database: **500 MB** *(Aktual: 11 MB per env)*.<br>• **Auto-Pause (Hibernasi):** Proyek di-*pause* otomatis jika tidak ada aktivitas selama **7 hari** berturut-turut.<br>• Batas 60 koneksi direct/pooler. | • Jika proyek terhibernasi saat sesi demo atau evaluasi dosen, backend melempar error `ECONNREFUSED` / `500`.<br>• Kehilangan data jika skema rusak tanpa cadangan. | 1. **Pemanasan Pra-Demo (Keep-Alive):** DevOps membuka aplikasi Staging & Production serta mengecek `/api/health` dan endpoint DB H-1 & H-2 jam sebelum presentasi.<br>2. **Automated `pg_dump` di Host VPS:** Workflow `production.yml` mengeksekusi dump SQL ke `/home/aji/mojiji-production/backups/` sebelum migrasi.<br>3. **Connection Pool Management:** Pool dibatasi `max: 3` koneksi per service melalui Supabase Session Pooler (port 5432). |
| **Upstash**<br>*(Redis Serverless Cache)* | • Kuota permintaan: **500.000 commands / bulan** *(Aktual: 420 commands)*.<br>• Penyimpanan data memori: **250 MB** *(Aktual: 606 KB)*.<br>• Bandwidth bulanan: **10 GB** *(Aktual: 2 MB)*.<br>• 1 database gratis dipakai bersama dengan isolasi key prefix. | • Jika kuota bulanan habis, Upstash melempar exception limit request.<br>• Jika backend tidak menangani error ini, katalog bisa gagal dimuat. | 1. **Cache TTL Wajib:** Seluruh penulisan cache menyertakan durasi kedaluwarsa.<br>2. **Graceful Fallback:** Operasi Redis dibungkus `try-catch` sehingga jika Redis gagal/limit, `catalog-service` langsung mengambil data dari Tenrai API.<br>3. **Isolasi Prefix Key:** Menggunakan `mojiji_staging:` untuk Staging dan `mojiji_prod:` untuk Production agar data cache tidak bentrok di 1 instance Redis. |
| **Peladen VPS**<br>*(NAT VPS Xeon Shared Ubuntu 24.04 LTS)* | • **Shared Public IP (`31.59.119.246`)**: Port SSH eksternal di-forward ke **`21185`**.<br>• **Port 80/443 via IP Ditutup**: Hanya bisa diakses via FQDN domain.<br>• **Disk:** **20 GB NVMe** *(Aktual: 7.3 GB / 40% di `/dev/sda1`)*.<br>• **RAM Fisik:** 2.048 MB (1.967 MB kernel) + Swap 2 GB *(Aktual 20 Des: 795 MB used / 23 MB swap)*.<br>• **Port Diblokir:** SMTP (25, 465, 587), FTP (21), cPanel (2082-2096), ICMP ping. | • Gagal login SSH jika tidak memakai port `21185`.<br>• Akses web via IP mentah ditolak.<br>• Disk 19 GB penuh jika image lama & log Docker menumpuk.<br>• Potensi salah baca indikator RAM hypervisor panel provider. | 1. **SSH Key Shortcut (`ssh mojiji`):** Memakai port `21185` + `PermitRootLogin no`.<br>2. **Domain-Only Web Ingress:** Routing penuh via `mojiji.web.id` & `staging.mojiji.web.id` di Caddy.<br>3. **Disk Hygiene:** Jalankan `docker image prune -f` berkala bila disk melewati 70%.<br>4. **Transparansi RAM:** Beban riil seluruh **13 kontainer** hanya **257.41 MiB**, menyisakan **1.172 MB Available RAM**. |

---

## 4. Desain Pertahanan Mandiri: Graceful Fallback Backend

Contoh implementasi standar pada Express microservice (`services/catalog-service`) untuk menangani potensi limit Upstash Redis:

```javascript
// Standar Defensive Caching pada Express Microservices
async function getCatalogDetail(id) {
  const cacheKey = `${process.env.REDIS_KEY_PREFIX || 'mojiji_staging:'}catalog:${id}`;

  // 1. Coba ambil dari Cache (Upstash)
  try {
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
  } catch (err) {
    // Graceful Fallback: Jangan lempar error ke user jika Redis down/limit!
    console.warn(`[REDIS_FALLBACK] Gagal membaca cache untuk ID ${id}. Lanjut ke API.`, err);
  }

  // 2. Ambil dari sumber utama (Tenrai API v1)
  const sourceData = await fetchFromTenraiApi(id);

  // 3. Simpan ke Cache dengan TTL terukur (misal: 86400 detik = 24 jam)
  try {
    await redisClient.set(cacheKey, JSON.stringify(sourceData), 'EX', 86400);
  } catch (err) {
    console.warn(`[REDIS_FALLBACK] Gagal menyimpan cache untuk ID ${id}. Lanjutkan respons.`, err);
  }

  return sourceData;
}
```

---

## 5. Analisis Teknis: Indikator RAM Panel Provider vs Realita Kontainer

:::note[Penjelasan untuk Evaluasi Dosen]
Saat membuka dashboard VPS provider (`mojiji #1966`), indikator RAM panel hypervisor sering menampilkan persentase tinggi.

**Fakta Teknis Empiris (Pembaruan 20 Desember 2026, 13 Kontainer Penuh):**
* Kernel Linux menggunakan sisa RAM sebagai *page buffer/cache* untuk mempercepat I/O disk (**`1.278 MB`** pada kolom `buff/cache` perintah `free -m`) dan otomatis melepaskannya saat aplikasi butuh memori tambahan.
* Kolom **Available (`1.172 MB` / `59.58%`)** dan **Swap (`23 MB` / `1.12%`)** membuktikan server tetap dingin dan lapang (baseline awal 9 Des: `1.182 MB` available, `246.61 MiB` untuk 11 kontainer).
* Total beban riil seluruh **13 kontainer aktif penuh (6 backend Staging + Caddy + 6 backend Production)** hanya **`257.41 MiB` (~13.09%)** dari RAM kernel `1.967 MB`.
* Dengan demikian, pengoperasian Staging dalam **Mode A (Always-On)** sepenuhnya aman di bawah ambang 75% PRD (`1.536 MB`).
:::

---

## 6. Prosedur Antisipasi Sebelum Demo & Pemeliharaan Berkala

### A. Langkah Antisipasi Wajib Sebelum Demo / Presentasi (H-1 & H-2 Jam)
1. **Cek Status Supabase (Anti Auto-Pause 7 Hari):**
   * Workflow `.github/workflows/health-monitor.yml` otomatis mengirim *DB read probe* setiap **6 jam** (`0 */6 * * *`) untuk menjaga Staging dan Production tetap aktif.
   * Buka dashboard `https://supabase.com/dashboard` untuk proyek **`mojiji-staging`** dan **`mojiji-production`**. Pastikan keduanya berstatus **Healthy / Active** (jika *Paused*, segera klik **Restore Project** maksimal H-1 karena proses *restore* butuh beberapa menit).
   * Buka URL web `https://mojiji.web.id` dan `https://staging.mojiji.web.id`, lakukan login serta muat komentar/tracker untuk memicu *warm query* ke kedua database Supabase.
2. **Cek Endpoint Kesehatan & Data Publik:**
   ```bash
   ./infra/scripts/check-health.sh all
   # Atau pengecekan cepat per endpoint:
   curl -fsS https://mojiji.web.id/api/health
   curl -fsS https://mojiji.web.id/api/interaction/comments?mediaType=anime&malId=20&limit=1
   curl -fsS https://staging.mojiji.web.id/api/health
   ```
3. **Cek Kesehatan Kontainer, RAM & Disk VPS (`ssh mojiji`):**
   ```bash
   docker ps --format "table {{.Names}}\t{{.Status}}"
   free -m && df -h /
   ```
   * Pastikan semua kontainer berstatus `Up (healthy)`, `available` RAM > 500 MB, dan penggunaan disk `/` di bawah 75% (jika disk > 75%, bersihkan image usang dengan `docker image prune -f`).
4. **Cek Kuota Upstash Console (`console.upstash.com`):**
   * Pastikan *Monthly Commands* masih jauh di bawah batas `500.000` (misal masih < 80%) menjelang sesi demo QA/dosen.
5. **Verifikasi Ketersediaan Backup Production:**
   * Pastikan file dump terbaru tersimpan di `/home/aji/mojiji-production/backups/` (atau jalankan workflow backup sebelum rilis).

### B. Jadwal Pemeriksaan Mingguan (Setiap Hari Senin)
- [ ] **Supabase Storage:** Pastikan kedua DB tetap di bawah 250 MB (< 50% dari kuota 500 MB; saat ini baru 11 MB).
- [ ] **Upstash Usage:** Verifikasi pemakaian command bulanan di `console.upstash.com` masih aman di bawah 400.000 commands.
- [ ] **VPS Disk & RAM:** Jalankan `df -h /` dan `free -m` via `ssh mojiji` untuk memastikan disk < 70% (saat ini 40%) dan swap tetap rendah.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
