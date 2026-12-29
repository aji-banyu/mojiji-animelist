---
title: "Laporan Audit Keamanan Konfigurasi & Dependensi"
sidebar_label: "Audit Keamanan"
sidebar_position: 17
description: "Hasil audit keamanan repositori Git, cookie HttpOnly/Secure, CORS, hardening Caddy HTTPS, host VPS (SSH/UFW), dan perbaikan npm audit seluruh paket."
tags: [infrastruktur, devops, security, audit, npm-audit, caddy, ssh, ufw, cors, cookie]
---

# Laporan Audit Keamanan Konfigurasi & Dependensi

Dokumen ini memuat hasil **Audit Keamanan Konfigurasi Sistem** secara menyeluruh pada repositori Git, pipeline CI/CD, Caddy Reverse Proxy (HTTPS), mekanisme Cookie & CORS, host VPS (`.env`, SSH, UFW, port), serta pemindaian kerentanan paket (`npm audit`) pada seluruh 7 paket Node.js di proyek **Mojiji AnimeList**.

---

## 1. Ringkasan Eksekutif & Matriks Status Audit

Audit dilaksanakan pada **9 Desember 2026** terhadap cabang `develop` dan peladen live VPS (`31.59.119.246`, NAT SSH `21185`).

```mermaid
flowchart TD
    A["Audit Keamanan Menyeluruh"] --> B["1. Repositori & Riwayat Git"]
    A --> C["2. Aplikasi: Cookie, CORS & Anti-Spoofing"]
    A --> D["3. HTTPS & Header Keamanan Caddy"]
    A --> E["4. Host VPS: .env, SSH & Firewall UFW"]
    A --> F["5. Dependensi 7 Paket (npm audit)"]

    B --> B1["0 Secret Aktif di Repo (Lulus)"]
    C --> C1["HttpOnly + Secure + Same-Origin (Lulus)"]
    D --> D1["Hardening -Server, HSTS Staging, Permissions-Policy (Diperbaiki)"]
    E --> E1[".env chmod 600 & Port 22/80/443 + UFW 20125 Dihapus & PermitRootLogin no (Terverifikasi)"]
    F --> F1["6/6 Backend: 0 Vuln | Web: 17 -> 2 Build-Time Only (0 Critical)"]
```

| Domain Audit | Status Awal | Tindakan / Perbaikan | Status Akhir |
| :--- | :---: | :--- | :---: |
| **Secret di Repo & File `.env`/`.key`** | Aman | 0 secret aktif, 0 file `.env`/`.pem`/`.key` pernah ter-commit | **Lulus** |
| **Riwayat Commit Lama (`git log`)** | Catatan Historis | Fallback lama `mojiji-internal-key-prod` sudah dihapus di PR `#348`; `PROD_INTERNAL_KEY` diwajibkan memakai kunci acak baru | **Termitigasi** |
| **Cookie Sesi (`user-service`)** | Aman | `httpOnly: true`, `secure: true` (Staging/Prod), `sameSite: "lax"`, `maxAge: 7d` | **Lulus** |
| **CORS & Anti-Spoofing (`api-gateway`)** | Aman | Same-origin di Staging/Prod (tanpa wildcard `*`), `x-powered-by` nonaktif, sanitasi `x-user-*` & `x-internal-key` | **Lulus** |
| **HTTPS & Header Caddy (`Caddyfile`)** | Perlu Hardening | Ditambahkan `-Server`, `Permissions-Policy`, dan `Strict-Transport-Security` di Staging & Production | **Diperbaiki** |
| **Izin Berkas `.env` di VPS** | Aman | `/home/aji/mojiji-staging/.env` & `/home/aji/mojiji-production/.env` keduanya `-rw-------` (`chmod 600`) | **Lulus** |
| **Port Listening Host VPS (`ss -tulpn`)** | Aman | Hanya port `22`, `80`, `443` yang terbuka ke publik (0 port DB/Redis/microservice terekspos) | **Lulus** |
| **Firewall UFW & SSH Daemon VPS** | Temuan VPS | Aturan UFW `20125/tcp` dihapus (`22/80/443` saja), SSH key `aji-mojiji-vps` dipasang + `PermitRootLogin no` & `MaxAuthTries 3` via `00-0-mojiji-hardening.conf` (`PasswordAuthentication yes` sementara hingga kunci perangkat pribadi terdaftar) | **Diperbaiki & Terverifikasi** |
| **Audit Dependensi (`npm audit`)** | 24 Kerentanan (2 Critical) | Dijalankan `npm audit fix` + patch `next@15.5.29`: seluruh 6 backend **0 vuln**, `apps/web` turun dari 17 → **2 build-time only (0 Critical)** | **Diperbaiki** |

---

## 2. Audit Repositori & Manajemen Rahasia (*Secret Hygiene*)

