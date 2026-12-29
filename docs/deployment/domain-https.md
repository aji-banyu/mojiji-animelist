---
title: "Konfigurasi Domain, Caddy & HTTPS Otomatis"
sidebar_label: "Domain, Caddy & HTTPS"
sidebar_position: 7
description: "Konfigurasi DNS A/CNAME mojiji.web.id, SNI ingress NAT VPS, Caddyfile dual-ingress dengan header keamanan, persistensi volume caddy_data, dan pemulihan TLS."
tags: [infrastruktur, devops, caddy, dns, ssl, domain, https, reverse-proxy, shared-hosting]
---

# Konfigurasi Domain, Caddy & HTTPS Otomatis

Dokumen ini mencatat konfigurasi domain publik, integrasi DNS Management, mekanisme *SNI Edge Ingress* pada peladen NAT VPS Xeon Shared, arsitektur *Reverse Proxy* berbasis Caddy, serta otomatisasi sertifikat SSL/TLS menggunakan Let's Encrypt / ZeroSSL untuk proyek **Mojiji AnimeList**.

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
        GATEWAY_PRD["mojiji_gateway_server_production (:5000)"]
        STATIC_PRD["File Statis Production (/srv/production)"]
        GATEWAY_STG["mojiji_gateway_server_staging (:4000)"]
        STATIC_STG["File Statis Staging (/srv)"]
    end

    WebUser -->|"HTTPS mojiji.web.id"| EDGE_ROUTER
    ApiUser -->|"HTTPS mojiji.web.id/api/*"| EDGE_ROUTER
    EDGE_ROUTER -->|"Teruskan Traffic Domain ke VPS"| TLS
    
    WebUser -.->|"Akses Langsung http://31.59.119.246"| IP_BLOCK
    
    TLS --> GZIP --> ROUTER
    ROUTER -->|"Production /api/*"| GATEWAY_PRD
    ROUTER -->|"Production /*"| STATIC_PRD
    ROUTER -->|"Staging /api/*"| GATEWAY_STG
    ROUTER -->|"Staging /*"| STATIC_STG

    style PROVIDER_EDGE fill:#fff3cd,stroke:#ffc107,color:#856404
    style CADDY_EDGE fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
