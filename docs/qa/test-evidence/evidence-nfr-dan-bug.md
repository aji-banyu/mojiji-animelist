---
title: "Bukti Uji NFR, Retest & Penutupan Bug Akhir"
sidebar_position: 6
tags: [qa, test-evidence, nfr, bug-report, retest, security]
---

# Bukti Uji NFR dan Laporan Penutupan Bug Akhir (MJ-196)

> **Tiket:** `MJ-196` — Lengkapi Test Evidence akhir  
> **Cakupan:** Metrik NFR PRD Bab 19 + Rekap Seluruh Bug & Hasil Retest (`BUG-001` s.d. `OBS-PROD-01`)  
> **Tanggal Pembaruan:** 20 Desember 2026  

---

## 1. Bukti Pengukuran Non-Functional Requirements (NFR)

| Aspek NFR | Target PRD | Hasil Pengukuran Empiris | Sumber Bukti | Status |
|---|---|---|---|---|
| **Redis Cache HIT** | &lt; 300 ms | • Benchmark 20 Kata Kunci (`MJ-143`): rata-rata **`79.7 ms`** (`20/20` lulus).<br/>• Staging Final RC (`MJ-194`): Detail ID 20 = **`50.3 ms`**.<br/>• Production (`MJ-178`/`179`): Detail ID 20 = **`68.7–85.5 ms`**. | [`performa-cache.md`](../performa-cache.md), [`regression-final.md`](../regression-final.md), [`monitoring-bug-production.md`](../monitoring-bug-production.md) | **LULUS** |
| **Tenrai Rate Limit** | Maks `4 req/detik` | `tenraiClient.js` memakai `RateLimitedQueue(4)`; **0 error `429`** pada seluruh 50 request benchmark & regression. | [`performa-cache.md`](../performa-cache.md) | **LULUS** |
| **Kapasitas VPS & Kuota** | RAM &lt; 75% | VPS RAM **`39.91%`** (`785 / 1.967 MB`), Upstash **`0.08%`**, Supabase **`2.20%`**. | [`batas-hosting.md`](../../deployment/batas-hosting.md) | **LULUS** |
| **Keamanan & Transport** | HTTPS, `HttpOnly`, `bcrypt`, bebas `password_hash`, isolasi data | Seluruh rute Staging & Prod melalui HTTPS Caddy; cookie `HttpOnly` + `Secure`; `password_hash` absen; isolasi `404` terverifikasi; pencabutan JWT saat logout (`MJ-189`) terverifikasi **`401 UNAUTHORIZED`** di Staging. | [`evidence-us007-us002-auth.md`](evidence-us007-us002-auth.md), [`evidence-sprint2-fitur.md`](evidence-sprint2-fitur.md) | **LULUS** |

---

## 2. Rekap Laporan Bug & Status Retest Akhir (Sprint 1 – Minggu 13)

| ID | Sumber | Tingkat | Ringkasan Masalah | Perbaikan / PR | Hasil Retest Akhir | Status |
|---|---|---:|---|---|---|---|
| **BUG-001** | `MJ-087` | Tinggi (Blocker) | `user-service` offline mengembalikan `502 Bad Gateway` di Staging | Perbaikan Docker network & memori container (PR #256) | Login & Register aktif di Staging & Production (`201`/`200`) | **CLOSED** |
| **BUG-002** | `MJ-069`/`087` | Sedang | `GET /api/catalog/anime/999999999` mengembalikan `500` | Handler `NOT_FOUND` di `catalogController.js` (PR #198) | Mengembalikan **`404 NOT_FOUND`** di Staging & Production | **CLOSED** |
| **BUG-003** | Sprint 1 | Rendah | Tampilan navbar mobile & static font import turbopack | Penyesuaian CSS responsif & font (PR #258, #259) | Build statis `200 OK` & responsif HP/Desktop | **CLOSED** |
| **BUG-004** | `MJ-087` | Rendah | `baseUrl` environment Postman Staging & Production kosong | Pengisian URL resmi (PR #240 & `MJ-104`) | Environment & paket regression `mojiji.postman_collection.json` aktif | **CLOSED** |
| **OBS-RC-01** | `MJ-159` | Rendah | `GET /api/catalog/health` sempat mengembalikan `404` | Penambahan routing health di `MJ-172` (PR #476) | Merespons **`200 OK`** di Staging (`86.6 ms`) & Production (`189.8 ms`) | **CLOSED** |
| **OBS-PROD-01** | `MJ-178`/`179` | Rendah (Security) | Replay string JWT lama pasca-`POST /api/auth/logout` masih diterima hingga TTL JWT habis | Pencabutan token JWT di Redis (`MJ-189`, PR #484 `877a5ff`) | **Retest Staging (`20 Des 2026`):** `POST /logout` (`200`) $\rightarrow$ `GET /api/users/me` dengan JWT lama mengembalikan **`401 UNAUTHORIZED`** | **RETEST STAGING PASS** *(Siap Production via `MJ-197`/`214`)* |

---

## 3. Bukti Retest `OBS-PROD-01` / `MJ-189` di Staging (`20 Desember 2026`)

1. `POST /api/auth/register` + `POST /api/auth/login` $\rightarrow$ `200 OK` (menyimpan cookie JWT sementara `qa_rev_*`).
2. `POST /api/auth/logout` dengan cookie tersebut $\rightarrow$ **`200 OK`**.
3. Replay permintaan `GET /api/users/me` menggunakan string cookie JWT yang sama pasca-logout $\rightarrow$ **`401 UNAUTHORIZED`**:
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.",
    "details": []
  }
}
```