### Metode Pemindaian
1. Pemeriksaan riwayat file sensitif: `git log --all --full-history --stat -- "**/.env" ".env" "*.pem" "*.key"`.
2. Pemindaian pola kredensial di seluruh *working tree* kode (`BEGIN PRIVATE KEY`, string koneksi `pooler.supabase.com`, `upstash.io`, kunci VAPID, fallback kunci internal).

### Hasil Temuan
* **Berkas `.env`, `.pem`, `.key`:** **0 temuan** di seluruh riwayat commit. Seluruh berkas `.env` terlindungi di `.gitignore`.
* **Working Tree Aktif:** **0 secret** terdeteksi di seluruh kode sumber, Dockerfile, Compose, maupun workflow GitHub Actions.
* **Catatan Riwayat Commit Lama:** String fallback placeholder `mojiji-internal-key-prod` sempat muncul pada commit lama (`b9e3641` dan `a52ce32`), namun **telah dihapus permanen** pada PR `#348`. Sebagai mitigasi *defense-in-depth*, nilai `PROD_INTERNAL_KEY` di GitHub Secrets dipastikan menggunakan string acak kriptografis 32+ byte yang berbeda dari nilai fallback lama tersebut.

---

## 3. Audit Keamanan Aplikasi: Cookie, CORS & Anti-Spoofing

### A. Keamanan Cookie Sesi (`services/user-service/src/controllers/authController.js`)
* **`httpOnly: true`:** Melindungi token JWT sesi dari pencurian berbasis JavaScript (*Cross-Site Scripting / XSS*).
* **`secure: isProduction`:** Otomatis bernilai `true` ketika `APP_ENV` adalah `staging` atau `production`, sehingga cookie hanya dikirim melalui kanal terenkripsi HTTPS.
* **`sameSite: "lax"`:** Melindungi dari serangan *Cross-Site Request Forgery (CSRF)* pada request lintas situs.
* **Logout Aman:** `res.clearCookie` menerapkan parameter identik (`httpOnly`, `secure`, `sameSite`, `path: "/"`).

### B. Konfigurasi CORS & Anti-Spoofing (`services/api-gateway/src/index.js`)
* **Lingkungan Staging & Production:** Middleware CORS lintas-origin dinonaktifkan karena Frontend dan Backend API disajikan pada origin yang sama melalui Caddy Reverse Proxy (*strict same-origin*).
* **Lingkungan Lokal (`dev`):** Hanya mengizinkan daftar eksplisit `["http://localhost:3000", "http://127.0.0.1:3000"]` dengan `credentials: true` (tidak pernah memakai wildcard `origin: "*"`).
* **Anti-Spoofing Header:** `sanitizeHeaders` menghapus seluruh header identitas eksternal (`x-user-id`, `x-user-name`, `x-user-email`, `x-internal-key`) sebelum diteruskan ke microservice internal, dan seluruh 6 service menonaktifkan `x-powered-by`.

---

## 4. Audit HTTPS & Hardening Caddy Reverse Proxy

### Hasil Verifikasi Live (`curl -sI`)
Kedua domain (`https://mojiji.web.id` dan `https://staging.mojiji.web.id`) aktif melayani HTTPS dengan sertifikat TLS valid serta dukungan HTTP/3 (`Alt-Svc: h3=":443"`).

### Temuan & Perbaikan pada `infra/caddy/Caddyfile`
Ditemukan 3 peluang peningkatan keamanan header respons yang telah langsung diterapkan:
1. **Menghapus Fingerprint Server (`-Server`):** Menghilangkan header `Server: Caddy` agar jenis web server tidak mudah diidentifikasi oleh pemindai otomatis.
2. **Menambahkan `Permissions-Policy`:** Membatasi akses API perangkat keras sensitif (`camera=(), microphone=(), geolocation=()`) tanpa memblokir izin notifikasi browser untuk fitur Web Push (`US-006`).
3. **Menyeragamkan HSTS di Staging:** Menambahkan `Strict-Transport-Security "max-age=31536000; includeSubDomains"` pada blok `staging.mojiji.web.id` agar sejajar dengan konfigurasi `mojiji.web.id`.

---

## 5. Audit Host Peladen VPS (`.env`, SSH, Firewall UFW & Port)

### Hasil Pemeriksaan Langsung pada Host VPS (`mojiji #1966`)
1. **Izin Berkas `.env` (`ls -la`):**
   * `/home/aji/mojiji-staging/.env` → `-rw-------` (**`chmod 600`, Lulus**)
   * `/home/aji/mojiji-production/.env` → `-rw-------` (**`chmod 600`, Lulus**)
2. **Port Terbuka (`ss -tulpn | grep LISTEN`):**
   * Hanya `0.0.0.0:22` (SSH internal penerima NAT `21185`), `0.0.0.0:80`, dan `0.0.0.0:443` yang terbuka ke jaringan luar. Tidak ada port internal microservice (`4000–4005`, `5000–5005`) atau database yang terekspos.
