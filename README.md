<div align="center">
  <a href="https://mojiji.web.id" target="_blank">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg" />
      <img src="docs/assets/banner-dark.svg" alt="Mojiji AnimeList: Jurnal Pelacak Progres Anime dan Manga" width="100%" />
    </picture>
  </a>

  <br />

  <p>
    Jurnal pelacak progres <strong>Anime &amp; Manga</strong> 1-2 klik berbasis <strong>6 microservices Express</strong> dan <strong>Next.js static export</strong>, dirancang ringan untuk berjalan stabil di satu VPS 2 GB RAM.
  </p>

  <p>
    <strong>
      <a href="https://mojiji.web.id" target="_blank">Live App</a>
      &nbsp;&middot;&nbsp;
      <a href="https://staging.mojiji.web.id" target="_blank">Staging</a>
      &nbsp;&middot;&nbsp;
      <a href="https://docs.mojiji.web.id" target="_blank">Docs Portal</a>
      &nbsp;&middot;&nbsp;
      <a href="#arsitektur-sistem">Arsitektur</a>
      &nbsp;&middot;&nbsp;
      <a href="#panduan-pengembangan-lokal-quickstart">Quickstart</a>
      &nbsp;&middot;&nbsp;
      <a href="CONTRIBUTING.md">Kontribusi</a>
    </strong>
  </p>

  <p>
    <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/ci.yml" target="_blank"><img src="https://img.shields.io/github/actions/workflow/status/aji-banyu/mojiji-animelist/ci.yml?branch=develop&style=flat-square&label=CI&logo=githubactions&logoColor=white&labelColor=18181B" alt="CI Status" /></a>
    <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/staging.yml" target="_blank"><img src="https://img.shields.io/github/actions/workflow/status/aji-banyu/mojiji-animelist/staging.yml?branch=develop&style=flat-square&label=Staging&logo=githubactions&logoColor=white&labelColor=18181B" alt="Staging Pipeline Status" /></a>
    <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/production.yml" target="_blank"><img src="https://img.shields.io/github/actions/workflow/status/aji-banyu/mojiji-animelist/production.yml?branch=main&style=flat-square&label=Production&logo=githubactions&logoColor=white&labelColor=18181B" alt="Production Pipeline Status" /></a>
    <a href="https://github.com/aji-banyu/mojiji-animelist/actions/workflows/health-monitor.yml" target="_blank"><img src="https://img.shields.io/github/actions/workflow/status/aji-banyu/mojiji-animelist/health-monitor.yml?branch=develop&style=flat-square&label=Health%20Monitor&logo=githubactions&logoColor=white&labelColor=18181B" alt="Health Monitor Status" /></a>
  </p>

  <a href="https://mojiji.web.id" target="_blank">
    <img src="docs/assets/preview-production.png" alt="Pratinjau Live Aplikasi Mojiji AnimeList di mojiji.web.id" width="100%" />
  </a>
  <p><sub>Tampilan live Production di <a href="https://mojiji.web.id" target="_blank">mojiji.web.id</a> (Mode Gelap, katalog metadata dari Tenrai API v1).</sub></p>
</div>

---

## Tentang Proyek

**Mojiji AnimeList** adalah aplikasi web pelacak progres anime dan manga berbasis **6 microservices Express** dan **Next.js static export**, dirancang untuk berjalan ringan di satu VPS 2 GB RAM (konsumsi aktual **~257 MiB** untuk 13 kontainer Staging, Production, dan Caddy secara bersamaan) dengan database PostgreSQL (Supabase) dan cache Redis (Upstash).

> **Catatan Konten:** Mojiji hanya menyediakan katalog metadata legal dari Tenrai API v1, pelacak progres (*watchlist*), dan diskusi pengguna. Platform ini tidak menyediakan layanan streaming video maupun pembacaan manga.

---

## Status Rilis & Akses Lingkungan

