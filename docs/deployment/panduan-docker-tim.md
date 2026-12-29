---
title: "Panduan Docker Dev Lokal & Konvensi Peran Tim"
sidebar_label: "Docker Lokal & Peran Tim"
sidebar_position: 3
description: "Pedoman menjalankan Docker Compose pengembangan lokal (6 microservices, PostgreSQL, Redis), aturan flag --env-file .env, dan perintah spesifik 6 peran tim."
tags: [infrastruktur, devops, docker, docker-compose, local-dev, panduan-tim]
---

# Panduan Docker Dev Lokal & Konvensi Peran Tim

Dokumen ini merupakan pedoman resmi pengoperasian Docker Compose di lingkungan lokal (*development*) bagi seluruh anggota tim pengembang **Mojiji AnimeList**.

---

## 1. Arsitektur Jaringan Docker Lokal

Pada lingkungan pengembangan lokal, seluruh layanan backend dan database diorkestrasikan menggunakan berkas `infra/compose/docker-compose.dev.yml`:

```mermaid
flowchart TD
    subgraph CLIENT ["Akses Pengembang"]
        Browser["Web Browser (http://localhost:3000)"]
        Postman["Postman API Client (http://localhost:4000)"]
    end

    subgraph DOCKER_DEV ["Docker Network: compose_default"]
        Web["apps/web (Next.js Dev :3000)"]
        Gateway["api-gateway (:4000)"]
        UserSvc["user-service (:4001)"]
        CatalogSvc["catalog-service (:4002)"]
        TrackerSvc["tracker-service (:4003)"]
        InteractionSvc["interaction-service (:4004)"]
        NotificationSvc["notification-service (:4005)"]
        DB[("PostgreSQL 15 (:5432)\nDatabase: mojiji")]
        Redis[("Redis 7 (:6379)\nCache & Rate Limit")]
    end

    Browser --> Web
    Browser --> Gateway
    Postman --> Gateway
    Web -.-> Gateway
    Gateway --> UserSvc
    Gateway --> CatalogSvc
    Gateway --> TrackerSvc
    Gateway --> InteractionSvc
    Gateway --> NotificationSvc
    UserSvc --> DB
    TrackerSvc --> DB
    InteractionSvc --> DB
    NotificationSvc --> DB
    CatalogSvc --> Redis
```

---

## 2. Aturan Emas Konfigurasi: Flag `--env-file .env`

:::warning[Aturan Wajib Docker Compose Tim Mojiji]
Berkas konfigurasi Docker dev berada di subfolder `infra/compose/docker-compose.dev.yml`, sedangkan berkas `.env` berada di **root repositori**. Jika Anda menjalankan perintah tanpa flag `--env-file .env`, Docker akan mencari file `.env` di dalam folder `compose/` dan terminal Anda akan dipenuhi puluhan baris *warning* variabel kosong.

**Sintaks Baku Eksekusi:**
```bash
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml <perintah>
```
:::

---

## 3. Catatan Kritis: Hostname Database & Redis di `.env`

Nilai variabel `DATABASE_URL` dan `REDIS_URL` pada file `.env` lokal Anda harus disesuaikan dengan metode kerja Anda:

| Metode Kerja Pengembang | Hostname Database | Hostname Redis | Kapan Digunakan |
| :--- | :--- | :--- | :--- |
| **A. Full Docker (DevOps / Testing)** | `postgres://postgres:postgres@db:5432/mojiji?sslmode=disable` | `redis://redis:6379` | Saat seluruh 6 service Node.js dijalankan di dalam container Docker. |
| **B. Hybrid / Native Node (Backend Dev)** | `postgres://postgres:postgres@localhost:5432/mojiji?sslmode=disable` | `redis://localhost:6379` | Saat container hanya menyalakan DB & Redis, sedangkan Express/Next.js dijalankan via `npm run dev` di laptop. |

---

## 4. Panduan Eksekusi Sesuai Peran Anggota Tim

