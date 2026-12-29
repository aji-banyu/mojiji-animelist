---
title: "Arsitektur Topologi Server VPS, Docker Compose & Caddy"
sidebar_label: "Arsitektur Server & Topologi"
sidebar_position: 2
description: "Diagram topologi end-to-end NAT VPS 2 GB RAM, Caddy dual-ingress, isolasi jaringan Docker Compose Staging vs Production, Supabase, Upstash Redis, dan GitHub Pages."
tags: [infrastruktur, devops, architecture, vps, docker-compose, caddy, topology, staging, production]
---

# Arsitektur Topologi Server VPS, Docker Compose & Caddy

Dokumen ini menyajikan gambaran topologi infrastruktur produksi dan staging **Mojiji AnimeList** secara terpusat: bagaimana trafik pengguna mengalir melalui NAT VPS, **Caddy Dual-Ingress**, **Docker Compose** terpisah (`compose_default` dan `mojiji_prod_internal`), hingga **Supabase PostgreSQL** dan **Upstash Redis**.

---

## 1. Diagram Topologi End-to-End (NAT VPS, Caddy & Dual Compose)

```mermaid
flowchart TD
    subgraph INTERNET ["Jaringan Publik / Internet"]
        USER["Browser Pengguna (Desktop & Mobile)"]
        DEVOPS["DevOps / GitHub Actions CI/CD"]
        TENRAI["Tenrai API v1 (api.tenrai.org)"]
    end

    subgraph EDGE ["Router Edge NAT VPS (Shared IP: 31.59.119.246)"]
        SNI["SNI HTTPS Router (:80 / :443)"]
        NAT["NAT SSH Forward (:21185 -> :22)"]
    end

    subgraph VPS ["Host VPS Ubuntu 24.04 LTS (2 vCPU, 2 GB RAM, 2 GB Swap, 20 GB NVMe)"]
        UFW["Firewall UFW (Allow: 22, 80, 443)"]

        subgraph NET_SHARED ["Jaringan Docker: compose_default"]
            CADDY["mojiji_caddy_server_staging\nCaddy 2 Reverse Proxy (mem: 64m)\nTLS Otomatis (volume: compose_caddy_data)\nStatic: /srv (Staging) & /srv/production (Prod)"]

            subgraph STG ["Project Staging (/home/aji/mojiji-staging, Port 4000-4005)"]
                SGW["mojiji_gateway_server_staging :4000"]
                SUSR["user-service :4001"]
                SCAT["catalog-service :4002"]
                STRK["tracker-service :4003"]
                SINT["interaction-service :4004"]
                SNTF["notification-service :4005"]
            end

            PGW["mojiji_gateway_server_production :5000"]
        end

        subgraph NET_PROD ["Jaringan Docker Terisolasi: mojiji_prod_internal"]
            subgraph PRD ["Project Production (-p mojiji-prod, /home/aji/mojiji-production, Port 5000-5005)"]
                PUSR["mojiji_user_server_production :5001"]
                PCAT["mojiji_catalog_server_production :5002"]
                PTRK["mojiji_tracker_server_production :5003"]
                PINT["mojiji_interaction_server_production :5004"]
                PNTF["mojiji_notification_server_production :5005"]
            end
        end
    end

    subgraph CLOUD ["Managed Cloud Services (Free Tier)"]
        SB_STG[("Supabase #1: mojiji-staging\nPostgreSQL (Pooler :5432)")]
        SB_PRD[("Supabase #2: mojiji-production\nPostgreSQL (Pooler :5432)")]
        REDIS[("Upstash Redis (TLS :6379)\nPrefix: mojiji_staging: & mojiji_prod:")]
    end

    USER -->|"HTTPS mojiji.web.id / staging.mojiji.web.id"| SNI --> UFW --> CADDY
    DEVOPS -->|"SSH Key :21185 (SCP + Compose Rollout)"| NAT --> UFW

    CADDY -->|"/api/* (mojiji.web.id)"| PGW
    CADDY -->|"/api/* (staging.mojiji.web.id)"| SGW

    SGW --> SUSR & SCAT & STRK & SINT & SNTF
    PGW --> PUSR & PCAT & PTRK & PINT & PNTF

    SUSR & STRK & SINT & SNTF --> SB_STG
    PUSR & PTRK & PINT & PNTF --> SB_PRD
    SGW & SUSR & SCAT --> REDIS
    PGW & PUSR & PCAT --> REDIS
    SCAT & PCAT --> TENRAI
```