| Lingkungan | Status Operasional | Tautan URL Publik | Tahap Milestone |
| :--- | :--- | :--- | :--- |
| **Staging** | **Online (Always-On)** | [staging.mojiji.web.id](https://staging.mojiji.web.id) | Final Release Candidate (`v1.2.0-rc`) |
| **Production** | **Live (`v1.2.0`, Final Product)** | [mojiji.web.id](https://mojiji.web.id) | Rilis Final Product (`v1.2.0`) |
| **Dokumentasi** | **Live (GitHub Pages)** | [docs.mojiji.web.id](https://docs.mojiji.web.id) | Portal Docusaurus v3 (`apps/docs/` membaca `docs/`) |

---

## Pipeline CI/CD & Otomasi GitHub Actions

| Workflow | Pemicu | Cakupan Utama |
| :--- | :--- | :--- |
| **`CI (Lint, Build & Test)`** (`.github/workflows/ci.yml`) | PR & push ke `develop`, manual | Lint, unit test, build 6 service & Next.js web, plus 23 skenario regression Postman/Newman (`postman-regression-report`). |
| **`Staging Pipeline`** (`.github/workflows/staging.yml`) | Push ke `develop`, manual | Build static export & 6 image GHCR (`staging-<sha>`), migrasi `dbmate up`, deploy VPS, reload Caddy, healthcheck & auto-rollback. |
| **`Production Pipeline`** (`.github/workflows/production.yml`) | Push ke `main`, manual | Build prod, push GHCR (`prod-<sha>`), backup `pg_dump` wajib, migrasi `dbmate up`, deploy terisolasi (`mojiji_prod_internal`), healthcheck & auto-rollback. |
| **`Health Monitor`** (`.github/workflows/health-monitor.yml`) | Cron tiap 6 jam & manual | Probe `/health` & DB read pada Production/Staging + inspeksi RAM/Disk/Docker VPS via SSH. |
| **`Staging Environment Toggle`** (`.github/workflows/staging-toggle.yml`) | Manual (`UP` / `DOWN`) | Menyalakan atau mematikan 6 kontainer backend Staging tanpa akses SSH. |
| **`Docs Portal`** (`.github/workflows/docs.yml`) | PR ke `develop`/`main` (build check), push ke `main` (`docs/**`, `apps/docs/**`), manual | Validasi build Docusaurus v3 pada PR + deploy statis otomatis ke GitHub Pages (`docs.mojiji.web.id`) dari `main`. |
| **`Ops - Caddy Server Control`** (`.github/workflows/ops-restart-caddy.yml`) | Manual (`reload` / `restart`) | Menyegarkan Caddy Reverse Proxy tanpa downtime. |

---

## Arsitektur Sistem

Aplikasi mengadopsi pola arsitektur **API Gateway Microservices** dengan pemisahan jaringan kontainer internal dan edge reverse proxy:

```mermaid
flowchart TD
    Client[Browser Klien / Web Client] -->|HTTPS Port 443| Caddy[Caddy Reverse Proxy & Edge Server]
    
    subgraph HostVPS["Peladen Ubuntu 24.04 LTS (Xeon Shared - 2 vCPU, 2 GB RAM, 20 GB NVMe)"]
        direction TB
        Caddy -->|Path /| StaticWeb["Frontend Next.js (Static Export di /srv & /srv/production)"]
        Caddy -->|Path /api/*| APIGateway["API Gateway (Express - Staging :4000 / Prod :5000)"]
        
        subgraph InternalNetwork["Jaringan Docker Internal (compose_default & mojiji_prod_internal)"]
            APIGateway -->|Routing Auth & Profil| UserService["User Service (:4001 / :5001)"]
            APIGateway -->|Routing Katalog & Detail| CatalogService["Catalog Service (:4002 / :5002)"]
            APIGateway -->|Routing Watchlist| TrackerService["Tracker Service (:4003 / :5003)"]
            APIGateway -->|Routing Interaksi & Komentar| InteractionService["Interaction Service (:4004 / :5004)"]
            APIGateway -->|Routing Notifikasi & Pengingat| NotificationService["Notification Service (:4005 / :5005)"]
        end
    end

    subgraph CloudFreeTier["Layanan Cloud Eksternal (Zero-Cost Infrastructure)"]
        UserService -->|PostgreSQL Schema: user_service| Supabase[(Supabase DB)]
        TrackerService -->|PostgreSQL Schema: tracker_service| Supabase
        InteractionService -->|PostgreSQL Schema: interaction_service| Supabase
        NotificationService -->|PostgreSQL Schema: notification_service| Supabase
        APIGateway -->|Cek Pencabutan JWT| Upstash[(Upstash Redis)]
        UserService -->|Blacklist JWT Logout| Upstash
        CatalogService -->|Cache Pencarian & Detail| Upstash
        CatalogService -->|Fetch Data Anime/Manga| TenraiAPI[Tenrai API v1]
    end

    style HostVPS fill:#f8f9fa,stroke:#6c757d,color:#212529
    style InternalNetwork fill:#e9ecef,stroke:#495057,color:#212529
    style CloudFreeTier fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
```

---

## Fitur Utama

1. **Autentikasi & Manajemen Sesi Pengguna (`US-007`, `US-002`):**
   * Registrasi akun pengguna dengan enkripsi sandi hash bcrypt.
   * Login aman dengan sesi berbasis cookie `HttpOnly`, `SameSite=Lax`, dan `Secure`, disertai pencabutan token JWT di Redis saat logout.
   * Pengecekan sesi terpusat di API Gateway dan penerusan identitas via header internal `x-user-id`, `x-user-name`, dan `x-internal-key`.
2. **Katalog Anime & Manga Terpadu (`US-001`, `US-008`):**
   * Pencarian judul anime dan manga secara instan dengan debounce jeda ketik (*typing debounce*).
   * Halaman detail lengkap memuat sinopsis, genre, episode/bab, studio, dan rating skor.
   * Lapisan caching cepat menggunakan Upstash Redis untuk mereduksi latensi dan melindungi kuota API pihak ketiga.
3. **Pelacak Daftar Pantau / Tracker Watchlist (`US-003`, `US-004`, `US-009`):**
   * Penambahan judul ke daftar pantau pengguna dengan status kanonik: `plan`, `watching`, `reading`, `completed`, `on_hold`, dan `dropped`.
   * Pembaruan progres episode/bab secara bertahap (*incremental counter*).
   * Pengelolaan dan penghapusan item daftar pantau dengan verifikasi hak kepemilikan data.
4. **Fitur Lanjutan (`US-005`, `US-010`, `US-011`, `US-006`):**
   * **Komentar Judul:** Membaca komentar publik berpaginasi, menulis komentar & balasan dengan pembatasan anti-spam, serta menghapus komentar milik sendiri melalui `interaction-service`.
   * **Halaman Profil & Mode Tema:** Profil akun pengguna (`GET /api/users/me`), foto profil & banner, statistik koleksi, aktivitas tracker, serta toggle tema terang/gelap persisten.
   * **Pengingat Manual & Web Push:** Penjadwalan pengingat judul, langganan Service Worker (`/sw.js`), pasangan kunci VAPID terisolasi, dan pengiriman notifikasi terjadwal melalui `notification-service`.

---

## Rincian Tumpukan Teknologi & Dokumentasi Resmi

<p>
  <a href="https://nextjs.org/docs" target="_blank"><img src="https://img.shields.io/badge/Next.js%2015-1F2937?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" /></a>
  <a href="https://react.dev/" target="_blank"><img src="https://img.shields.io/badge/React%2019-1F2937?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" /></a>
  <a href="https://tailwindcss.com/docs" target="_blank"><img src="https://img.shields.io/badge/Tailwind%20CSS%204-1F2937?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS" /></a>
  <a href="https://ui.shadcn.com/" target="_blank"><img src="https://img.shields.io/badge/shadcn%2Fui-1F2937?style=for-the-badge&logo=shadcnui&logoColor=white" alt="shadcn/ui" /></a>
  <a href="https://zustand.docs.pmnd.rs/" target="_blank"><img src="https://img.shields.io/badge/Zustand%205-1F2937?style=for-the-badge&logo=data:image/svg%2Bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRjU5RTBCIiBzdHJva2Utd2lkdGg9IjIuMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTIgM0wzIDcuNWw5IDQuNSA5LTQuNUwxMiAzWiIvPjxwYXRoIGQ9Ik0zIDEybDkgNC41IDktNC41Ii8+PHBhdGggZD0iTTMgMTYuNWw5IDQuNSA5LTQuNSIvPjwvc3ZnPg==" alt="Zustand" /></a>
  <br />
  <a href="https://expressjs.com/" target="_blank"><img src="https://img.shields.io/badge/Express%20v5-1F2937?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" /></a>
  <a href="https://nodejs.org/docs/latest-v20.x/api/" target="_blank"><img src="https://img.shields.io/badge/Node.js%2020-1F2937?style=for-the-badge&logo=nodedotjs&logoColor=68D391" alt="Node.js" /></a>
  <a href="https://www.postgresql.org/docs/15/" target="_blank"><img src="https://img.shields.io/badge/PostgreSQL%2015-1F2937?style=for-the-badge&logo=postgresql&logoColor=93C5FD" alt="PostgreSQL" /></a>
  <a href="https://supabase.com/docs" target="_blank"><img src="https://img.shields.io/badge/Supabase-1F2937?style=for-the-badge&logo=supabase&logoColor=3ECF8E" alt="Supabase" /></a>
  <a href="https://upstash.com/docs" target="_blank"><img src="https://img.shields.io/badge/Upstash%20Redis-1F2937?style=for-the-badge&logo=redis&logoColor=FF4438" alt="Upstash Redis" /></a>
  <br />
  <a href="https://caddyserver.com/docs/" target="_blank"><img src="https://img.shields.io/badge/Caddy%20v2-1F2937?style=for-the-badge&logo=caddy&logoColor=4ADE80" alt="Caddy" /></a>
  <a href="https://docs.docker.com/" target="_blank"><img src="https://img.shields.io/badge/Docker-1F2937?style=for-the-badge&logo=docker&logoColor=2496ED" alt="Docker" /></a>
  <a href="https://docs.github.com/en/actions" target="_blank"><img src="https://img.shields.io/badge/GitHub%20Actions-1F2937?style=for-the-badge&logo=githubactions&logoColor=38BDF8" alt="GitHub Actions" /></a>
  <a href="https://github.com/amacneil/dbmate" target="_blank"><img src="https://img.shields.io/badge/Dbmate-1F2937?style=for-the-badge&logo=databricks&logoColor=38BDF8" alt="Dbmate" /></a>
  <a href="https://ubuntu.com/server/docs" target="_blank"><img src="https://img.shields.io/badge/Ubuntu%2024.04-1F2937?style=for-the-badge&logo=ubuntu&logoColor=E95420" alt="Ubuntu" /></a>
</p>

| Komponen | Teknologi | Versi | Peran & Dokumentasi Resmi |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | [Next.js](https://nextjs.org/docs) | 15.5.x | Antarmuka web responsif dengan ekspor statis (`output: "export"`). |
| **UI Library** | [React](https://react.dev/) | 19.1.x | Library dasar komponen antarmuka pengguna. |
| **Styling Engine** | [Tailwind CSS](https://tailwindcss.com/docs) | 4.x | Utilitas CSS untuk tema gelap dan terang yang konsisten dan responsif. |
| **UI Components** | [shadcn/ui](https://ui.shadcn.com/) | 4.x (Base UI) | Komponen antarmuka modular, aksesibel, dan konsisten. |
| **Client State** | [Zustand](https://zustand.docs.pmnd.rs/) | 5.x | State management client-side ringan tanpa overhead render ulang. |
| **Backend Microservices** | [Express.js](https://expressjs.com/) | 5.x | Framework backend minimalis dan andal dengan alokasi memori rendah (~14-24 MiB/service). |
| **Runtime Engine** | [Node.js](https://nodejs.org/) | 20 LTS | Lingkungan eksekusi backend berbasis image ringan `node:20-alpine`. |
| **Relational Database** | [PostgreSQL](https://www.postgresql.org/docs/15/) | 15.x | Basis data relasional dengan isolasi skema per service (*Multi-Schema*). |
| **Database Cloud Provider** | [Supabase](https://supabase.com/docs) | Hosted | Penyedia PostgreSQL cloud terkelola dengan session pooler IPv4. |
| **In-Memory Cache** | [Upstash Redis](https://upstash.com/docs) | Serverless | Cache katalog & blacklist JWT dengan isolasi prefix `mojiji_staging:` dan `mojiji_prod:`. |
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
│   ├── web/                     # Aplikasi Frontend Next.js 15
│   └── docs/                    # Portal Dokumentasi Docusaurus v3 (GitHub Pages)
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
│   ├── compose/                 # docker-compose.dev.yml, server.yml, & prod.yml
│   └── scripts/                 # check-health.sh, deploy.sh, rollback.sh, staging-up/down.sh
├── tests/                       # Koleksi Postman & pengujian otomatis Newman
├── docs/                        # Dokumentasi teknis terstruktur (Docusaurus-Ready)
│   ├── api/                     # Kontrak API, payload, & endpoints
│   ├── architecture/            # Keputusan arsitektur & catatan teknis
│   ├── assets/                  # Banner SVG adaptif & pratinjau aplikasi README
│   ├── database/                # Kamus data, aturan migrasi, ekspor, & verifikasi
│   ├── deployment/              # Panduan VPS, RAM, CI/CD, runbook, & SOP operasional
│   ├── prd/                     # Product Requirement Document (PRD) & Plan vs Actual
│   ├── qa/                      # Skenario tes, DoD, Test Evidence, & laporan QA final
│   └── ui-ux/                   # Style guide, design tokens, & user flow
└── .github/
    └── workflows/               # Pipeline GitHub Actions (CI, Deploy, Health Monitor)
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
  * [Panduan Infrastruktur & DevOps (Pengantar & Peta Panduan)](docs/deployment/README.md)
  * [Arsitektur Topologi Server VPS, Docker Compose & Caddy](docs/deployment/architecture.md)
  * [Panduan Docker Dev Lokal & Konvensi Peran Tim](docs/deployment/panduan-docker-tim.md)
  * [Peta Environment, URL & Variabel Konfigurasi](docs/deployment/environment.md)
  * [Manajemen Secret & Kunci VAPID Web Push](docs/deployment/secrets.md)
  * [Setup, Hardening & Keamanan Peladen VPS](docs/deployment/setup-vps.md)
  * [Konfigurasi Domain, Caddy & HTTPS Otomatis](docs/deployment/domain-https.md)
  * [Pengukuran RAM & Kebijakan Alokasi Memori](docs/deployment/ram.md)
  * [Inventaris Batasan Free Hosting & Mitigasi Risiko](docs/deployment/batas-hosting.md)
  * [Panduan Deployment, CI/CD Zero-Build & SOP Server](docs/deployment/deployment.md)
  * [Panduan Skrip Operasional, Auto-Rollback & Staging ON/OFF](docs/deployment/operasional-skrip-rollback.md)
  * [Runbook Operasional Peladen](docs/deployment/runbook.md)
  * [Pemantauan Berkala & Penanganan Kegagalan Layanan](docs/deployment/monitoring.md)
  * [Handoff Konfigurasi Produksi Backend](docs/deployment/konfigurasi-produksi.md)
  * [Catatan Rilis & Release Candidate](docs/deployment/release-notes.md)
  * [Checklist Kesiapan Rilis Final & Success Criteria](docs/deployment/checklist-rilis.md)
  * [Laporan Audit Keamanan Konfigurasi & Dependensi](docs/deployment/audit-keamanan.md)
  * [Audit Akhir Repositori, Dokumentasi & Board Kanban](docs/deployment/audit-akhir-repo-board.md)
* **Produk (PRD):**
  * [Product Requirement Document & Plan vs Actual](docs/prd/README.md)
  * [Retrospektif Tim & Arsip Board Kanban](docs/prd/retrospektif-dan-arsip-kanban.md)
* **API & Arsitektur:**
  * [Dokumentasi API & Microservices (Pengantar & Peta API)](docs/api/README.md)
  * [Kontrak API Inti (Auth, Catalog, Tracker)](docs/api/api-contract-mvp.md)
  * [Dokumentasi API Interaction Service (Komentar & SSE)](docs/api/interaction.md)
  * [Dokumentasi API Notification Service & Web Push](docs/api/notification.md)
  * [Ringkasan Arsitektur Sistem](docs/architecture/ringkasan-arsitektur.md)
  * [Catatan Keputusan Arsitektur & Pelajaran Teknis](docs/architecture/keputusan.md)
* **Database:**
  * [Kamus Data Final](docs/database/kamus-data.md)
  * [Aturan Migration & Alur Pipeline Database](docs/database/aturan-migration.md)
  * [Panduan Ekspor Data & Batas Free Tier Supabase](docs/database/ekspor-data.md)
* **Kualitas & Pengujian (QA):**
  * [Skenario Pengujian MVP & Definition of Done](docs/qa/skenario-mvp.md)
  * [Verifikasi Akhir AC & NFR](docs/qa/verifikasi-ac-final-nfr.md)
  * [Laporan QA Final](docs/qa/laporan-qa-final.md)
* **UI/UX & Desain:**
  * [Arsip Desain UI/UX Final & Pemetaan Tiket](docs/ui-ux/README.md)
  * [Style Guide, Komponen, User Flow & Fitur Reminder](docs/ui-ux/style-guide-dan-komponen.md)
  * [Laporan Audit Kontras, Aksesibilitas & Review UI](docs/ui-ux/audit-dan-usability-report.md)
  * [Materi Presentasi Akhir & Skrip Demo](docs/ui-ux/materi-presentasi-akhir.md)

---

## Tim Pengembang & Struktur Peran

Proyek Mojiji AnimeList dikembangkan secara kolaboratif oleh tim mahasiswa mata kuliah Pemrograman Web Framework:

| Anggota Tim | Akun GitHub | Peran Utama | Lingkup Tanggung Jawab |
| :--- | :--- | :--- | :--- |
| **Aji** | [@aji-banyu](https://github.com/aji-banyu) | DevOps Engineer & Admin | Mengelola server VPS, otomatisasi alur deploy (CI/CD), web server Caddy (HTTPS), dan kontainer Docker. |
| **Syafii** | [@spycy123](https://github.com/spycy123) | Backend Developer | Mengembangkan layanan backend (microservices), API Gateway, sistem login, dan keamanan sesi pengguna. |
| **Andika** | [@andika-as](https://github.com/andika-as) | Frontend Developer | Mengembangkan tampilan web Next.js, komponen antarmuka, dan menghubungkan web dengan backend. |
| **Ryan** | [@Muhammad-RYAN-Alfauzi](https://github.com/Muhammad-RYAN-Alfauzi) | Database Administrator (DBA) | Merancang struktur database PostgreSQL, migrasi tabel data, dan koneksi database Supabase. |
| **Ichsan** | [@massan19](https://github.com/massan19) | UI/UX Designer | Merancang desain tampilan, alur pengguna (*user flow*), dan prototipe aplikasi di Figma. |
| **Nadia** | [@nadiapatricia101](https://github.com/nadiapatricia101) | Quality Assurance (QA) | Menguji fitur aplikasi, memastikan sistem bebas error, dan menguji API menggunakan Postman. |

---

## Kontributor

<div align="center">
  <h3>Top Contributors</h3>
  <p><sub>Tiga kontributor dengan jumlah commit terbanyak secara dinamis (<a href="https://github.com/aji-banyu/mojiji-animelist/graphs/contributors">lihat grafik langsung</a>).</sub></p>
  <p>
    <a href="https://github.com/aji-banyu/mojiji-animelist/graphs/contributors">
      <img src="https://contrib.rocks/image?repo=aji-banyu/mojiji-animelist&max=3&columns=3" alt="Top 3 Kontributor Mojiji AnimeList" />
    </a>
  </p>

  <h3>Seluruh Kontributor</h3>
  <p>
    <a href="https://github.com/aji-banyu/mojiji-animelist/graphs/contributors">
      <img src="https://img.shields.io/github/contributors/aji-banyu/mojiji-animelist?style=flat-square&color=18181B" alt="Total Contributors" />
    </a>
  </p>
  <p>
    <a href="https://github.com/aji-banyu/mojiji-animelist/graphs/contributors">
      <img src="https://contrib.rocks/image?repo=aji-banyu/mojiji-animelist" alt="Daftar Kontributor Mojiji AnimeList" />
    </a>
  </p>
</div>

---

## Lisensi & Kontribusi

Seluruh kontribusi kode internal wajib mengikuti protokol yang tercantum dalam panduan [CONTRIBUTING.md](CONTRIBUTING.md). Proyek ini dilindungi di bawah lisensi institusional untuk keperluan akademik mata kuliah Pemrograman Web Framework.