### A. UI/UX Designer (Ichsan) & QA Tester (Nadia)
* **Kebutuhan Docker:** Tidak perlu menginstal atau menjalankan Docker di laptop.
* **Fokus Kerja:**
  * **UI/UX:** Merancang antarmuka di Figma dan meninjau konsistensi komponen visual pada Staging.
  * **QA Tester:** Melakukan pengujian fungsional langsung pada URL Staging (`https://staging.mojiji.web.id`) dan menjalankan koleksi Postman API terhadap endpoint Staging.

---

### B. Frontend Developer (Andika)
Frontend developer dapat memanfaatkan URL API Staging (`https://staging.mojiji.web.id`) sehingga tidak wajib menyalakan backend lokal. Namun jika membutuhkan backend lokal penuh:
* **Menyalakan Semua Layanan Lokal:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d
  ```
* **Mematikan Semua Layanan:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down
  ```
* **Menjalankan Web Frontend:** Masuk ke folder `apps/web`, lalu jalankan `npm run dev` (`http://localhost:3000`).

---

### C. Backend Developer (Syafii)
Backend developer menggunakan Docker untuk database PostgreSQL dan Redis agar tidak perlu menginstal database service secara manual:
* **Menyalakan Hanya Database & Redis:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d db redis
  ```
* **Melihat Log Database:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml logs --tail 50 -f db
  ```
* **Jalankan Service via Terminal:** Jalankan `npm run dev` pada masing-masing folder microservice yang sedang dikembangkan untuk mendapatkan fitur *hot-reload*.

---

### D. Database Administrator / DBA (Ryan)
DBA menggunakan container `db` dan container alat migrasi `dbmate`:
* **Menyalakan Database:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d db
  ```
* **Menjalankan Migrasi Lokal:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate --no-dump-schema up
  ```
* **Memeriksa Status Migrasi:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml run --rm migrate --no-dump-schema status
  ```

---

### E. DevOps Engineer & Admin (Aji)
* **Menyalakan & Rebuild Seluruh 6 Service Lokal:**
  ```bash
  docker compose --env-file .env -f infra/compose/docker-compose.dev.yml up -d --build
  ```
* **Memantau Konsumsi Resource Kontainer:**
  ```bash
  docker stats --no-stream
  ```

---

## 5. Manajemen Siklus Hidup Kontainer (Shutdown & Cleaning)

```mermaid
flowchart LR
    A["Selesai Bekerja"] --> B{"Pilihan Pembersihan"}
    B -->|"Jeda Cepat"| C["docker compose stop\n(Data & Container Tetap Ada)"]
    B -->|"Selesai Sesi Harian"| D["docker compose down\n(Container Hapus, Data DB Aman di Volume)"]
    B -->|"Reset Total / Corrupt"| E["docker compose down -v\n(Seluruh Data DB Lokal Dihapus)"]
```

### A. Jeda Sementara (*Stop*)
Hanya menghentikan eksekusi kontainer tanpa menghapus alokasi jaringan dan kontainer. Boot selanjutnya berlangsung instan:
```bash
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml stop
```

### B. Matikan Standar (*Down*) - Direkomendasikan
Menghapus kontainer dan jaringan bridge, **tetapi volume database lokal tetap aman tersimpan**. Gunakan perintah ini setelah selesai bekerja untuk membebaskan RAM laptop:
```bash
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down
```

### C. Reset Total (*Down with Volumes*)

:::danger[Peringatan Penghapusan Volume Permanen]
Perintah ini menghapus kontainer, jaringan, dan **seluruh data PostgreSQL di dalam volume lokal secara permanen**. Hanya gunakan perintah ini di lingkungan lokal jika skema database lokal rusak (*corrupt*) dan jangan pernah jalankan pada VPS server.
:::

```bash
docker compose --env-file .env -f infra/compose/docker-compose.dev.yml down -v
```

### D. Pembersihan Storage Disk Laptop (*Prune*)
Membersihkan sisa image tak terpakai dan build cache untuk membebaskan ruang disk lokal:
```bash
docker image prune -f
docker builder prune -f
```

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
