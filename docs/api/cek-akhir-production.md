---
title: "Laporan Cek Akhir Backend di Production (v1.2.0)"
sidebar_label: "Verifikasi Production (v1.2.0)"
sidebar_position: 11
description: "Verifikasi live seluruh 6 microservices backend, proteksi autentikasi 401, Redis cache HIT, dan metrik kestabilan VPS pada mojiji.web.id rilis final v1.2.0."
tags: [backend, production, health-check, verification, final-release, v1.2.0, docusaurus]
---

# Laporan Cek Akhir Backend di Production (v1.2.0)

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Pemilik** | Tim Backend Engineering |
| **Rilis Target** | Rilis Final Product **`v1.2.0`** (`main` `9778576`) |
| **URL Target** | `https://mojiji.web.id` |
| **Tanggal Pemeriksaan** | 29 Desember 2026 |
| **Status Akhir** | **LULUS: Seluruh Layanan Backend Production Sehat & Siap Operasional** |

---

## 2. Verifikasi Live Endpoint `/health` & Layanan Publik Production (`v1.2.0`)

Pengujian HTTP langsung terhadap domain resmi Production `https://mojiji.web.id` setelah `Production Pipeline #8` (`v1.2.0`, tag `prod-9778576542d13720bc0f81e79ebe772a0b7bf141`) aktif:

| Layanan / Komponen | Endpoint Uji | Status HTTP | Header / Payload Terverifikasi | Hasil |
| :--- | :--- | :---: | :--- | :---: |
| **API Gateway** | `GET /api/health` | `200 OK` | `{"status":"ok","service":"api-gateway"}` | **LULUS** |
| **User Service (Auth)** | `GET /api/auth/health` | `200 OK` | `{"status":"ok","service":"user-service"}` | **LULUS** |
| **User Service (Users)** | `GET /api/users/health` | `200 OK` | `{"status":"ok","service":"user-service"}` | **LULUS** |
| **Catalog Service** | `GET /api/catalog/health` | `200 OK` | `{"status":"ok","service":"catalog-service"}` | **LULUS** |
| **Interaction Service** | `GET /api/comments/health` | `200 OK` | `{"status":"ok","service":"interaction-service"}` | **LULUS** |
| **Notification Service** | `GET /api/notifications/health` | `200 OK` | `{"status":"ok","service":"notification-service"}` | **LULUS** |
| **VAPID Public Key** | `GET /api/notifications/public-key` | `200 OK` | Mengembalikan kunci publik VAPID Production aktif (`BBSOi5vD...`) | **LULUS** |
| **Catalog Search & Cache** | `GET /api/catalog/search?type=anime&q=Naruto&limit=3` | `200 OK` | Putaran 1 `X-Cache: MISS` -> Putaran 2 **`X-Cache: HIT`** | **LULUS** |
| **Catalog Detail & Cache** | `GET /api/catalog/anime/20` | `200 OK` | Putaran 1 `X-Cache: MISS` -> Putaran 2 **`X-Cache: HIT`** | **LULUS** |
| **Catalog 404 Handling** | `GET /api/catalog/anime/999999999` | `404` | `error.code: "NOT_FOUND"`, pesan standar tanpa bocoran internal | **LULUS** |
| **Comments Read** | `GET /api/comments/anime/20?page=1&limit=3` | `200 OK` | Mengembalikan `success: true`, format paginasi `totalRoots` aktif | **LULUS** |
| **Gateway Unknown Route** | `GET /api/nonexistent-route-check` | `404` | `error.code: "NOT_FOUND"`, format respons error standar Gateway | **LULUS** |

*(Catatan mengenai `tracker-service`: rute `/api/tracker` tidak diekspos sebagai endpoint kesehatan anonim di Gateway karena seluruh rute di bawahnya dilindungi autentikasi wajib `requireAuth`; ketersediaan fungsional penuh `tracker-service` pada rilis ini terverifikasi oleh uji alur CRUD QA pada [`smoke-final-post-release.md`](../qa/smoke-final-post-release.md) dengan hasil `201/200/204`.)*