```

---

## 2. Pendaftaran Domain `.web.id` & Konfigurasi DNS

Proyek Mojiji menggunakan domain lokal Indonesia tingkat dua (**`.web.id`**), yaitu **`mojiji.web.id`**, yang terdaftar di bawah regulasi PANDI (*Pengelola Nama Domain Internet Indonesia*).

### A. Konfigurasi DNS Record (DomaiNesia DNS Management)
Dua A-Record diarahkan ke IP Publik VPS (`31.59.119.246`) untuk aplikasi Staging & Production, sedangkan subdomain dokumentasi diarahkan via CNAME ke GitHub Pages (0 beban VPS):

| Host / Subdomain | Tipe Record | Alamat Tujuan | TTL | Peruntukan Lingkungan |
| :--- | :---: | :---: | :---: | :--- |
| **`@` (Root Domain)** | `A` | `31.59.119.246` | 3600 | Domain Utama Production (`mojiji.web.id`) |
| **`staging`** | `A` | `31.59.119.246` | 3600 | Lingkungan Staging (`staging.mojiji.web.id`) |
| **`docs`** | `CNAME` | `aji-banyu.github.io` | 3600 | Portal Dokumentasi Docusaurus (`docs.mojiji.web.id`, GitHub Pages + SSL otomatis) |

:::note[Strategi Single-Origin Path Routing]
Pada perancangan awal sempat dipertimbangkan subdomain terpisah `api.mojiji.web.id`. Namun, untuk mengeliminasi kendala **CORS (*Cross-Origin Resource Sharing*)** serta pembatasan pemblokiran *Third-Party Cookies* pada peramban modern (Safari, Chrome), tim memutuskan strategi **Single-Origin Path-Based Routing**: `/api/*` diteruskan ke API Gateway pada domain yang sama.
:::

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

    # Header Keamanan HTTP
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

    # Header Keamanan HTTP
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

:::danger[Peringatan Kritis Volume caddy_data]
Kontainer Caddy memanfaatkan volume bernama **`caddy_data`** untuk menyimpan sertifikat SSL dan kunci privat kriptografi Let's Encrypt.

**DILARANG KERAS MENGHAPUS VOLUME `caddy_data`!**  
Jika volume ini dihapus secara berkala, Caddy akan meminta sertifikat baru setiap kali *boot*. Otoritas Let's Encrypt menerapkan batas ketat (*Rate Limit* maksimal 5 sertifikat duplikat per minggu). Melewati batas ini akan menyebabkan domain gagal memperoleh HTTPS dan terkunci selama 7 hari penuh.
:::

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
      - ../caddy:/etc/caddy:ro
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
# Uji header HTTPS domain production
curl -I https://mojiji.web.id/api/health
```

**Bukti Respons Valid (Pasca-Hardening Header Keamanan):**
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

## 6. Verifikasi Produksi, Persistensi Volume & Prosedur Bila Sertifikat Gagal

### A. Hasil Verifikasi Live DNS, Sertifikat TLS & Perangkat
| Domain | DNS Record | Protokol & Issuer | Masa Berlaku Sertifikat | Sisa Masa Berlaku | Uji Perangkat & Endpoint |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **`mojiji.web.id`** *(Production)* | `A -> 31.59.119.246` | `TLSv1.3`, **Let's Encrypt (`YE1`)** *(Authorized: `true`)* | `Oct 28 04:41:20 2026 GMT` s.d. **`Jan 26 04:41:19 2027 GMT`** | ~37 hari *(verif 20 Des)* | Desktop (`200 OK` `/api/health`, HSTS, HTTP/3) & **Mobile/HP: Valid aman** |
| **`staging.mojiji.web.id`** *(Staging)* | `A -> 31.59.119.246` | `TLSv1.3`, **Let's Encrypt (`YE2`)** *(Authorized: `true`)* | `Oct 30 09:08:01 2026 GMT` s.d. **`Jan 28 09:08:00 2027 GMT`** | ~39 hari *(verif 20 Des)* | Desktop (`200 OK` `/api/health`, HSTS, HTTP/3) & **Mobile/HP: Valid aman** |
| **`docs.mojiji.web.id`** *(Portal Docs)* | `CNAME -> aji-banyu.github.io` | `TLSv1.3`, **GitHub Pages Auto-SSL** *(Enforce HTTPS)* | Dikelola otomatis oleh GitHub Pages | Auto-renew | Verifikasi 29 Des 2026 (`7/7` rute Docusaurus `200 OK`, 0 beban VPS) |

* **Mekanisme Perpanjangan Otomatis:** Caddy memperbarui sertifikat ACME secara otomatis di latar belakang ketika sisa masa berlaku mendekati 1/3 masa aktif (< 30 hari sebelum kedaluwarsa), tanpa downtime maupun intervensi manual.

### B. Bukti Verifikasi Volume `caddy_data` di VPS (`mojiji-1966`)
Pemeriksaan langsung pada host VPS mengonfirmasi volume penyimpanan sertifikat tetap utuh dan terpasang ke `/data`:
* **Volume Docker Aktif (`docker volume ls | grep caddy`):** `compose_caddy_config` dan **`compose_caddy_data`**.
* **Mount Kontainer (`mojiji_caddy_server_staging`):** `compose_caddy_data` ter-mount ke `/data`, `compose_caddy_config` ke `/config`, `/home/aji/mojiji-staging/frontend-build` ke `/srv`, dan `/home/aji/mojiji-staging/infra/caddy` ke `/etc/caddy`.
* **Direktori Sertifikat ACME (`/data/caddy/certificates/acme-v02.api.letsencrypt.org-directory/`):** `mojiji.web.id` dan `staging.mojiji.web.id` tersimpan aktif.

### C. Prosedur Penanganan Bila Sertifikat Gagal Terbit / Gagal Diperbarui
Jika suatu saat HTTPS menampilkan peringatan sertifikat atau Caddy gagal memperbarui ACME:

1. **Periksa log ACME/TLS pada kontainer Caddy (`ssh mojiji`):**
   ```bash
   docker logs --tail 100 mojiji_caddy_server_staging | grep -i -E "acme|tls|cert|error|obtain|renew"
   ```
2. **Verifikasi DNS & panel NAT VPS:**
   * Pastikan DNS `A` Record untuk `mojiji.web.id` dan `staging.mojiji.web.id` masih mengarah ke `31.59.119.246`.
   * Pastikan domain terdaftar aktif pada panel **Domain & Website (port 80/443)** di penyedia NAT VPS dan port `80`/`443` terbuka di `ufw status` (dibutuhkan untuk tantangan HTTP-01 / TLS-ALPN-01 Let's Encrypt).
3. **Pastikan volume `compose_caddy_data` tidak terhapus:**
   * **Jangan pernah** menjalankan `docker compose down -v` atau `docker volume rm compose_caddy_data`.
   * Jika terkena *rate limit* Let's Encrypt akibat permintaan duplikat berulang, tunggu jendela rate limit (atau biarkan Caddy otomatis memakai CA cadangan ZeroSSL yang sudah terintegrasi di Caddy v2) tanpa menghapus `/data`.
4. **Muat ulang atau restart Caddy dengan aman (tanpa menghapus volume):**
   ```bash
   docker exec mojiji_caddy_server_staging caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   docker restart mojiji_caddy_server_staging
   ```
5. **Validasi ulang dari luar VPS:** cek kembali HTTP status `200`, header `Strict-Transport-Security`, tanggal `Valid To`, dan akses langsung dari browser desktop serta HP.

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
