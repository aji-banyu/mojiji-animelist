---
title: "Konfigurasi Domain, Caddy & HTTPS Otomatis (MJ-054)"
sidebar_position: 4
tags: [infrastruktur, devops, caddy, dns, ssl, domain, https, reverse-proxy, shared-hosting]
---

# Konfigurasi Domain, Caddy & HTTPS Otomatis (MJ-054)

Dokumen ini mencatat konfigurasi domain publik, integrasi DNS Management, mekanisme *SNI Edge Ingress* pada peladen NAT VPS Xeon Shared, arsitektur *Reverse Proxy* berbasis Caddy, serta otomatisasi sertifikat SSL/TLS menggunakan Let's Encrypt / ZeroSSL untuk proyek **Mojiji AnimeList** sesuai tiket **MJ-054**.

---

## 1. Arsitektur Reverse Proxy & Terminasi TLS Caddy

Seluruh lalu lintas web publik dari internet diarahkan melalui port **80 (HTTP)** dan **443 (HTTPS)** menuju kontainer Caddy yang bertindak sebagai gerbang tunggal (*Edge Reverse Proxy*):

```mermaid
flowchart TD
    subgraph CLIENTS ["Akses Pengguna & Klien API"]
        WebUser["Pengunjung Web (Browser)"]
        ApiUser["Klien Aplikasi Mobile / Postman"]
    end

    subgraph PROVIDER_EDGE ["Router Edge Provider NAT VPS (31.59.119.246)"]
        EDGE_ROUTER{"SNI Domain Ingress Router\n(Port 80/443)"}
        IP_BLOCK["Akses Raw IP 80/443 -> DIBLOKIR"]
    end

    subgraph CADDY_EDGE ["Caddy Web Server (Container :443 / :80 di VPS #1966)"]
        TLS["Auto TLS Termination\n(Let's Encrypt / ZeroSSL)"]
        GZIP["Kompresi Gzip Dinamis"]
        ROUTER{"Evaluasi Jalur Path URL"}
    end

    subgraph BACKEND_NETWORK ["Jaringan Internal Docker (compose_default)"]
        GATEWAY_STG["mojiji_gateway_server_staging (:4000)"]
        GATEWAY_PRD["mojiji_gateway_server_production (:5000)"]
        STATIC_STG["File Statis Staging (/srv)"]
        STATIC_PRD["File Statis Production (/srv/production)"]
    end

    WebUser -->|"HTTPS staging.mojiji.web.id"| EDGE_ROUTER
    ApiUser -->|"HTTPS mojiji.web.id/api/*"| EDGE_ROUTER
    EDGE_ROUTER -->|"Teruskan Traffic Domain ke VPS"| TLS
    
    WebUser -.->|"Akses Langsung http://31.59.119.246"| IP_BLOCK
    
    TLS --> GZIP --> ROUTER
    ROUTER -->|"Staging /api/*"| GATEWAY_STG
    ROUTER -->|"Staging /*"| STATIC_STG
    ROUTER -->|"Production /api/*"| GATEWAY_PRD
    ROUTER -->|"Production /*"| STATIC_PRD

    style PROVIDER_EDGE fill:#fff3cd,stroke:#ffc107,color:#856404
    style CADDY_EDGE fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
```

---

## 2. Pendaftaran Domain `.web.id` & Konfigurasi DNS

Proyek Mojiji menggunakan domain lokal Indonesia tingkat dua (**`.web.id`**), yaitu **`mojiji.web.id`**, yang terdaftar di bawah regulasi PANDI (*Pengelola Nama Domain Internet Indonesia*).

### A. Konfigurasi DNS A-Record (DomaiNesia DNS Management)
Dua buah A-Record diarahkan ke alamat IP Publik bersama VPS peladen (`31.59.119.246`):

| Host / Subdomain | Tipe Record | Alamat Tujuan (IP VPS) | TTL | Peruntukan Lingkungan |
| :--- | :---: | :---: | :---: | :--- |
| **`@` (Root Domain)** | `A` | `31.59.119.246` | 3600 | Domain Utama Production (`mojiji.web.id`) |
| **`staging`** | `A` | `31.59.119.246` | 3600 | Lingkungan Staging (`staging.mojiji.web.id`) |

> [!NOTE] Strategi Single-Origin Path Routing:
> Pada perancangan awal sempat dipertimbangkan subdomain terpisah `api.mojiji.web.id`. Namun, untuk mengeliminasi kendala **CORS (*Cross-Origin Resource Sharing*)** serta pembatasan pemblokiran *Third-Party Cookies* pada peramban modern (Safari, Chrome), tim memutuskan strategi **Single-Origin Path-Based Routing**: `/api/*` diteruskan ke API Gateway pada domain yang sama.

### B. Registrasi Domain di Panel Provider NAT VPS (Port 80/443 Routing)
Karena peladen berjalan di atas arsitektur **Xeon Shared NAT VPS**, akses web port 80 dan 443 via raw IP dinonaktifkan oleh provider. Sebagai gantinya, provider menyediakan fitur panel **"Domain & Website (port 80/443)"**:

