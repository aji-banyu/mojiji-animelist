---
title: "Panduan Infrastruktur & DevOps"
sidebar_label: "Pengantar & Peta Panduan"
sidebar_position: 1
slug: /deployment
description: "Peta panduan infrastruktur VPS, Docker Compose, Caddy HTTPS, pipeline CI/CD Zero-Build, runbook operasional, keamanan, dan arsip rilis v1.2.0 Mojiji AnimeList."
tags: [infrastruktur, devops, overview, vps, cicd, runbook, v1.2.0]
---

# Panduan Infrastruktur & DevOps

Halaman ini menjadi titik masuk utama seluruh dokumentasi infrastruktur, deployment, dan operasional peladen **Mojiji AnimeList** (rilis final **`v1.2.0`**). Seluruh panduan dikelompokkan mengikuti alur kerja dari pemahaman topologi, penyusunan server, otomasi CI/CD harian, hingga keamanan dan audit rilis.

:::tip[Ringkasan Lingkungan Live (v1.2.0)]
Seluruh stack aplikasi berjalan stabil di satu **NAT VPS 2 GB RAM** dengan total konsumsi aktual **13 kontainer hanya `257.41 MiB`** (`40.42%` RAM host), sedangkan portal dokumentasi ini di-host terpisah di **GitHub Pages** (`0 MB` beban VPS).
:::

---

## 1. Peta Lingkungan & Domain Aktif