3. **Hardening Host VPS & Verifikasi Terakhir (9 Desember 2026):**
   * **Pembersihan UFW (Terverifikasi):** Aturan port lama `20125/tcp` telah dihapus. Output `sudo ufw status numbered` kini bersih hanya mengizinkan **`22/tcp`**, **`80/tcp`**, dan **`443/tcp`** (IPv4 & IPv6).
   * **Penambahan SSH Key Klien & Hardening SSH Daemon (Terverifikasi):** Kunci publik baru `aji-mojiji-vps` (`Ed25519`) telah ditambahkan berdampingan dengan kunci GitHub Actions di `~/.ssh/authorized_keys` (`chmod 600`) dan teruji login tanpa password VPS. Konfigurasi `/etc/ssh/sshd_config.d/00-0-mojiji-hardening.conf` (mendahului `00-vpsmurah.conf` dari provider) telah dimuat dan diverifikasi melalui `sudo sshd -T`:
     * `permitrootlogin no` (login langsung `root` via SSH dimatikan)
     * `pubkeyauthentication yes`
     * `maxauthtries 3`
     * `x11forwarding no`
   * **Catatan Bertahap (`PasswordAuthentication yes`):** Otentikasi password untuk user non-root `aji` dipertahankan sementara agar akses administratif dari perangkat lain tetap memungkinkan hingga kunci SSH dari perangkat pribadi Aji didaftarkan dan `PasswordAuthentication no` dapat dikunci penuh.

---

## 6. Audit Kerentanan Dependensi (`npm audit --omit=dev`)

Pemindaian dijalankan di seluruh 7 paket monorepo sebelum dan sesudah perbaikan non-breaking (`npm audit fix` serta pembaruan patch `next` & `eslint-config-next` dari `15.5.27` ke `15.5.29`):

| Paket | Sebelum Perbaikan | Tindakan Perbaikan | Sesudah Perbaikan | Status Pengujian |
| :--- | :--- | :--- | :---: | :---: |
| `services/api-gateway` | 3 vuln (2 High: `body-parser`, `http-proxy-middleware`; 1 Moderate: `qs`) | `npm audit fix` | **0 vuln** | 6/6 unit test PASS |
| `services/user-service` | 2 vuln (1 High: `body-parser`; 1 Moderate: `qs`) | `npm audit fix` | **0 vuln** | 6/6 unit test PASS |
| `services/catalog-service` | 0 vuln | Tidak diperlukan | **0 vuln** | 4/4 unit test PASS |
| `services/tracker-service` | 2 vuln (1 High: `body-parser`; 1 Moderate: `qs`) | `npm audit fix` | **0 vuln** | 8/8 unit test PASS |
| `services/interaction-service` | 0 vuln | Tidak diperlukan | **0 vuln** | 18/18 unit test PASS |
| `services/notification-service` | 0 vuln | Tidak diperlukan | **0 vuln** | 13/13 unit test PASS |
| `apps/web` | 17 vuln (**2 Critical**: `next`, `cross-spawn`; 7 High; 8 Moderate) | `npm audit fix` + patch `next@15.5.29` | **2 vuln (0 Critical, 1 High, 1 Moderate, build-time only)** | `eslint` PASS & `next build` (13/13 static pages) PASS |

### Analisis Risiko Sisa pada `apps/web` (*Accepted Build-Time Risk*)
Dua kerentanan tersisa pada `apps/web` berasal dari dependensi bersarang `postcss <=8.5.22` di dalam `next@15.5.29`:
* **Penilaian Dampak Aktual (Sangat Rendah / Non-Eksploitable di Runtime):** `apps/web` dikompilasi menjadi berkas HTML/CSS/JS statis (*static export* `output: "export"`) di runner GitHub Actions dan disajikan oleh Caddy. `postcss` **tidak pernah berjalan di server produksi (VPS)** maupun memproses CSS yang berasal dari input pengguna.
* **Alasan Tidak Memaksa `--force`:** Pembaruan paksa (`npm audit fix --force`) akan menaikkan Next.js ke versi mayor `16.5.1` (*breaking change*) yang berisiko mengganggu stabilitas antarmuka menjelang *Release Candidate* Sprint 2.
* **Tindak Lanjut:** Dicatat sebagai item peningkatan dependensi pasca-rilis (*major upgrade* Next.js 16 bersama tim Frontend).

:::info[Penguatan Keamanan Lanjutan pada Rilis Final (v1.2.0)]
Pasca audit awal, sistem diperkuat kembali dengan pencabutan token JWT di Upstash Redis saat logout (aktif di Production pada rilis `v1.2.0` / `PR #506`) serta audit akhir pemindaian rahasia atas seluruh 409 berkas Git (`0` secret leak, tercatat pada [`audit-akhir-repo-board.md`](audit-akhir-repo-board.md)).
:::

---
*Dikelola oleh Tim DevOps Mojiji AnimeList.*