1. **Entri Terdaftar di Panel Provider:**
   * `mojiji.web.id` dan `*.mojiji.web.id` (Production)
   * `staging.mojiji.web.id` dan `*.staging.mojiji.web.id` (Staging)
2. **Cara Kerja:** Router edge provider membaca header HTTP `Host:` dan ekstensi TLS *Server Name Indication (SNI)* pada setiap paket data masuk. Jika paket ditujukan untuk domain di atas, router edge seketika meneruskannya ke port 80/443 pada instance VPS kita, di mana Caddy telah siap menyambutnya.

---

## 3. Konfigurasi `Caddyfile` Standar Tim

Konfigurasi peladen web Caddy dipisahkan ke dalam direktori independen di `infra/caddy/Caddyfile`:

```caddy
# ==============================================================================
# Mojiji AnimeList - Caddy Reverse Proxy & Static File Server Configuration
# Lingkungan: Dual-Environment (Staging & Production)
# ==============================================================================

# 1. Lingkungan Staging (staging.mojiji.web.id)
staging.mojiji.web.id {
    encode gzip zstd

    # Header Keamanan (Hardening MJ-162)
    header {
        -Server
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        Permissions-Policy "camera=(), microphone=(), geolocation=()"
    }

    # Penerusan request API ke Staging API Gateway (Port 4000)
    handle /api/* {
        reverse_proxy mojiji_gateway_server_staging:4000 api-gateway:4000
    }

    # Penyajian berkas statis frontend Next.js ekspor staging (/srv)
    handle {
        root * /srv
        file_server
    }

    # Halaman 404 kustom Next.js dengan status HTTP 404 asli (non-API)
    handle_errors {
        @not_found {
            expression {http.error.status_code} == 404
            not path /api/*
        }
        handle @not_found {
            root * /srv
            rewrite * /404.html
            file_server
        }
    }
}

# 2. Lingkungan Production (mojiji.web.id)
mojiji.web.id {
    encode gzip zstd

    # Header Keamanan (Hardening MJ-162)
    header {
        -Server
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        Permissions-Policy "camera=(), microphone=(), geolocation=()"
    }

    # Penerusan request API ke Production API Gateway (Port 5000)
    handle /api/* {
        reverse_proxy mojiji_gateway_server_production:5000
    }

    # Penyajian berkas statis frontend Next.js ekspor produksi (/srv/production)
    handle {
        root * /srv/production
        file_server
    }

    # Halaman 404 kustom Next.js dengan status HTTP 404 asli (non-API)
    handle_errors {
        @not_found {
            expression {http.error.status_code} == 404
            not path /api/*
        }
        handle @not_found {
            root * /srv/production
            rewrite * /404.html
            file_server
        }
    }
}
```

---

## 4. Persistensi Sertifikat SSL & Volume `caddy_data`

> [!CAUTION]
> **PERINGATAN KRITIS DEVOPS:**  
> Kontainer Caddy memanfaatkan volume bernama **`caddy_data`** untuk menyimpan sertifikat SSL dan kunci privat kriptografi Let's Encrypt.
>
> **DILARANG KERAS MENGHAPUS VOLUME `caddy_data`!**  
> Jika volume ini dihapus secara berkala, Caddy akan meminta sertifikat baru setiap kali *boot*. Otoritas Let's Encrypt menerapkan batas ketat (*Rate Limit* maksimal 5 sertifikat duplikat per minggu). Melewati batas ini akan menyebabkan domain gagal memperoleh HTTPS dan terkunci selama 7 hari penuh!

Pemetaan volume pada `infra/compose/docker-compose.server.yml`:
```yaml
services:
  caddy:
    image: caddy:2-alpine
    container_name: mojiji_caddy_server_${APP_ENV}
    restart: unless-stopped
    mem_limit: 64m
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ../caddy/Caddyfile:/etc/caddy/Caddyfile
      - ../../frontend-build:/srv
      - caddy_data:/data
      - caddy_config:/config

volumes:
  caddy_data:
  caddy_config:
```

---

## 5. Validasi & Pengujian Sertifikat TLS

Verifikasi keberhasilan penerbitan sertifikat SSL melalui terminal:

```bash
# Uji header HTTPS domain staging
curl -I https://staging.mojiji.web.id/api/health
```

**Bukti Respons Valid (Pasca-Hardening `MJ-162`):**
```text
HTTP/1.1 200 OK
Alt-Svc: h3=":443"; ma=2592000
Permissions-Policy: camera=(), microphone=(), geolocation=()
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
```
* Header fingerprint `Server` dihapus secara eksplisit (`-Server`).
* Pengalihan otomatis HTTP (Port 80) ke HTTPS (Port 443) dan dukungan HTTP/3 bekerja transparan di kedua domain.

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-054** (Minggu 5) dan pembaruan hardening **MJ-162** (Minggu 11).*
