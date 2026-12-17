---
title: "Catatan Rilis & Release Candidate (MJ-107, MJ-163)"
sidebar_position: 12
tags: [infrastruktur, devops, release, release-candidate, changelog, staging, production]
---

# Catatan Rilis & Release Candidate (`v1.0.0-mvp` & `v1.1.0-rc1`)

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
| **`v1.0.0-mvp`** | Sprint 1 / Rilis MVP UTS (`MJ-106`, `MJ-107`) | `main` (`9cb5b84` — PR `#289`) | Production (`https://mojiji.web.id`) | **Live (Production)** |
| **`v1.1.0-rc1`** | Sprint 2 Release Candidate 1 (`MJ-163`) | `develop` (`097fe98` — PR `#446`) | Staging (`https://staging.mojiji.web.id`) | **Live (Staging RC)** |

---

## 3. Release Candidate Sprint 2 — `v1.1.0-rc1` (Tiket `MJ-163`)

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

## 4. Rilis Production MVP (Sprint 1 / UTS) — `v1.0.0-mvp` (Tiket `MJ-106`, `MJ-107`)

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

## 5. Handoff Menuju Rilis Production Sprint 2 (`MJ-180`)

Dengan aktifnya tag **`v1.1.0-rc1`** di Staging, prasyarat menuju rilis Production **`v1.1.0`**:
* **Backend (`MJ-171`):** Selesai (`docs/deployment/konfigurasi-produksi.md`, PR `#420`).
* **Frontend (`MJ-168`):** Selesai (`apps/web` build statis, `404` Caddy mount, & Service Worker terverifikasi di `develop`).
* **DBA (`MJ-174`):** Selesai ([`review-migrasi-production.md`](../database/review-migrasi-production.md) — migrasi `004–008` & pre-migration `pg_dump` siap otomatis di Production).
* **DevOps (`MJ-180`):** Pull Request `develop` → `main`, eksekusi `production.yml` (`PROD_VAPID_*` aktif terpisah, backup `pg_dump`, migrasi `004–008`, aktivasi 6 kontainer port `5000–5005`), cek `docker stats`, smoke test, dan pasang tag **`v1.1.0`**.

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai arsip rilis resmi proyek untuk tiket **MJ-107** (Sprint 1) dan **MJ-163** (Sprint 2).*
