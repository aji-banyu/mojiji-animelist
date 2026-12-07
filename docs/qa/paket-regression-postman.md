---
title: "Paket Regression Postman Otomatis (MVP + Sprint 2)"
sidebar_position: 8
tags: [qa, postman, newman, regression, ci-cd, automation]
---

# Paket Regression Postman yang Dapat Dijalankan Ulang

> **Tiket:** `MJ-125` — Paket regression Postman yang bisa dijalankan ulang  
> **Minggu:** 9 (Sprint 2) | **Role:** QA (Nadia)  
> **Koleksi Resmi:** `tests/api/mojiji.postman_collection.json`  
> **Environment:**
> - Lokal: `tests/api/local.postman_environment.json` (`http://localhost:4000`)
> - Staging: `tests/api/staging.postman_environment.json` (`https://staging.mojiji.web.id`)
> - Production: `tests/api/production.postman_environment.json` (`https://mojiji.web.id`)  
> **Tanggal:** 7 Desember 2026  

---

## 1. Tujuan dan Cara Kerja Paket Regression

Paket ini menggabungkan seluruh skenario pengujian API **MVP** dan **Sprint 2** dalam satu koleksi Postman berurutan (`tests/api/mojiji.postman_collection.json`) agar dapat dijalankan berulang kali (*repeatable*) dengan sekali klik di Postman Runner maupun otomatis via **Newman CLI**.

```mermaid
flowchart LR
    Pre["Pre-request Script<br/>Buat Akun Dummy Unik"] --> Health["01. Health Check"]
    Health --> Auth["02. Auth & Profile<br/>(Register, Negative, Login, /me)"]
    Auth --> Catalog["03. Catalog & Cache<br/>(Search, Detail, X-Cache, 400/404)"]
    Catalog --> Tracker["04. Tracker<br/>(Create, Filter, +1, Status, Isolasi 404)"]
    Tracker --> Sprint2["05. Sprint 2 Comments<br/>(Valid 201, Kosong 400, >500 400)"]
    Sprint2 --> Cleanup["99. Cleanup & Teardown<br/>(Delete Tracker, Logout, Cek 401, Reset Vars)"]
```

### Mekanisme Data Uji & Cleanup Otomatis
1. **Setup Data Uji Otomatis (`Pre-request Script`):**
   - Pada awal eksekusi, skrip koleksi otomatis membuat variabel dummy unik (`qa_reg_<timestamp>` dan `qa.reg.<runId>@example.com`) beserta kata sandi sementara di `collectionVariables`, sehingga tidak menimbulkan bentrok `409 Conflict` bila dijalankan berulang kali dan tidak menyimpan kredensial asli di repositori.
2. **Pembersihan Otomatis (`99. Cleanup & Teardown`):**
   - Menghapus item tracker uji (`DELETE /api/tracker/{{trackerId}}` $\rightarrow$ `204`).
   - Mengakhiri sesi cookie (`POST /api/auth/logout` $\rightarrow$ `200`).
   - Memverifikasi akses tanpa sesi ditolak (`GET /api/tracker` $\rightarrow$ `401`).
   - Menghapus seluruh variabel sementara (`pm.collectionVariables.unset(...)`) agar eksekusi berikutnya dimulai dari keadaan bersih.

> [!IMPORTANT]
> **Aturan Production:** Saat menjalankan terhadap `production.postman_environment.json`, isi `demoEmail` dan `demoPassword` menggunakan **akun demo resmi** secara lokal di Postman/Newman (`--env-var`) tanpa me-commit kredensial ke GitHub.

---

## 2. Daftar Skenario di Dalam Koleksi (`23 Request`)

