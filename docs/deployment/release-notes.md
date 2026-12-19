---
title: "Catatan Rilis & Release Candidate (MJ-107, MJ-163, MJ-180)"
sidebar_position: 12
tags: [infrastruktur, devops, release, release-candidate, changelog, staging, production]
---

# Catatan Rilis & Release Candidate (`v1.0.0-mvp`, `v1.1.0-rc1`, `v1.1.0`)

Dokumen ini mencatat riwayat resmi penandaan versi (*Git Tagging*), lingkup fitur dan infrastruktur pada setiap rilis, bukti verifikasi pasca-deploy, serta serah terima antar-peran untuk proyek **Mojiji AnimeList**.

---

## 1. Alur Versi & Promosi Kode

```mermaid
flowchart LR
    MVP["Tag v1.0.0-mvp\n(MJ-107 - Production MVP)"] --> DEV["Branch develop\n(Auto-Deploy Staging)"]
    DEV -->|"Lolos QA RC (MJ-159 & MJ-160)"| TAG_RC["Tag v1.1.0-rc1\n(MJ-163 - Staging RC)"]
    TAG_RC -->|"Build Prod FE (MJ-168) & Migrasi DB (MJ-174)"| PR_MAIN["Pull Request: develop -> main"]
    PR_MAIN -->|"Merge ke main"| PROD["Tag v1.1.0 & Deploy Production\n(MJ-180 - https://mojiji.web.id)"]
```

---

## 2. Ringkasan Arsip Versi Resmi

| Tag / Versi | Milestone & Tiket | Branch / Commit Target | Lingkungan & URL Publik | Status |
| :--- | :--- | :--- | :--- | :---: |
| **`v1.0.0-mvp`** | Sprint 1 / Rilis MVP UTS (`MJ-106`, `MJ-107`) | `main` (`9cb5b84` — PR `#289`) | Production (`https://mojiji.web.id`) | **Arsip Rilis MVP** |
| **`v1.1.0-rc1`** | Sprint 2 Release Candidate 1 (`MJ-163`) | `develop` (`097fe98` — PR `#446`) | Staging (`https://staging.mojiji.web.id`) | **Live (Staging RC)** |
| **`v1.1.0`** | Sprint 2 Lengkap & Stabilisasi Produksi (`MJ-180`) | `main` (`5b537d6` — PR `#469`) | Production (`https://mojiji.web.id`) | **Live (Production)** |

---

## 3. Rilis Production Sprint 2 — `v1.1.0` (Tiket `MJ-180`)

| Parameter | Nilai Verifikasi |
| :--- | :--- |
| **Nama Tag Git** | `v1.1.0` (*Annotated Tag*) |
| **Commit Target (`main`)** | `5b537d6` (`Merge pull request #469 from aji-banyu/develop`) |
| **Image Tag Produksi** | `prod-5b537d67891ccd14c4e1f619b6bc56834dd908b2` |
| **Tagger & Tanggal** | `aji-banyu` — 20 Desember 2026 |
| **Lingkungan Target** | Production (`https://mojiji.web.id`, **6 Microservices + Caddy**) |
| **Backup Pre-Migration** | `backups/mojiji_prod_backup_20261219_184407.sql` (`599.314` bytes) |
| **Tautan Release GitHub** | `https://github.com/aji-banyu/mojiji-animelist/releases/tag/v1.1.0` |

### A. Cakupan Fitur & Stabilisasi pada `v1.1.0`
1. **Seluruh Fitur Sprint 1 & Sprint 2 Live di Production (`https://mojiji.web.id`):**
   * Auth & Profil (`US-007`, `US-002`, `US-010`), Katalog & Detail (`US-001`, `US-008`), Watchlist Tracker (`US-003`, `US-004`, `US-009`), Komentar (`US-005` — `interaction-service`), Mode Terang/Gelap (`US-011`), serta Manual Reminder & Web Push (`US-006` — `notification-service` + `/sw.js`).
2. **Stabilisasi Produksi & Isolasi Jaringan (`MJ-180`):**
   * Isolasi jaringan bridge internal Production (`mojiji_prod_internal`) dan pemakaian nama container Production eksplisit (`mojiji_*_server_production`) pada `docker-compose.prod.yml` agar DNS antar-service Production tidak pernah tertukar dengan container Staging di `compose_default`.
   * Penguatan `keepAlive`, `idleTimeoutMillis`, dan retry 1x pada error koneksi pooler PostgreSQL (`services/{user,tracker,interaction,notification}-service/src/config/db.js`) serta retry/normalisasi error `tenraiClient.js`.
   * Pipeline `production.yml` dengan tag SHA imutabel, pencatatan `.last_good_tag`, healthcheck *fail-closed* pada seluruh gateway route & edge Caddy, dan auto-rollback bila healthcheck gagal.

