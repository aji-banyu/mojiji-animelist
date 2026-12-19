<div align="center">
  <h1>Mojiji AnimeList</h1>
  <p><strong>Platform Pencatatan dan Pelacakan Anime & Manga Terpadu Berbasis Microservices</strong></p>
  <p>Aplikasi web modern berkinerja tinggi yang dirancang untuk memantau, mengkurasi, dan mengelola daftar tontonan anime serta bacaan manga secara terpadu, aman, dan efisien.</p>

  <!-- CI/CD & Health Status Badges -->
  <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/ci.yml" target="_blank"><img src="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/ci.yml/badge.svg?branch=develop" alt="CI (Lint, Build & Test)" /></a>
  <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/staging.yml" target="_blank"><img src="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/staging.yml/badge.svg?branch=develop" alt="Staging Pipeline" /></a>
  <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/production.yml" target="_blank"><img src="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/production.yml/badge.svg?branch=main" alt="Production Pipeline" /></a>
  <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/health-monitor.yml" target="_blank"><img src="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/health-monitor.yml/badge.svg?branch=develop" alt="Health Monitor" /></a>

  <br />

  <!-- Frontend Stack -->
  <a href="https://nextjs.org/docs" target="_blank"><img src="https://img.shields.io/badge/Next.js%2015-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" /></a>
  <a href="https://react.dev/" target="_blank"><img src="https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" /></a>
  <a href="https://tailwindcss.com/docs" target="_blank"><img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" /></a>
  <a href="https://ui.shadcn.com/" target="_blank"><img src="https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white" alt="shadcn/ui" /></a>
  <a href="https://zustand.docs.pmnd.rs/" target="_blank"><img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white" alt="Zustand" /></a>

  <br />

  <!-- Backend & Database Stack -->
  <a href="https://expressjs.com/" target="_blank"><img src="https://img.shields.io/badge/Express.js%20v5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" /></a>
  <a href="https://nodejs.org/docs/latest-v20.x/api/" target="_blank"><img src="https://img.shields.io/badge/Node.js%2020-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" /></a>
  <a href="https://www.postgresql.org/docs/15/" target="_blank"><img src="https://img.shields.io/badge/PostgreSQL%2015-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" /></a>
  <a href="https://supabase.com/docs" target="_blank"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" /></a>
  <a href="https://upstash.com/docs" target="_blank"><img src="https://img.shields.io/badge/Upstash%20Redis-00E9A3?style=for-the-badge&logo=redis&logoColor=000000" alt="Upstash Redis" /></a>

  <br />

  <!-- DevOps & Infrastructure Stack -->
  <a href="https://caddyserver.com/docs/" target="_blank"><img src="https://img.shields.io/badge/Caddy%20v2-1F88C0?style=for-the-badge&logo=caddy&logoColor=white" alt="Caddy" /></a>
  <a href="https://docs.docker.com/" target="_blank"><img src="https://img.shields.io/badge/Docker%20Engine-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" /></a>
  <a href="https://docs.github.com/en/actions" target="_blank"><img src="https://img.shields.io/badge/GitHub%20Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" /></a>
  <a href="https://github.com/amacneil/dbmate" target="_blank"><img src="https://img.shields.io/badge/Dbmate-111111?style=for-the-badge&logo=databricks&logoColor=white" alt="Dbmate" /></a>
  <a href="https://ubuntu.com/server/docs" target="_blank"><img src="https://img.shields.io/badge/Ubuntu%2024.04%20LTS-E95420?style=for-the-badge&logo=ubuntu&logoColor=white" alt="Ubuntu" /></a>
</div>

---

## Tentang Proyek

Mojiji AnimeList adalah aplikasi web full-stack modern yang dibangun untuk memenuhi standar rekayasa perangkat lunak pada mata kuliah Pemrograman Web Framework. Proyek ini mengimplementasikan pola arsitektur **microservices terdistribusi** yang berjalan di atas infrastruktur awan berbasis biaya nol (*zero-cost cloud infrastructure*).

