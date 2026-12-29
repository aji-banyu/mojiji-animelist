---
title: "Audit Performa Cache, Ketahanan Tenrai API & Batas Free Hosting"
sidebar_label: "Performa Cache & Ketahanan"
sidebar_position: 8
description: "Evaluasi TTL cache Upstash Redis, pengukuran latensi live di mojiji.web.id, uji paralel 8 request antrean Tenrai, dan mitigasi error 429/timeout."
tags: [backend, performance, redis, upstash, tenrai, rate-limit, vps, free-hosting, docusaurus]
---

# Audit Performa Cache, Ketahanan Tenrai API & Batas Free Hosting

* **Pemilik:** Tim Backend Engineering
* **Tanggal Audit & Uji:** 20 Desember 2026 (terverifikasi berlanjut pada `v1.2.0`, 29 Desember 2026)
* **Target Evaluasi:** `services/catalog-service`, `https://mojiji.web.id/api/catalog/*`, serta metrik kuota Upstash Redis, Supabase PostgreSQL, dan RAM/Swap VPS.

---

## 1. Evaluasi Konfigurasi TTL & Efisiensi Upstash Redis

Implementasi cache pada `services/catalog-service/src/services/cacheService.js`:

| Tipe Key Cache | Format Key (`REDIS_KEY_PREFIX` + key) | TTL Aktif | Perintah Upstash per Siklus | Tujuan |
| :--- | :--- | :---: | :--- | :--- |
| **Pencarian Katalog** | `catalog:search:<type>:<q_lowercase>:<page>:<limit>` | **`3600s` (1 jam)** | `MISS`: 1 `GET` + 2 `SET EX` = 3 command<br>`HIT`: 1 `GET` = **1 command** | Normalisasi `.toLowerCase().trim()` menyatukan varian spasi/kapital agar hit rate tinggi |
| **Detail Katalog** | `catalog:detail:v2:<type>:<malId>` | **`86400s` (24 jam)** | `MISS`: 3 command<br>`HIT`: **1 command** | Metadata sinopsis, karakter, staf, & lagu tema jarang berubah |
| **Cadangan Stale** | `<key>:stale` | **`604800s` (7 hari)** | Ditulis bersamaan saat `setCache` | Penyelamat (*graceful degradation*) jika Tenrai down, timeout, atau `429` |

### Status Kuota Free Hosting Terkini
* **Upstash Redis Free Tier (500.000 commands/bulan, 250 MB storage, 10 GB bandwidth):**
  * Pemakaian terukur pada snapshot audit kuota: **420 commands/bulan (0.08%)**, **606 KB storage (0.24%)**, **2 MB bandwidth (0.02%)**.
  * Prefix terisolasi per lingkungan (`mojiji_local:`, `mojiji_staging:`, `mojiji_prod:`) tanpa memicu *idle scan* / `KEYS *` berbiaya tinggi.
  * Mode defensif `enableOfflineQueue: false` dan blok `try-catch` menjaga aplikasi tetap melayani dari Tenrai API apabila Redis terputus atau menyentuh limit.
* **Supabase PostgreSQL (500 MB per proyek, max 2 proyek, session pooler):**
  * Keempat service ber-DB mengunci pool `max: 3` koneksi (`4 x 3 = 12` koneksi maksimum per lingkungan), aman di bawah batas pooler Supabase, dengan penyimpanan aktual ~11 MB (2.20%).
* **VPS RAM & Swap ([ram.md](../deployment/ram.md), 20 Desember 2026):**
  * Total **13 kontainer aktif bersamaan** (6 Production `127.00 MiB` + 6 Staging + Caddy `130.41 MiB`) mengonsumsi **257.41 MiB**.
  * Host `free -m`: **795 MB used (40.42%)**, **1.172 MB available (59.58%)**, Swap **23 MB / 2.047 MB**, jauh di bawah ambang 75% PRD (`1.536 MB`).

---

## 2. Pengukuran Performa Live Production (`https://mojiji.web.id`)

Pengujian dilakukan langsung pada 20 Desember 2026 terhadap endpoint katalog Production (`v1.1.0`):

### A. Putaran Sequential Search & Detail (`MISS` → `HIT`)