### B. Bukti Verifikasi Deployment Live (`production.yml` pada `5b537d6`)
* **Backup & Migrasi:** Pre-migration `pg_dump` berhasil (`599.314` bytes) dan `dbmate up` berjalan normal.
* **Healthcheck Otomatis:** Seluruh 6 service Production (`/health`, `/api/auth/health`, `/api/catalog/health`, `/api/comments/health`, `/api/notifications/health`) dan edge Caddy `https://mojiji.web.id/api/health` lolos verifikasi, dan URL publik `https://mojiji.web.id` terkonfirmasi normal di browser.
* **Konsumsi RAM Aktual (13 Kontainer Aktif Bersamaan — 6 Prod + 6 Staging + Caddy):**
  * 6 Kontainer Production: **`127.00 MiB`** (`api-gateway` 17.21 MiB, `user-service` 22.28 MiB, `catalog-service` 23.62 MiB, `tracker-service` 20.71 MiB, `interaction-service` 20.89 MiB, `notification-service` 22.29 MiB).
  * 6 Kontainer Staging + Caddy: **`130.41 MiB`** (Total 13 kontainer: **`257.41 MiB`**).
  * Host `free -m`: **`795 MB` used / `1.967 MB` (40.42%)**, **`1.172 MB` available**, Swap `23 MB / 2.047 MB`.

---

## 4. Release Candidate Sprint 2 — `v1.1.0-rc1` (Tiket `MJ-163`)

| Parameter | Nilai Verifikasi |
| :--- | :--- |
| **Nama Tag Git** | `v1.1.0-rc1` (*Annotated Tag*) |
| **Commit Target (`develop`)** | `097fe98` (`Merge pull request #446` — Laporan Sprint 2 `MJ-160`) |
| **Tagger & Tanggal** | `aji-banyu` — 15 Desember 2026 |
| **Lingkungan Target** | Staging (`https://staging.mojiji.web.id`, **Mode A: Always-On**) |
| **Basis Laporan QA** | `MJ-159` (`docs/qa/regression-rc.md` — 44/44 PASS, 0 Blocker) & `MJ-160` (`docs/qa/laporan-sprint2.md` — GO Reminder) |
| **Tautan Tag GitHub** | `https://github.com/aji-banyu/mojiji-animelist/releases/tag/v1.1.0-rc1` |

### A. Cakupan Fitur & Infrastruktur pada `v1.1.0-rc1`
1. **Komentar Judul (`US-005`):** Penambahan `interaction-service` (port `4004`), skema DB `interaction_service.comments` (`004`, `006`), rate limiting anti-spam, serta integrasi UI baca/tulis/hapus komentar pada halaman detail.
2. **Halaman Profil Pengguna (`US-010`):** Halaman `/profile/` terintegrasi dengan `GET /api/users/me` dan ringkasan koleksi watchlist.
3. **Mode Tema Terang/Gelap (`US-011`):** Toggle tema persisten berbasis Zustand `themeStore` & `localStorage`.
4. **Pengingat Manual & Web Push (`US-006`):** Penambahan `notification-service` (port `4005`) dengan scheduler worker polling 60 detik, skema DB `notification_service` (`007`), pasangan kunci VAPID terpisah Staging/Production (`MJ-145`), halaman `/reminder/`, dan Service Worker `/sw.js`.
5. **Penguatan Operasional & Keamanan:**
   * Pipeline CI menjalankan 23 skenario regression Postman penuh dengan laporan HTML artifact (`MJ-146`).
   * Audit keamanan konfigurasi, hardening header Caddy (`-Server`, `Permissions-Policy`, HSTS), patch dependensi `npm audit` (0 kerentanan pada seluruh 6 backend & 0 Critical pada `apps/web`), pembersihan UFW (`22/80/443`), dan `PermitRootLogin no` di VPS (`MJ-162`).
   * Audit kuota free hosting Supabase (11 MB / 500 MB), Upstash Redis (420 / 500.000 commands), dan VPS (39.91% RAM, 40% Disk) pada `MJ-164`.

### B. Bukti Verifikasi Live Staging Saat Tag Dibuat
Pengujian langsung terhadap `https://staging.mojiji.web.id` pada 15 Desember 2026:

| Pemeriksaan | Endpoint / Rute | Hasil HTTP |
| :--- | :--- | :---: |
| API Gateway Health | `GET /api/health` | `200 OK` |
| Interaction Service Health | `GET /api/comments/health` | `200 OK` |
| Notification Service Health | `GET /api/notifications/health` | `200 OK` |
| VAPID Public Key Staging | `GET /api/notifications/public-key` | `200 OK` (Key Staging aktif) |
| Rute Web Statis & Service Worker | `/`, `/profile/`, `/reminder/`, `/sw.js` | `200 OK` (4/4 lulus) |