| Urutan Folder | Request & Skenario | Expected HTTP Status | Keterangan |
|---|---|---|---|
| **01. Health Check** | `GET /api/health` | `200` | Verifikasi API Gateway aktif |
| **02. Auth & Security** | `POST /api/auth/register` (Dummy unik) | `201` | Cek `password_hash` tidak bocor |
| **02. Auth & Security** | `POST /api/auth/register` (Email duplikat) | `409` | Validasi negatif `CONFLICT` |
| **02. Auth & Security** | `POST /api/auth/login` (Password salah) | `401` | Validasi negatif `UNAUTHORIZED` |
| **02. Auth & Security** | `POST /api/auth/login` (Kredensial valid) | `200` | Verifikasi `Set-Cookie` memiliki `HttpOnly` |
| **02. Auth & Security** | `GET /api/users/me` | `200` | Cek `username`, `email`, `createdAt` (US-010) |
| **03. Catalog & Cache** | `GET /api/catalog/search?type=anime&q=Naruto` | `200` | Verifikasi hasil array pencarian |
| **03. Catalog & Cache** | `GET /api/catalog/search?type=anime&q=zzzxxyyqq123456` | `200` | Verifikasi array kosong `[]` |
| **03. Catalog & Cache** | `GET /api/catalog/anime/20` (Req 1) | `200` | Detail judul valid |
| **03. Catalog & Cache** | `GET /api/catalog/anime/20` (Req 2) | `200` | Jika `X-Cache: HIT`, latensi wajib `< 300 ms` |
| **03. Catalog & Cache** | `GET /api/catalog/anime/0` | `400` | Validasi input ID invalid |
| **03. Catalog & Cache** | `GET /api/catalog/anime/999999999` | `404` | Validasi `NOT_FOUND` (BUG-002 fix) |
| **04. Tracker** | `POST /api/tracker` (ID 20, `watching`) | `201` | Simpan `trackerId` otomatis |
| **04. Tracker** | `GET /api/tracker?status=watching` | `200` | Pastikan `trackerId` muncul di daftar |
| **04. Tracker** | `POST /api/tracker/{{trackerId}}/increment` | `200` | Progres bertambah menjadi `2` |
| **04. Tracker** | `PATCH /api/tracker/{{trackerId}}/status` | `200` | Status berubah ke `completed` |
| **04. Tracker** | `GET /api/tracker/00000000-0000-0000-0000-000000000000` | `404` | Isolasi kepemilikan data antar-pengguna |
| **05. Sprint 2 - Comments** | `POST /api/comments/anime/20` (Komentar valid) | `201` | Cek fitur komentar US-005 |
| **05. Sprint 2 - Comments** | `POST /api/comments/anime/20` (Spasi kosong) | `400` | Validasi `VALIDATION_ERROR` |
| **05. Sprint 2 - Comments** | `POST /api/comments/anime/20` (501 karakter) | `400` | Validasi batas maksimal 500 karakter |
| **99. Cleanup & Teardown** | `DELETE /api/tracker/{{trackerId}}` | `204` | Hapus item tracker uji |
| **99. Cleanup & Teardown** | `POST /api/auth/logout` | `200` | Bersihkan cookie sesi |
| **99. Cleanup & Teardown** | `GET /api/tracker` (Tanpa sesi) | `401` | Pastikan sesi berakhir & reset variabel |

> [!NOTE]
> File koleksi lama `tests/api/MOJIJI-MVP.postman_collection.json` dan `tests/api/MOJIJI-local.postman_environment.json` tetap dipertahankan sementara agar pipeline `.github/workflows/ci.yml` (`Health Check`) tidak terganggu hingga integrasi penuh pada tiket DevOps `MJ-146`.

---

## 3. Cara Menjalankan (Postman & Newman CLI)

### A. Menjalankan via Newman CLI (Terminal / CI)

1. **Terhadap Staging:**
   ```bash
   npx newman run tests/api/mojiji.postman_collection.json \
     -e tests/api/staging.postman_environment.json
   ```

2. **Terhadap Lokal (Docker Compose Dev):**
   ```bash
   npx newman run tests/api/mojiji.postman_collection.json \
     -e tests/api/local.postman_environment.json
   ```

3. **Menyimpan Laporan HTML (`newman-reporter-htmlextra`):**
   ```bash
   npx newman run tests/api/mojiji.postman_collection.json \
     -e tests/api/staging.postman_environment.json \
     -r cli,htmlextra \
     --reporter-htmlextra-export test-reports/mojiji-regression-report.html
   ```

4. **Menjalankan Hanya Folder Tertentu (misal `01. Health Check`):**
   ```bash
   npx newman run tests/api/mojiji.postman_collection.json \
     --folder "01. Health Check" \
     -e tests/api/local.postman_environment.json
   ```

### B. Menjalankan Sekali Klik di Postman Desktop
1. Buka Postman $\rightarrow$ **Import** file `tests/api/mojiji.postman_collection.json` dan `tests/api/staging.postman_environment.json` (atau `local`).
2. Pilih environment di pojok kanan atas.
3. Klik kanan pada koleksi **MOJIJI Regression Suite (MVP + Sprint 2)** $\rightarrow$ **Run collection**.
4. Pastikan opsi **Save responses** dicentang bila ingin menyimpan bukti eksekusi, lalu klik tombol **Run MOJIJI Regression Suite**.

---

## 4. Handoff ke DevOps (`MJ-146`)
Paket regression ini siap digunakan oleh DevOps (Aji) pada tiket Minggu 10 (`MJ-146` — *CI menjalankan paket Postman dan menyimpan laporan*) setelah `interaction-service` dan database uji tersedia di pipeline runner `ci.yml`.