Sistem ini memisahkan secara tegas tanggung jawab antarmuka pengguna, gerbang routing (*API gateway*), dan 6 layanan mikro domain bisnis. Dengan menerapkan optimasi runtime Node.js (`mem_limit: 96m`, heap limit `64 MB`) dan kompilasi statis Next.js, seluruh ekosistem aplikasi dapat beroperasi secara simultan di atas server VPS Xeon Shared berkapasitas 2 GB RAM dan 20 GB NVMe dengan stabilitas tinggi (total konsumsi aktual **13 kontainer** 6 Staging + 6 Production + Caddy bersamaan sekitar **257.4 MiB**, dengan RAM terpakai host **40.42%**).

*Pernyataan Kepatuhan Konten:* Mojiji berfokus sepenuhnya pada fungsi manajemen katalog, pencatatan progres daftar pantau (*watchlist tracker*), dan interaksi personal penggemar. Platform ini **tidak menyediakan fasilitas penayangan video streaming maupun pembacaan manga secara ilegal**, melainkan memanfaatkan metadata legal dari Tenrai API v1.

---

## Status Rilis & Akses Lingkungan

| Lingkungan | Status Operasional | Tautan URL Publik | Tahap Milestone |
| :--- | :--- | :--- | :--- |
| **Staging** | **Online (Always-On)** | [staging.mojiji.web.id](https://staging.mojiji.web.id) | Sprint 2 Release Candidate (`v1.1.0-rc1` — MJ-163) & Stabilisasi |
| **Production** | **Live (`v1.1.0` — Sprint 2)** | [mojiji.web.id](https://mojiji.web.id) | Rilis Lengkap Sprint 2 (`v1.1.0` — MJ-180) |
| **Dokumentasi** | **Docusaurus-Ready** | Direktori `docs/` | Navigasi Terstruktur (Posisi 1 s.d. 14) & Diagram Mermaid |

---

## Pipeline CI/CD & Otomasi GitHub Actions

| Workflow | Pemicu | Cakupan Utama |
| :--- | :--- | :--- |
| **`CI (Lint, Build & Test)`** (`.github/workflows/ci.yml`) | PR & push ke `develop`, manual | Lint, unit test, build 6 service & Next.js web, plus 23 skenario regression Postman/Newman (`postman-regression-report`). |
| **`Staging Pipeline`** (`.github/workflows/staging.yml`) | Push ke `develop`, manual | Build static export & 6 image GHCR (`staging-<sha>`), migrasi `dbmate up`, deploy VPS, reload Caddy, healthcheck & auto-rollback. |
| **`Production Pipeline`** (`.github/workflows/production.yml`) | Push ke `main`, manual | Build prod, push GHCR (`prod-<sha>`), backup `pg_dump` wajib, migrasi `dbmate up`, deploy terisolasi (`mojiji_prod_internal`), healthcheck & auto-rollback. |
| **`Health Monitor`** (`.github/workflows/health-monitor.yml`) | Cron tiap 6 jam & manual | Probe `/health` & DB read pada Production/Staging + inspeksi RAM/Disk/Docker VPS via SSH. |
| **`Staging Environment Toggle`** (`.github/workflows/staging-toggle.yml`) | Manual (`UP` / `DOWN`) | Menyalakan atau mematikan 6 kontainer backend Staging tanpa akses SSH. |
| **`Ops - Caddy Server Control`** (`.github/workflows/ops-restart-caddy.yml`) | Manual (`reload` / `restart`) | Menyegarkan Caddy Reverse Proxy tanpa downtime. |

---

## Arsitektur Sistem

Aplikasi mengadopsi pola arsitektur **API Gateway Microservices** dengan pemisahan jaringan kontainer internal dan edge reverse proxy:

```mermaid
flowchart TD
    Client[Browser Klien / Web Client] -->|HTTPS Port 443| Caddy[Caddy Reverse Proxy & Edge Server]
    
    subgraph HostVPS["Peladen Ubuntu 24.04 LTS (Xeon Shared - 2 vCPU, 2 GB RAM, 20 GB NVMe)"]
        direction TB
        Caddy -->|Path /| StaticWeb["Frontend Next.js (Static Export di /srv)"]
        Caddy -->|Path /api/*| APIGateway["API Gateway (Express - Port 4000)"]
        
        subgraph InternalNetwork["Jaringan Docker Internal (mojiji_internal)"]
            APIGateway -->|Routing Auth & Profil| UserService["User Service (Port 4001)"]
            APIGateway -->|Routing Katalog & Detail| CatalogService["Catalog Service (Port 4002)"]
            APIGateway -->|Routing Watchlist| TrackerService["Tracker Service (Port 4003)"]
            APIGateway -->|Routing Interaksi & Komentar| InteractionService["Interaction Service (Port 4004)"]
            APIGateway -->|Routing Notifikasi & Pengingat| NotificationService["Notification Service (Port 4005)"]
        end
    end

    subgraph CloudFreeTier["Layanan Cloud Eksternal (Zero-Cost Infrastructure)"]
        UserService -->|PostgreSQL Schema: user_service| Supabase[(Supabase DB)]
        TrackerService -->|PostgreSQL Schema: tracker_service| Supabase
        InteractionService -->|PostgreSQL Schema: interaction_service| Supabase
        NotificationService -->|PostgreSQL Schema: notification_service| Supabase
        CatalogService -->|Cache Pencarian & Detail| Upstash[(Upstash Redis)]
        CatalogService -->|Fetch Data Anime/Manga| TenraiAPI[Tenrai API v1]
    end

    style HostVPS fill:#f8f9fa,stroke:#6c757d,color:#212529
    style InternalNetwork fill:#e9ecef,stroke:#495057,color:#212529
    style CloudFreeTier fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
```

---

## Fitur Utama (Increment 1 MVP & Increment 2 Sprint 2 RC)

1. **Autentikasi & Manajemen Sesi Pengguna (`US-007`, `US-002`):**
   * Registrasi akun pengguna dengan enkripsi sandi hash bcrypt.
   * Login aman dengan sesi berbasis cookie `HttpOnly`, `SameSite=Lax`, dan `Secure`.
   * Pengecekan sesi terpusat di API Gateway dan penerusan identitas via header internal `x-user-id`, `x-user-name`, dan `x-internal-key`.
2. **Katalog Anime & Manga Terpadu (`US-001`, `US-008`):**
   * Pencarian judul anime dan manga secara instan dengan debounce jeda ketik (*typing debounce*).
   * Halaman detail lengkap memuat sinopsis, genre, episode/bab, studio, dan rating skor.
   * Lapisan caching cepat menggunakan Upstash Redis untuk mereduksi latensi dan melindungi kuota API pihak ketiga.
3. **Pelacak Daftar Pantau / Tracker Watchlist (`US-003`, `US-004`, `US-009`):**
   * Penambahan judul ke daftar pantau pengguna dengan status kanonik: `plan`, `watching`, `reading`, `completed`, `on_hold`, dan `dropped`.
   * Pembaruan progres episode/bab secara bertahap (*incremental counter*).
   * Pengelolaan dan penghapusan item daftar pantau dengan verifikasi hak kepemilikan data.
4. **Fitur Lanjutan Sprint 2 (`v1.1.0-rc1` — `US-005`, `US-010`, `US-011`, `US-006`):**
   * **Komentar Judul:** Membaca komentar publik berpaginasi, menulis komentar dengan pembatasan anti-spam, serta menghapus komentar milik sendiri melalui `interaction-service`.
   * **Halaman Profil & Mode Tema:** Profil akun pengguna (`GET /api/users/me`) beserta ringkasan koleksi dan toggle tema terang/gelap persisten.
   * **Pengingat Manual & Web Push:** Penjadwalan pengingat judul, langganan Service Worker (`/sw.js`), pasangan kunci VAPID terisolasi, dan pengiriman notifikasi terjadwal melalui `notification-service`.

---

## Rincian Tumpukan Teknologi & Dokumentasi Resmi

| Komponen | Teknologi | Versi | Peran & Dokumentasi Resmi |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | [Next.js](https://nextjs.org/docs) | 15.x | Antarmuka web responsif dengan ekspor statis (`output: "export"`). |
| **UI Library** | [React](https://react.dev/) | 19.x | Library dasar komponen antarmuka pengguna. |
| **Styling Engine** | [Tailwind CSS](https://tailwindcss.com/docs) | 3.4.x | Utilitas CSS modern untuk desain antarmuka dark glow. |
| **UI Components** | [shadcn/ui](https://ui.shadcn.com/) | Radix UI | Komponen antarmuka modular, aksesibel, dan konsisten. |
| **Client State** | [Zustand](https://zustand.docs.pmnd.rs/) | 5.x | State management client-side ringan tanpa overhead render ulang. |
| **Backend Microservices** | [Express.js](https://expressjs.com/) | 5.x | Framework backend minimalis dan andal dengan alokasi memori sangat rendah (~15-20 MB/service). |
| **Runtime Engine** | [Node.js](https://nodejs.org/) | 20 LTS | Lingkungan eksekusi backend berbasis image ringan `node:20-alpine`. |
| **Relational Database** | [PostgreSQL](https://www.postgresql.org/docs/15/) | 15.x | Basis data relasional dengan isolasi skema per service (*Multi-Schema*). |
| **Database Cloud Provider** | [Supabase](https://supabase.com/docs) | Hosted | Penyedia PostgreSQL cloud terkelola dengan session pooler IPv4. |
| **In-Memory Cache** | [Upstash Redis](https://upstash.com/docs) | Serverless | Penyimpanan cache cepat dengan prefix `stg:` dan `prod:` untuk mencegah bentrokan data. |
| **Reverse Proxy & TLS** | [Caddy](https://caddyserver.com/docs/) | 2.x | Manajemen sertifikat SSL otomatis Let's Encrypt dan reverse proxy internal. |
| **Database Migrations** | [Dbmate](https://github.com/amacneil/dbmate) | 2.x | Manajemen migrasi DDL skema database yang independen dari ORM. |
| **Kontainerisasi** | [Docker](https://docs.docker.com/) | 27.x | Isolasi lingkungan pengembangan lokal dan server produksi. |
| **Otomatisasi CI/CD** | [GitHub Actions](https://docs.github.com/en/actions) | Cloud | Pipeline pengujian unit, linter, Newman API test, dan deploy otomatis. |
| **Sistem Operasi Server** | [Ubuntu Server](https://ubuntu.com/server/docs) | 24.04 LTS | Host VPS Xeon Shared (2 vCPU, 2 GB RAM, 2 GB Swap, 20 GB NVMe, SSH NAT Port 21185). |

---

## Struktur Repositori Monorepo

```text
mojiji-animelist/
├── apps/
│   └── web/                     # Aplikasi Frontend Next.js 15
├── services/                    # Kumpulan Microservices Backend (Express.js v5)
│   ├── api-gateway/             # Resepsionis, verifikasi cookie, & routing
│   ├── user-service/            # Registrasi, autentikasi, & profil user
│   ├── catalog-service/         # Integrasi Tenrai API & Upstash cache
│   ├── tracker-service/         # Logika bisnis pelacakan watchlist
│   ├── interaction-service/     # Fitur komentar & interaksi pengguna
│   └── notification-service/    # Notifikasi & pengingat jadwal rilis
├── database/                    # Berkas DDL Dbmate & migrasi skema
│   └── migrations/
├── infra/                       # Konfigurasi infrastruktur peladen
│   ├── caddy/                   # Konfigurasi Caddyfile & reverse proxy
│   ├── compose/                 # docker-compose.dev.yml & docker-compose.server.yml
│   └── scripts/                 # Skrip otomasi deploy.sh, rollback.sh, staging-up/down
├── tests/                       # Koleksi Postman & pengujian otomatis Newman
├── docs/                        # Dokumentasi teknis terstruktur (Docusaurus-Ready)
│   ├── api/                     # Kontrak API, payload, & endpoints
│   ├── architecture/            # Catatan teknis & arsitektur monorepo
│   ├── deployment/              # Panduan VPS, RAM, CI/CD, & SOP Operasional
│   ├── prd/                     # Product Requirement Document (PRD)
│   └── qa/                      # Skenario tes, DoD, & log regresi
└── .github/
    └── workflows/               # Pipeline GitHub Actions (CI & Deploy)
```

---

## Panduan Pengembangan Lokal (Quickstart)

### Prasyarat Perangkat Lunak
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (versi 24.0+)
* [Node.js](https://nodejs.org/) (versi 20 LTS) & npm (opsional jika menjalankan langsung via Docker)

### Langkah Pemasangan & Menjalankan Sistem

1. **Kloning Repositori:**
   ```bash
   git clone https://github.com/aji-banyu/mojiji-animelist.git
   cd mojiji-animelist
   ```

2. **Penyetelan Variabel Lingkungan:**
   Salin berkas template environment ke root proyek:
   ```bash
   cp .env.example .env
   ```
   *Catatan:* Konfigurasi bawaan `.env.example` telah disesuaikan untuk pengembangan lokal via Docker Compose tanpa perlu mengubah kredensial database.

3. **Menjalankan Seluruh Layanan Lokal:**
   Eksekusi perintah Docker Compose:
   ```bash
   docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up --build -d
   ```

4. **Verifikasi Titik Akhir Layanan (Healthcheck):**
   Pastikan seluruh service menjawab status sehat:
   * **Frontend Web:** `http://localhost:3000`
   * **API Gateway:** `http://localhost:4000/health`
   * **User Service:** `http://localhost:4001/health`
   * **Catalog Service:** `http://localhost:4002/health`
   * **Tracker Service:** `http://localhost:4003/health`
   * **Interaction Service:** `http://localhost:4004/health`
   * **Notification Service:** `http://localhost:4005/health`

5. **Menghentikan Layanan:**
   Untuk menghentikan kontainer tanpa menghapus data database lokal:
   ```bash
   docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down
   ```

---

## Kebijakan Operasional Server & Deployment

Infrastruktur Mojiji dirancang dengan kepatuhan terhadap prinsip rekayasa sistem yang andal:
* **Zero-Build on VPS:** Peladen VPS dilarang keras menjalankan kompilasi berat seperti `docker build` atau `npm run build`. Seluruh proses build diselesaikan oleh runner GitHub Actions di cloud, dan VPS hanya bertindak sebagai runtime penarik image matang dari GitHub Container Registry (GHCR).
* **Alokasi Memori Efisien:** Setiap kontainer backend dibatasi `mem_limit: 96m` pada level cgroup Docker dan batas heap V8 `NODE_OPTIONS="--max-old-space-size=64"`. Berdasarkan pengukuran empiris live di VPS pasca-rilis `v1.1.0`, total konsumsi **13 kontainer** (6 Staging + 6 Production + Caddy) hanya **257.41 MiB** (**40.42%** RAM host terpakai dari 2 GB RAM fisik).
* **Zero Data Loss Rollback:** Skrip rollback (`deploy.sh` dan `rollback.sh`) dirancang untuk tidak pernah menjalankan pembatalan migrasi `dbmate down` secara otomatis guna mencegah hilangnya data pengguna. Seluruh perubahan skema DDL wajib bersifat kompatibel maju (*backward-compatible*).

---

## Indeks Dokumentasi Terstandarisasi

Seluruh berkas dokumentasi di folder `docs/` telah dipasangi metadata frontmatter seragam dan siap dirender oleh framework Docusaurus:

* **Infrastruktur & Deployment:**
  * [Peta Environment & Manajemen Rahasia](docs/deployment/environment.md) (Posisi 1 - MJ-035)
  * [Panduan Docker Dev Lokal & Konvensi Peran Tim](docs/deployment/panduan-docker-tim.md) (Posisi 2 - MJ-051)
  * [Setup, Hardening & Keamanan Peladen VPS](docs/deployment/setup-vps.md) (Posisi 3 - MJ-053)
  * [Konfigurasi Domain, Caddy & HTTPS Otomatis](docs/deployment/domain-https.md) (Posisi 4 - MJ-054 & MJ-182)
  * [Laporan Pengukuran RAM Empiris & Mode Always-On](docs/deployment/ram.md) (Posisi 5 - MJ-089, MJ-127, MJ-144)
  * [Panduan Deployment CI/CD Zero-Build & SOP Server](docs/deployment/deployment.md) (Posisi 6 - MJ-090)
  * [Inventaris Batasan Free Hosting & Mitigasi Risiko](docs/deployment/batas-hosting.md) (Posisi 7 - MJ-090 & MJ-164)
  * [Panduan Skrip Operasional & Auto-Rollback](docs/deployment/operasional-skrip-rollback.md) (Posisi 8 - MJ-091)
  * [Handoff Konfigurasi Produksi Backend](docs/deployment/konfigurasi-produksi.md) (Posisi 9 - MJ-099)
  * [Manajemen Secret & Kunci VAPID Web Push](docs/deployment/secrets.md) (Posisi 10 - MJ-071 & MJ-145)
  * [Laporan Audit Keamanan Konfigurasi & Dependensi](docs/deployment/audit-keamanan.md) (Posisi 11 - MJ-162)
  * [Catatan Rilis & Release Candidate](docs/deployment/release-notes.md) (Posisi 12 - MJ-107, MJ-163 & MJ-180)
  * [Pemantauan Berkala & Penanganan Kegagalan Layanan](docs/deployment/monitoring.md) (Posisi 13 - MJ-181)
  * [Runbook Operasional Peladen](docs/deployment/runbook.md) (Posisi 14 - MJ-183)
* **API & Arsitektur:**
  * [Kontrak API Final MVP](docs/api/api-contract-mvp.md)
  * [Ringkasan Arsitektur Sistem](docs/architecture/ringkasan-arsitektur.md)
* **Kualitas & Pengujian (QA):**
  * [Skenario Pengujian MVP & Definition of Done](docs/qa/skenario-mvp.md)
  * [Laporan Regresi Otomatis MVP](docs/qa/hasil-regression.md)

---

## Tim Pengembang & Struktur Peran

Proyek Mojiji AnimeList dikembangkan secara kolaboratif oleh tim mahasiswa mata kuliah Pemrograman Web Framework:

| Anggota Tim | Peran Utama | Lingkup Tanggung Jawab |
| :--- | :--- | :--- |
| **Aji** | DevOps Engineer & Admin | Mengelola server VPS, otomatisasi alur deploy (CI/CD), web server Caddy (HTTPS), dan kontainer Docker. |
| **Syafii** | Backend Developer | Mengembangkan layanan backend (microservices), API Gateway, sistem login, dan keamanan sesi pengguna. |
| **Andika** | Frontend Developer | Mengembangkan tampilan web Next.js, komponen antarmuka, dan menghubungkan web dengan backend. |
| **Ryan** | Database Administrator (DBA) | Merancang struktur database PostgreSQL, migrasi tabel data, dan koneksi database Supabase. |
| **Ichsan** | UI/UX Designer | Merancang desain tampilan, alur pengguna (*user flow*), dan prototipe aplikasi di Figma. |
| **Nadia** | Quality Assurance (QA) | Menguji fitur aplikasi, memastikan sistem bebas error, dan menguji API menggunakan Postman. |

---

## Lisensi & Kontribusi

Seluruh kontribusi kode internal wajib mengikuti protokol yang tercantum dalam panduan [CONTRIBUTING.md](CONTRIBUTING.md). Proyek ini dilindungi di bawah lisensi institusional untuk keperluan akademik mata kuliah Pemrograman Web Framework.