| Lingkungan | URL Publik | Infrastruktur Hosting | Pemicu Rilis CI/CD |
| :--- | :--- | :--- | :--- |
| **Production** | [mojiji.web.id](https://mojiji.web.id) | NAT VPS Ubuntu 24.04 (`-p mojiji-prod`, port `5000-5005`, Supabase #2, Upstash `mojiji_prod:`) | Merge PR ke `main` (`production.yml`) |
| **Staging** | [staging.mojiji.web.id](https://staging.mojiji.web.id) | NAT VPS Ubuntu 24.04 (`mojiji-staging`, port `4000-4005`, Supabase #1, Upstash `mojiji_staging:`) | Merge PR ke `develop` (`staging.yml`) |
| **Portal Dokumentasi** | [docs.mojiji.web.id](https://docs.mojiji.web.id) | GitHub Pages (Docusaurus v3 dari `apps/docs/` & `docs/`, `0 MB` beban VPS) | Push ke `main` pada perubahan docs (`docs.yml`) |
| **Pengembangan Lokal** | `localhost:3000` | Docker Compose lokal (`infra/compose/docker-compose.dev.yml`) | Manual (`docker compose up -d`) |

---

## 2. Mau Melakukan Apa? (Navigasi Cepat per Tugas)

| Kebutuhan Operasional | Dokumen Rujukan |
| :--- | :--- |
| Memahami gambaran besar jaringan VPS, Docker Compose, Caddy & cloud | [Arsitektur Server & Topologi](architecture.md) |
| Menjalankan database, Redis, atau 6 microservice di laptop lokal | [Docker Lokal & Peran Tim](panduan-docker-tim.md) |
| Mengecek daftar URL, nama variabel `.env`, atau GitHub Secrets & kunci VAPID | [Peta Environment & URL](environment.md) & [Manajemen Secret & VAPID](secrets.md) |
| Menyiapkan VPS baru, SSH hardening, UFW, Swap 2 GB, atau rotasi log | [Setup & Hardening VPS](setup-vps.md) |
| Mengatur DNS `.web.id`, `Caddyfile`, sertifikat HTTPS, atau volume `caddy_data` | [Domain, Caddy & HTTPS](domain-https.md) |
| Menangani insiden server, restart kontainer, baca log, rollback, atau restore DB | [Runbook Operasional](runbook.md) |
| Memahami alur CI/CD Zero-Build, `paths-ignore`, atau tombol Staging ON/OFF | [Pipeline CI/CD & Deploy](deployment.md) & [Skrip Rollback & Staging](operasional-skrip-rollback.md) |
| Memantau `/health` 6 jam, kuota Supabase/Upstash, dan kesehatan RAM 2 GB | [Monitoring & Alerting](monitoring.md), [Alokasi RAM & Kapasitas](ram.md), & [Batasan Hosting & Mitigasi](batas-hosting.md) |
| Meninjau riwayat rilis `v1.0.0-mvp` s.d. `v1.2.0`, audit keamanan, dan kesiapan final | [Catatan Rilis (v1.2.0)](release-notes.md), [Audit Keamanan](audit-keamanan.md), & [Audit Repo & Board](audit-akhir-repo-board.md) |

---

## 3. Struktur 4 Kelompok Dokumentasi DevOps

### A. Arsitektur & Lingkungan
* **[Arsitektur Server & Topologi](architecture.md):** Diagram end-to-end NAT VPS, isolasi jaringan `compose_default` vs `mojiji_prod_internal`, dan isolasi portal dokumentasi.
* **[Docker Lokal & Peran Tim](panduan-docker-tim.md):** Aturan baku `--env-file .env`, mode full Docker vs hybrid, dan perintah sesuai 6 peran tim.
* **[Peta Environment & URL](environment.md):** Matriks perbandingan Lokal, Staging, Production, dan Portal Dokumentasi serta kamus variabel tanpa nilai rahasia.
* **[Manajemen Secret & VAPID](secrets.md):** Inventaris GitHub Actions Secrets, prosedur rotasi pasangan kunci VAPID terpisah, dan kontrak handoff.

### B. Infrastruktur & VPS
* **[Setup & Hardening VPS](setup-vps.md):** Spesifikasi VPS Ubuntu 24.04 (`#1966`), SSH port NAT `21185`, `PermitRootLogin no`, UFW, Swap 2 GB, dan rotasi log Docker.
* **[Domain, Caddy & HTTPS](domain-https.md):** Konfigurasi DNS A/CNAME `mojiji.web.id`, `Caddyfile` dual-ingress, header keamanan, dan perlindungan volume `caddy_data`.
* **[Alokasi RAM & Kapasitas](ram.md):** Data pengukuran empiris 13 kontainer (`257.41 MiB`), analisis ambang 75% PRD, dan keputusan **Mode A (Always-On)**.
* **[Batasan Hosting & Mitigasi](batas-hosting.md):** Snapshot kuota aktual Supabase, Upstash Redis, GitHub Pages, dan VPS serta checklist pra-demo.

### C. CI/CD & Operasional
* **[Pipeline CI/CD & Deploy](deployment.md):** Arsitektur Zero-Build on VPS, alur `staging.yml`, `production.yml`, `docs.yml`, filter `paths-ignore`, dan pencegahan cache Caddy.
* **[Skrip Rollback & Staging](operasional-skrip-rollback.md):** Inventaris `infra/scripts/`, perbandingan auto-rollback vs manual rollback, serta panduan tombol Staging ON/OFF tanpa SSH.
* **[Runbook Operasional](runbook.md):** SOP cepat copy-paste untuk cek `/health`, baca log, restart service, re-deploy, rollback, mode hemat RAM, dan restore `pg_dump`.
* **[Monitoring & Alerting](monitoring.md):** Skrip `check-health.sh` dan workflow `health-monitor.yml` setiap 6 jam untuk deteksi gangguan dan anti auto-pause Supabase.
* **[Handoff Produksi Backend](konfigurasi-produksi.md):** Serah terima konfigurasi produksi 6 microservices, batas pool DB `max: 3`, dan kebijakan *fail-closed* `PROD_INTERNAL_KEY`.

### D. Rilis, Keamanan & Audit
* **[Catatan Rilis (v1.2.0)](release-notes.md):** Arsip lengkap tag resmi (`v1.0.0-mvp`, `v1.1.0-rc1`, `v1.1.0`, `v1.2.0-rc`, `v1.2.0`) beserta hasil verifikasi live smoke test.
* **[Checklist Rilis Final](checklist-rilis.md):** Gerbang kesiapan rilis DevOps dan evaluasi 9 Success Criteria PRD (Bagian 20).
* **[Audit Keamanan](audit-keamanan.md):** Hasil audit rahasia Git, cookie `HttpOnly`/`Secure`, CORS, header Caddy, host VPS, dan perbaikan `npm audit`.
* **[Audit Repo & Board](audit-akhir-repo-board.md):** Audit akhir 409 berkas Git (`0` secret leak), kebersihan cabang/tag, status 237 issue Kanban, dan kontribusi 6 anggota tim.

---
*Dikelola oleh Aji (DevOps Engineer) sebagai indeks resmi dokumentasi infrastruktur Mojiji AnimeList.*
