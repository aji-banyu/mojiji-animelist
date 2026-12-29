---
title: "Manajemen Secret & Kunci VAPID Web Push"
sidebar_label: "Manajemen Secret & VAPID"
sidebar_position: 5
description: "Inventaris lengkap GitHub Actions Secrets untuk VPS, Staging, dan Production, prosedur rotasi pasangan kunci VAPID terpisah, serta kontrak handoff tim."
tags: [infrastruktur, devops, secrets, vapid, web-push, keamanan, staging, production]
---

# Manajemen Secret & Kunci VAPID Web Push

Dokumen ini menjadi rujukan resmi inventaris nama variabel rahasia (*secrets*) pada proyek **Mojiji AnimeList**, termasuk tata kelola pasangan kunci kriptografi **VAPID (*Voluntary Application Server Identification*)** untuk fitur *Web Push Notification* (`notification-service` & Frontend Service Worker).

:::danger[Aturan Mutlak Keamanan]
Dokumen ini dan seluruh berkas di repositori Git **HANYA** mencatat nama variabel dan formatnya. Nilai kunci privat (`*_PRIVATE_KEY`, `*_JWT_SECRET`, `*_DATABASE_URL`, `*_REDIS_URL`, `*_INTERNAL_KEY`, `SSH_PRIVATE_KEY`) **dilarang keras** ditulis atau di-commit ke repositori.
:::

---

## 1. Alur Injeksi Secret & Isolasi VAPID

Setiap lingkungan (**Staging** dan **Production**) wajib menggunakan pasangan kunci VAPID yang **berbeda** agar langganan *push notification* pengujian tidak tercampur dengan pengguna produksi.

```mermaid
flowchart TD
    GH["GitHub Repository Secrets (Terenkripsi)"] --> FE_PRD["Build Frontend Production: NEXT_PUBLIC_VAPID_PUBLIC_KEY"]
    GH --> BE_PRD["Deploy VPS Production (.env chmod 600): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT"]
    GH --> FE_STG["Build Frontend Staging: NEXT_PUBLIC_VAPID_PUBLIC_KEY"]
    GH --> BE_STG["Deploy VPS Staging (.env chmod 600): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT"]

    BE_PRD --> NOTIF_PRD["notification-service Production (:5005)"]
    BE_STG --> NOTIF_STG["notification-service Staging (:4005)"]
    FE_PRD --> SW_PRD["Browser Service Worker (mojiji.web.id)"]
    FE_STG --> SW_STG["Browser Service Worker (staging.mojiji.web.id)"]
```

---

## 2. Daftar Lengkap GitHub Actions Secrets

Seluruh rahasia disimpan melalui menu **GitHub Repository → Settings → Secrets and variables → Actions**.

### A. Akses Infrastruktur VPS (Shared)
| Nama GitHub Secret | Kegunaan | Lokasi Pemakaian |
| :--- | :--- | :--- |
| `HOST_VPS` | Alamat IP publik VPS (`31.59.119.246`) | `staging.yml`, `production.yml`, `staging-toggle.yml`, `health-monitor.yml`, `ops-restart-caddy.yml` |
| `USERNAME_VPS` | Username SSH pada VPS | `staging.yml`, `production.yml`, `staging-toggle.yml`, `health-monitor.yml`, `ops-restart-caddy.yml` |
| `PORT_VPS` | Port NAT SSH VPS (`21185`) | `staging.yml`, `production.yml`, `staging-toggle.yml`, `health-monitor.yml`, `ops-restart-caddy.yml` |
| `SSH_PRIVATE_KEY` | Kunci privat SSH akses deployment | `staging.yml`, `production.yml`, `staging-toggle.yml`, `health-monitor.yml`, `ops-restart-caddy.yml` |

