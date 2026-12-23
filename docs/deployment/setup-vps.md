---
title: "Setup, Hardening & Keamanan Peladen VPS (MJ-053)"
sidebar_position: 3
tags: [infrastruktur, devops, vps, security, ufw, ssh, swap, docker, shared-hosting]
---

# Setup, Hardening & Keamanan Peladen VPS (MJ-053)

Dokumen ini memuat prosedur resmi penyusunan peladen (*server provisioning*), penguatan keamanan (*server hardening*), alokasi memori virtual (*swap*), konfigurasi Docker Engine, serta adaptasi arsitektur jaringan pada peladen **NAT VPS Xeon Shared (Ubuntu 24.04 LTS)** untuk proyek **Mojiji AnimeList** sesuai tiket **MJ-053**.

---

## 1. Topologi Keamanan Jaringan & Arsitektur NAT Shared Hosting

Peladen VPS Mojiji beroperasi di atas infrastruktur **Xeon Shared (NAT VPS)** dengan satu alamat IPv4 publik bersama (*Shared Public IP*) yang dikelola melalui router edge provider di data center Jakarta:

```mermaid
flowchart TD
    subgraph PUBLIC_INTERNET ["Jaringan Publik / Internet"]
        User["Pengguna Web (HTTPS / Domain FQDN)"]
        Hacker["Pemindai Port / Serangan Brute Force"]
        DevOps["Aji (DevOps Engineer via SSH)"]
    end

    subgraph PROVIDER_EDGE ["Lapisan 1: Router Edge Provider (Shared IP: 31.59.119.246)"]
        direction TB
        SNI_ROUTER{"SNI Domain Router (Port 80/443)"}
        NAT_FORWARD{"NAT Port Forwarding (Port 21185)"}
        BLOCKED_PORTS["Port DIBLOKIR Provider:\n• SMTP 25, 465, 587\n• Raw IP 80/443\n• FTP 21, cPanel 2082-2096\n• ICMP ping"]
    end

    subgraph VPS_HOST ["Lapisan 2: Peladen Host VPS (Ubuntu 24.04 LTS - #1966)"]
        direction TB
        subgraph UFW ["Firewall UFW Host"]
            FW_SSH["Port 22 (SSH Internal) -> ALLOW"]
            FW_HTTP["Port 80 (HTTP) -> ALLOW"]
            FW_HTTPS["Port 443 (HTTPS) -> ALLOW"]
            FW_DROP["Port Internal Lain (4000-4005, 5000-5005) -> DROP"]
        end
        
        subgraph OS_HARDENING ["Hardening Sistem Operasi"]
            SSH_DAEMON["SSH: Key + Hardening (port 22 internal)\nRoot Login: DISABLED\nMaxAuthTries: 3"]
            USER_DEPLOY["User non-root: aji (sudoer)"]
            SWAP_SPACE["Swap 2 GB (vm.swappiness=10)"]
            DISK_NVME["Disk: 20 GB NVMe (Strict Log Retention)"]
        end
    end

    subgraph DOCKER_RUNTIME ["Lapisan 3: Runtime Kontainer Docker"]
        CADDY["Caddy Reverse Proxy (Port 80 & 443)"]
        INTERNAL_NET["Jaringan Docker: compose_default & mojiji_prod_internal"]
        SERVICES["6+6 Microservices Express.js & Dbmate\n(Tanpa Port Binding Publik)"]
    end

    User -->|Akses Domain: staging.mojiji.web.id / mojiji.web.id| SNI_ROUTER
    SNI_ROUTER -->|Teruskan Traffic Domain| FW_HTTP & FW_HTTPS --> CADDY
    
    DevOps -->|ssh -p 21185 aji@31.59.119.246| NAT_FORWARD
    NAT_FORWARD -->|Forward ke Port 22| FW_SSH --> SSH_DAEMON --> USER_DEPLOY
    
    Hacker -.->|Scan Raw IP 80/443 atau Port Tertutup| BLOCKED_PORTS
    CADDY --> INTERNAL_NET --> SERVICES

    style PROVIDER_EDGE fill:#fff3cd,stroke:#ffc107,color:#856404
    style VPS_HOST fill:#e8f4f8,stroke:#17a2b8,color:#0c5460
    style DOCKER_RUNTIME fill:#f8f9fa,stroke:#6c757d,color:#212529
```