### C. Perintah Pembuatan & Verifikasi Tag
```bash
git checkout develop && git pull origin develop
git tag -a v1.1.0-rc1 -m "Release Candidate 1 Sprint 2 (v1.1.0-rc1) - Komentar, Profil, Dark/Light Mode, Manual Reminder Web Push [MJ-163]"
git push origin v1.1.0-rc1
```

---

## 5. Rilis Production MVP (Sprint 1 / UTS) — `v1.0.0-mvp` (Tiket `MJ-106`, `MJ-107`)

| Parameter | Nilai Verifikasi |
| :--- | :--- |
| **Nama Tag Git** | `v1.0.0-mvp` (*Annotated Tag*) |
| **Commit Target (`main`)** | `9cb5b84` (`Merge pull request #289 from aji-banyu/develop`) |
| **Lingkungan Target** | Production (`https://mojiji.web.id`) |
| **Basis Laporan QA** | `MJ-102` (`regression-m8.md`), `MJ-103` (`verifikasi-ac-mvp-nfr.md`), `MJ-104` (`laporan-postman-production.md`), `MJ-105` (`laporan-sprint1.md`) |
| **Tautan Tag GitHub** | `https://github.com/aji-banyu/mojiji-animelist/releases/tag/v1.0.0-mvp` |

### A. Cakupan Fitur & Infrastruktur pada `v1.0.0-mvp`
1. **Autentikasi & Sesi (`US-007`, `US-002`):** Registrasi pengguna (`bcrypt`), login/logout dengan cookie sesi `HttpOnly` + `Secure` + `SameSite=Lax`, verifikasi terpusat di `api-gateway` (`mj_session`), dan `user-service`.
2. **Katalog & Detail Media (`US-001`, `US-008`):** Pencarian anime & manga via Tenrai API v1 dengan *typing debounce*, halaman detail terpadu, serta lapisan cache Upstash Redis (`mojiji_prod:`) untuk menjaga latensi `< 300 ms`.
3. **Daftar Pantau / Watchlist Tracker (`US-003`, `US-004`, `US-009`):** Penambahan item ke tracker, tombol progres `+1` (*optimistic UI*), pembaruan status, filter status, penghapusan item, dan isolasi kepemilikan data per pengguna di `tracker-service`.
4. **Fondasi Infrastruktur Produksi (`MJ-106`):**
   * Pemisahan proyek Compose produksi (`mojiji-prod` via `infra/compose/docker-compose.prod.yml`) pada rentang port terisolasi (`5000–5003`) dan `.env` terpisah (`chmod 600`) di `/home/aji/mojiji-production`.
   * Database Supabase Production terpisah dari Staging dengan backup otomatis pre-migration (`pg_dump`) dan migrasi `dbmate up` (`001–003`).
   * Routing domain `https://mojiji.web.id` (berkas statis `/srv/production` dan `/api/*` ke port `5000`) melalui Caddy dengan sertifikat TLS otomatis dan header `Strict-Transport-Security`.

### B. Ringkasan Verifikasi Rilis MVP Production
* Seluruh 4 kontainer inti Production (`api-gateway`, `user-service`, `catalog-service`, `tracker-service`) beroperasi stabil (`healthy`) berdampingan dengan lingkungan Staging pada VPS 2 GB RAM.
* Seluruh alur inti MVP (`US-001` s.d. `US-004`, `US-007` s.d. `US-009`) terverifikasi lulus pada URL publik `https://mojiji.web.id` melalui pengujian QA (`MJ-102`–`MJ-105`).

---

## 6. Handoff Rilis Production Sprint 2 (`MJ-180` → `MJ-177`, `MJ-178`)

Seluruh prasyarat dan eksekusi **`MJ-180`** telah selesai dengan terbitnya rilis **`v1.1.0`** (`5b537d6`) di `https://mojiji.web.id`:
* **Backend (`MJ-171`):** Selesai (`docs/deployment/konfigurasi-produksi.md`, PR `#420`).
* **Frontend (`MJ-168`):** Selesai (`apps/web` build statis, `404` Caddy mount, & Service Worker terverifikasi).
* **DBA (`MJ-174`):** Selesai ([`review-migrasi-production.md`](../database/review-migrasi-production.md) — migrasi `004–008` & pre-migration `pg_dump` otomatis terverifikasi di Production).
* **DevOps (`MJ-180`):** Selesai (PR `#469` merge `develop` → `main` `5b537d6`, backup `599.314` bytes, 6 kontainer Production `127.00 MiB`, host RAM `40.42%`, tag & GitHub Release `v1.1.0` terbit).
* **Handoff ke QA (Nadia):** Production versi lengkap **`v1.1.0`** di `https://mojiji.web.id` siap untuk eksekusi **`MJ-177`** (Smoke test di URL publik) dan **`MJ-178`** (Uji alur lengkap di Production).

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai arsip rilis resmi proyek untuk tiket **MJ-107** (Sprint 1), **MJ-163** (Sprint 2 RC), dan **MJ-180** (Rilis Production Sprint 2 `v1.1.0`).*