### B. Secret Lingkungan Staging (`develop` → `https://staging.mojiji.web.id`)
| Nama GitHub Secret | Variabel `.env` / Build Tujuan | Sifat | Keterangan |
| :--- | :--- | :---: | :--- |
| `STAGING_DATABASE_URL` | `DATABASE_URL` | Rahasia | Connection string PostgreSQL Supabase Staging |
| `STAGING_REDIS_URL` | `REDIS_URL` | Rahasia | Connection string Upstash Redis Staging (`rediss://...`) |
| `STAGING_JWT_SECRET` | `JWT_SECRET` | Rahasia | Kunci penandatanganan sesi JWT Staging |
| `INTERNAL_KEY` | `INTERNAL_KEY` | Rahasia | Kunci otorisasi header `x-internal-key` antar microservice Staging |
| `STAGING_VAPID_PUBLIC_KEY` | `VAPID_PUBLIC_KEY` & `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Publik | Kunci publik VAPID khusus Staging (dipakai Frontend & Backend) |
| `STAGING_VAPID_PRIVATE_KEY` | `VAPID_PRIVATE_KEY` | **Sangat Rahasia** | Kunci privat VAPID khusus Staging (hanya di `.env` VPS `chmod 600`) |
| `STAGING_VAPID_SUBJECT` | `VAPID_SUBJECT` | Konfigurasi | Identitas kontak VAPID (default: `mailto:admin@mojiji.web.id`) |

### C. Secret Lingkungan Production (`main` → `https://mojiji.web.id`)
| Nama GitHub Secret | Variabel `.env` / Build Tujuan | Sifat | Keterangan |
| :--- | :--- | :---: | :--- |
| `PROD_DATABASE_URL` | `DATABASE_URL` | Rahasia | Connection string PostgreSQL Supabase Production (terpisah 100%) |
| `PROD_REDIS_URL` | `REDIS_URL` | Rahasia | Connection string Upstash Redis Production |
| `PROD_JWT_SECRET` | `JWT_SECRET` | Rahasia | Kunci penandatanganan sesi JWT Production |
| `PROD_INTERNAL_KEY` | `INTERNAL_KEY` | Rahasia | Kunci otorisasi header `x-internal-key` antar microservice Production |
| `PROD_VAPID_PUBLIC_KEY` | `VAPID_PUBLIC_KEY` & `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Publik | Kunci publik VAPID khusus Production (berbeda dari Staging) |
| `PROD_VAPID_PRIVATE_KEY` | `VAPID_PRIVATE_KEY` | **Sangat Rahasia** | Kunci privat VAPID khusus Production (hanya di `.env` VPS `chmod 600`) |
| `PROD_VAPID_SUBJECT` | `VAPID_SUBJECT` | Konfigurasi | Identitas kontak VAPID (default: `mailto:admin@mojiji.web.id`) |

---

## 3. Prosedur Pembuatan & Rotasi Kunci VAPID

Untuk menghasilkan pasangan kunci baru (misalnya saat rotasi berkala atau pemulihan insiden kebocoran):

```bash
# Jalankan di mesin lokal (jangan simpan outputnya ke file repo!)
npx web-push generate-vapid-keys
```

Langkah penerapan:
1. Jalankan perintah di atas **dua kali** untuk mendapatkan dua pasangan terpisah:
   * Pasangan 1 → simpan ke `STAGING_VAPID_PUBLIC_KEY` & `STAGING_VAPID_PRIVATE_KEY`.
   * Pasangan 2 → simpan ke `PROD_VAPID_PUBLIC_KEY` & `PROD_VAPID_PRIVATE_KEY`.
2. Pastikan berkas `.env` di VPS memiliki izin ketat **`chmod 600`** (`/home/aji/mojiji-staging/.env` dan `/home/aji/mojiji-production/.env`). Pipeline `staging.yml` dan `production.yml` menerapkan `chmod 600 .env` secara otomatis pada setiap proses deploy.
3. Setelah mengubah kunci di GitHub Secrets, jalankan ulang workflow deploy terkait agar Frontend (build-time `NEXT_PUBLIC_VAPID_PUBLIC_KEY`) dan `notification-service` menerima pasangan kunci yang seragam.

:::note[Dampak Rotasi Kunci VAPID]
Jika kunci VAPID dirotasi, pengguna yang sudah berlangganan notifikasi sebelumnya perlu melakukan *re-subscribe* di browser karena endpoint push terikat pada `applicationServerKey` (VAPID Public Key) lama.
:::

---

## 4. Kontrak Handoff untuk Tim Backend & Frontend

### A. Untuk Tim Backend (`notification-service`)
* Variabel environment yang diinjeksi ke kontainer `notification-service` melalui `docker-compose.server.yml` dan `docker-compose.prod.yml`:
  * `VAPID_PUBLIC_KEY`: diekspos melalui endpoint `GET /api/notifications/public-key` dan dipakai oleh pustaka `web-push`.
  * `VAPID_PRIVATE_KEY`: dipakai secara internal oleh `pushService.js` untuk menandatangani payload Web Push; dilarang dicetak ke log atau respons API.
  * `VAPID_SUBJECT`: identitas pengirim sesuai RFC 8292 (`mailto:admin@mojiji.web.id`).
* Selama variabel VAPID kosong di lingkungan lokal (`.env`), `notification-service` tetap berjalan normal tanpa *crash* (*graceful fallback*).

### B. Untuk Tim Frontend (`apps/web`)
* Kunci publik VAPID tersedia melalui dua jalur yang konsisten:
  1. **Build-time Environment Variable:** `process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY` (otomatis disuntikkan saat `npm run build` di workflow `staging.yml` & `production.yml`).
  2. **Runtime API Endpoint:** `GET /api/notifications/public-key` melalui API Gateway.
* Frontend **tidak boleh** pernah menyimpan, meminta, atau mengakses `VAPID_PRIVATE_KEY`.

---

## 5. Checklist Verifikasi Keamanan Secret

- [x] Tidak ada nilai kunci asli yang muncul pada `git diff`, `.env.example`, `.env.server.example`, maupun `docs/deployment/secrets.md`.
- [x] Pasangan kunci VAPID Staging dan Production dipastikan berbeda (`BBP6g4nS...` di Staging vs `BBSOi5vD...` di Production).
- [x] Izin berkas `.env` di VPS diverifikasi `600` (`-rw-------`).
- [x] Endpoint `GET /api/notifications/public-key` pada Staging & Production mengembalikan `publicKey` (`200 OK`) tanpa membocorkan kunci privat.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