---

## 2. Spesifikasi Teknis Peladen VPS Live

Berdasarkan data operasional aktual pada dashboard peladen `mojiji (#1966)`:

| Parameter | Spesifikasi Peladen | Keterangan Operasional |
| :--- | :--- | :--- |
| **Identitas Server** | `mojiji` (`#1966`) | Cluster Xeon Shared Indonesia (Jakarta) |
| **Sistem Operasi** | **Ubuntu 24.04 LTS (Noble Numbat)** | Linux x86_64, Kernel 6.8+ |
| **Processor (vCPU)** | **2 Cores vCPU** | Intel Xeon Shared Processor |
| **Memori Fisik (RAM)** | **2.048 MB (2 GB)** | Terdeteksi ~1.967 MB oleh kernel |
| **Memori Virtual (Swap)** | **2.048 MB (2 GB)** | Aktif pada `/swapfile` dengan `vm.swappiness=10` |
| **Penyimpanan Disk** | **20 GB NVMe Disk** | Partisi root SSD NVMe performa tinggi |
| **Alamat IP Publik** | **`31.59.119.246`** | Shared Public IPv4 bersama |
| **Port Akses SSH Publik** | **`21185`** | NAT Forwarding ke port 22 lokal di VPS |
| **Akses Web HTTP/HTTPS** | **Domain-Only (Port 80 & 443)** | Akses via Raw IP dinonaktifkan oleh provider |

---

## 3. Langkah Penyusunan & Hardening Peladen

### A. Pengguna Non-Root Administratif (`aji`)
Dilarang keras menjalankan kontainer atau alur CI/CD menggunakan akun `root`. Operasional server menggunakan akun non-root `aji` yang tergabung dalam grup `sudo` dan `docker`:
```bash
# 1. Membuat akun non-root (contoh inisialisasi awal)
sudo adduser aji

# 2. Menambahkan ke grup sudo dan docker
sudo usermod -aG sudo aji
sudo usermod -aG docker aji

# 3. Menyiapkan direktori kunci SSH terlindungi
sudo mkdir -p /home/aji/.ssh
sudo chmod 700 /home/aji/.ssh

# 4. Mendaftarkan Public Key (GitHub Actions & perangkat DevOps)
# Gunakan >> (append) agar kunci yang sudah ada tidak tertimpa
echo "<PUBLIC_KEY_ED25519>" >> /home/aji/.ssh/authorized_keys
sudo chmod 600 /home/aji/.ssh/authorized_keys
sudo chown -R aji:aji /home/aji/.ssh
```

### B. Penguncian Akses SSH Daemon (*SSH Hardening*)
> [!WARNING] Uji Koneksi Sebelum Reload SSH
> Sebelum memuat ulang SSH daemon, selalu validasi konfigurasi dengan `sudo sshd -t` dan uji koneksi di jendela terminal terpisah (`ssh mojiji` atau `ssh -p 21185 aji@31.59.119.246`) tanpa menutup sesi aktif.

Konfigurasi pada berkas `/etc/ssh/sshd_config.d/00-0-mojiji-hardening.conf` (penamaan awalan `00-0-` memastikan aturan ini dibaca mendahului konfigurasi bawaan provider `00-vpsmurah.conf` sesuai prinsip *first-match-wins* OpenSSH):
```ini
# Nonaktifkan login langsung root via SSH
PermitRootLogin no

# Aktifkan otentikasi kunci publik
PubkeyAuthentication yes

# Batasi percobaan otentikasi gagal per koneksi
MaxAuthTries 3

# Nonaktifkan X11 forwarding yang tidak diperlukan
X11Forwarding no

# Aktifkan baris di bawah setelah seluruh perangkat DevOps terdaftar di authorized_keys:
# PasswordAuthentication no
```