| Uji Endpoint | Putaran 1 (`MISS`) | Putaran 2 (`HIT`) | Status HTTP |
| :--- | :---: | :---: | :---: |
| `GET /api/catalog/search?type=anime&q=Naruto&limit=5` | `1486 ms` | `331 ms` *(RTT publik)* | `200 OK` |
| `GET /api/catalog/search?type=anime&q=Frieren&limit=5` | `945 ms` | **`93 ms`** | `200 OK` |
| `GET /api/catalog/search?type=anime&q=Bleach&limit=5` | `635 ms` | **`133 ms`** | `200 OK` |
| `GET /api/catalog/search?type=manga&q=One%20Piece&limit=5` | `354 ms` | `377 ms` *(RTT publik)* | `200 OK` |
| `GET /api/catalog/search?type=manga&q=Berserk&limit=5` | `729 ms` | **`124 ms`** | `200 OK` |
| `GET /api/catalog/anime/20` (Detail) | `128 ms` (`HIT`) | **`124 ms` (`HIT`)** | `200 OK` |

* **Rata-rata latensi `X-Cache: HIT` pencarian (uji klien jarak jauh):** **`212 ms`** (vs rata-rata `MISS` `830 ms`, percepatan **~74%**). Pada benchmark internal QA, seluruh 20/20 request sequential `HIT` berada di `50.8–144.0 ms` (rata-rata **`79.7 ms`**, **100% < 300 ms**), dan verifikasi live `v1.2.0` tercatat **`257 ms`**.

### B. Uji Beban Paralel & Batas Rate Limit Tenrai (8 Request Simultan)

Untuk memverifikasi `RateLimitedQueue(4)` (maksimal 4 permintaan/detik ke Tenrai API), 8 permintaan pencarian dilepas serentak secara paralel (4 query sudah ter-cache + 4 query baru *cache miss*: `Gintama`, `Haikyuu`, `Monster`, `Vagabond`):
* **Hasil:** **8 / 8 sukses `200 OK`** (total batch `1802 ms`), **0 error `429 Too Many Requests`**, **0 error `5xx`**.
* Keempat *cache miss* dijadwalkan antrean `RateLimitedQueue(4)` bertahap (`311 ms`, `941 ms`, `1513 ms`, `1791 ms`) sehingga tidak melampaui kuota 4 req/detik Tenrai API.

---

## 3. Verifikasi Perilaku Saat Tenrai Down / Timeout / Terkena Batas `429`

| Kondisi Gangguan Upstream | Mekanisme di `tenraiClient.js` & `catalogController.js` | Status Verifikasi (`catalog.test.js`) |
| :--- | :--- | :--- |
| **Error jaringan sesaat (`ECONNRESET` / `5xx`)** | `fetchTenrai` melakukan 1x retry otomatis setelah `150 ms`; jika tetap gagal, memetakan ke `UPSTREAM_ERROR` (bukan crash `500` mentah). | **PASS** (Unit Test #6 & #7) |
| **Tenrai terkena batas (`429 Too Many Requests`)** | Tidak me-retry `429` agar tidak memperparah pembatasan; langsung memicu fallback `:stale` (jika ada → `200 OK`, `X-Cache: STALE`), atau meneruskan `429 RATE_LIMITED` + header `Retry-After` yang aman. | **PASS** (Unit Test #8 & #9) |
| **Tenrai mengalami timeout (> 8 detik)** | `AbortSignal.timeout(8000)` memutus request menggantung; fallback ke `:stale` jika tersedia, atau mengembalikan `504 GATEWAY_TIMEOUT` standar. | **PASS** (Unit Test #10) |

---

## 4. Evaluasi & Penyesuaian yang Diterapkan

* **Tidak ada perubahan TTL atau limit yang diperlukan:** TTL `1 jam` (search), `24 jam` (detail), dan `7 hari` (stale) terbukti sangat hemat kuota Upstash (`0.08%`) sekaligus menjaga latensi `HIT` tetap responsif dengan **0 error `429`**.
* **Penambahan Unit Test Pertahanan (`services/catalog-service/tests/catalog.test.js`):**
  * Menambahkan skenario #8 (`429` tidak di-retry ulang dan meneruskan `Retry-After`), #9 (penanganan bersih `429` / fallback `:stale`), dan #10 (mapping timeout ke `504 GATEWAY_TIMEOUT`), disertai penutupan klien Redis yang rapi pada `finally` agar `npm test` CI selalu keluar bersih tanpa retry socket menggantung.