---

## 2. Ringkasan Komponen & Isolasi Dual-Environment (`13` Kontainer)

| Lapisan | Production (`main`) | Staging (`develop`) |
| :--- | :--- | :--- |
| **Domain Publik & TLS** | `https://mojiji.web.id` (Caddy Let's Encrypt) | `https://staging.mojiji.web.id` (Caddy Let's Encrypt) |
| **Berkas Statis Frontend** | `/home/aji/mojiji-staging/frontend-build/production` (`/srv/production`) | `/home/aji/mojiji-staging/frontend-build` (`/srv`) |
| **Berkas Compose** | `infra/compose/docker-compose.prod.yml` (`-p mojiji-prod`) | `infra/compose/docker-compose.server.yml` |
| **Direktori Kerja & `.env`** | `/home/aji/mojiji-production/.env` (`chmod 600`) | `/home/aji/mojiji-staging/.env` (`chmod 600`) |
| **Rentang Port Internal** | `5000`–`5005` (tidak diekspos ke internet) | `4000`–`4005` (tidak diekspos ke internet) |
| **Jaringan Docker** | `compose_default` (Gateway ↔ Caddy) + `mojiji_prod_internal` (isolasi 6 service) | `compose_default` |
| **Plafon Memori Kontainer** | `mem_limit: 96m` × 6, `NODE_OPTIONS=--max-old-space-size=64` | `mem_limit: 96m` × 6 + Caddy `64m`, `NODE_OPTIONS=--max-old-space-size=64` |
| **Database & Cache** | Supabase #2 + Upstash (`mojiji_prod:`), pool `max: 3` | Supabase #1 + Upstash (`mojiji_staging:`), pool `max: 3` |
| **Cookie Sesi & Auth Internal** | `mj_session` + `PROD_INTERNAL_KEY` (*fail-closed*) | `mojiji_session` + `INTERNAL_KEY` |

:::info[Isolasi Portal Dokumentasi (docs.mojiji.web.id)]
Portal dokumentasi Docusaurus (`apps/docs/` yang membaca langsung folder `docs/`) di-host terpisah di **GitHub Pages** (DNS `CNAME docs -> aji-banyu.github.io`, pipeline `.github/workflows/docs.yml`), sehingga mengonsumsi **0 MB RAM/Disk VPS** dan tetap online meskipun VPS sedang *maintenance*.
:::

---

## 3. Rujukan Dokumen Terkait
* **Pengantar & Peta Panduan DevOps:** [`README.md`](README.md)
* **Hardening VPS, SSH & UFW:** [`setup-vps.md`](setup-vps.md)
* **Peta Environment & Variabel Tanpa Nilai:** [`environment.md`](environment.md) dan [`secrets.md`](secrets.md)
* **Alur CI/CD Zero-Build & SOP Rollout:** [`deployment.md`](deployment.md)
* **Pengukuran RAM 13 Kontainer & Batas Free Tier:** [`ram.md`](ram.md) dan [`batas-hosting.md`](batas-hosting.md)
* **Runbook Harian, Restore Backup & Pemantauan:** [`runbook.md`](runbook.md) dan [`monitoring.md`](monitoring.md)
* **Arsitektur Aplikasi & Kontrak Microservices:** [`docs/architecture/ringkasan-arsitektur.md`](../architecture/ringkasan-arsitektur.md)

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