---

## 3. Verifikasi Proteksi Autentikasi & Penanganan Error

Seluruh permintaan tanpa sesi ke rute privat maupun mutasi campuran mengembalikan HTTP `401 UNAUTHORIZED` secara konsisten di API Gateway:

| Metode & Rute | Kondisi Uji | Status HTTP | Hasil |
| :--- | :--- | :---: | :---: |
| `GET /api/users/me` | Tanpa cookie / Bearer token | **`401`** | **Ditolak aman (`UNAUTHORIZED`)** |
| `GET /api/tracker` | Tanpa cookie / Bearer token | **`401`** | **Ditolak aman (`UNAUTHORIZED`)** |
| `GET /api/comments/me` | Tanpa cookie / Bearer token | **`401`** | **Ditolak aman (`UNAUTHORIZED`)** |
| `POST /api/comments/anime/20` | Mutasi komentar tanpa sesi (`requireAuthForMutations`) | **`401`** | **Ditolak aman (`UNAUTHORIZED`)** |
| `GET /api/notifications/reminders` | Tanpa cookie / Bearer token | **`401`** | **Ditolak aman (`UNAUTHORIZED`)** |

* **Pencabutan Token JWT Redis (`OBS-PROD-01`):** Patch blacklist JWT di Upstash Redis saat logout (`mojiji_prod:auth:revoked:*`) aktif di Production bersama tag **`v1.2.0`** (`PR #506`), melengkapi `84/84` unit/integrasi/E2E test backend yang lulus.

---

## 4. Pemeriksaan Stabilitas Pipeline, Log, RAM, & Swap VPS

Berdasarkan hasil audit pipeline dan pengukuran host VPS pada dokumentasi rilis final DevOps ([`release-notes.md`](../deployment/release-notes.md) dan [`audit-akhir-repo-board.md`](../deployment/audit-akhir-repo-board.md)):

| Komponen Pemeriksaan | Bukti Terverifikasi (`29 Desember 2026`) | Status |
| :--- | :--- | :---: |
| **Rollout Pipeline Production** | `Production Pipeline #8` (`main` `9778576` / `v1.2.0`): `4/4 jobs success`, lolos healthcheck fail-closed seluruh service | **LULUS** |
| **Pemantauan Berkala (Logs / Probe)** | `Health Monitor #27` (`success`, probe berkala setiap 6 jam + DB read check); **0 error `500`/`502`** pada seluruh uji endpoint live | **NORMAL** |
| **Konsumsi RAM 13 Kontainer** | `257.41 MiB` total (6 Staging + 6 Production + Caddy), masing-masing backend dibatasi `mem_limit: 96m` & heap V8 `64 MB` | **AMAN** |
| **RAM Fisik Host & Swap VPS** | Host `795 MB` terpakai dari `1.967 MB` (**`40.42%`**, tersedia `1.172 MB`), jauh di bawah ambang `75%` PRD (`1.536 MB`); Swap **`23 MB / 2.047 MB` (`1.12%`)** | **NORMAL** |
| **Performa Redis Cache** | Pengukuran live pasca-`v1.2.0` untuk pencarian cache hit tercatat **`257 ms`** (`< 300 ms` target NFR) | **LULUS** |

---

## 5. Kesimpulan Akhir Backend (`v1.2.0`)

Seluruh **6 microservices backend** di lingkungan Production **`https://mojiji.web.id`** (`v1.2.0`) berada dalam kondisi **sehat (`200 OK`)**, rute privat terlindungi **`401`**, Redis cache aktif (`X-Cache: HIT`), konsumsi memori dan swap VPS berada jauh di bawah batas PRD, dan tidak ditemukan error berulang pada pengujian pasca-rilis final.