Validasi dan muat ulang konfigurasi SSH:
```bash
sudo sshd -t && sudo systemctl reload ssh
sudo sshd -T | grep -E "^(passwordauthentication|permitrootlogin|pubkeyauthentication|maxauthtries|port)"
```

---

## 4. Konfigurasi Firewall UFW pada Lingkungan NAT VPS

Meskipun router edge provider telah menyaring port publik, peladen host tetap wajib menjalankan UFW sebagai pertahanan lapis kedua (*defense-in-depth*):

```bash
# 1. Setel kebijakan default: tolak semua yang masuk, izinkan semua yang keluar
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 2. Izinkan port SSH internal (port 22 yang menerima forward dari port 21185)
sudo ufw allow 22/tcp comment 'SSH Internal NAT'

# 3. Izinkan port Web untuk trafik domain Caddy
sudo ufw allow 80/tcp comment 'Caddy HTTP'
sudo ufw allow 443/tcp comment 'Caddy HTTPS'

# 4. Aktifkan firewall
sudo ufw --force enable

# 5. Verifikasi status
sudo ufw status verbose
```

---

## 5. Alokasi Memori Virtual (Swap 2 GB)

Untuk mencegah sistem mengalami pembekuan (*freeze*) saat terjadi lonjakan proses sesaat pada RAM fisik 2 GB:

```bash
# 1. Alokasikan berkas swap 2 GB
sudo fallocate -l 2G /swapfile

# 2. Kunci izin berkas swap (hanya root yang dapat membaca)
sudo chmod 600 /swapfile

# 3. Format dan aktifkan partisi swap
sudo mkswap /swapfile
sudo swapon /swapfile

# 4. Daftarkan secara permanen di /etc/fstab
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 5. Optimasi kernel swappiness (prioritaskan RAM, swap hanya cadangan)
echo 'vm.swappiness=10' | sudo tee -a /etc/sysctl.conf
echo 'vm.vfs_cache_pressure=50' | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

---

## 6. Konfigurasi Docker Daemon & Rotasi Log (Disk 20 GB Protection)

Kapasitas penyimpanan server adalah **20 GB NVMe Disk**. Jika log kontainer Docker tidak dibatasi, berkas log JSON dapat membengkak hingga memenuhi seluruh disk dalam beberapa minggu.

Konfigurasikan `/etc/docker/daemon.json`:
```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  },
  "storage-driver": "overlay2"
}
```

Terapkan konfigurasi:
```bash
sudo systemctl restart docker
```

> [!CAUTION] Pemeliharaan Disk Rutin yang Aman (Tanpa Menghapus Volume)
> Untuk menghapus image lama dan build cache yang tidak terpakai tanpa membahayakan volume sertifikat SSL (`caddy_data`), jalankan perintah berikut secara berkala:
> ```bash
> docker image prune -af
> docker builder prune -af
> ```
> **Dilarang keras** menambahkan flag `--volumes` karena dapat menghapus volume `caddy_data` apabila kontainer Caddy sedang tidak berjalan.

---

## 7. Prosedur Akses Terminal Harian DevOps

Untuk masuk ke peladen VPS Mojiji, selalu gunakan port **`21185`** (atau alias shortcut `ssh mojiji` melalui `~/.ssh/config`):

```bash
# Opsi 1: Menggunakan alias SSH Key lokal (~/.ssh/config)
ssh mojiji

# Opsi 2: Menggunakan domain terdaftar
ssh -p 21185 aji@mojiji.web.id

# Opsi 3: Menggunakan IP Publik langsung
ssh -p 21185 aji@31.59.119.246
```

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket **MJ-053** (Minggu 4), pembaruan hardening **MJ-162** (Minggu 11), dan sinkronisasi **MJ-199** (Minggu 13).*
