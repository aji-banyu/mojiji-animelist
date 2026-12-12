---
title: "Uji Performa Pencarian & Efisiensi Redis Cache"
sidebar_position: 11
tags: [qa, performance, redis, cache, nfr, benchmark, upstash]
---

# Laporan Uji Performa Pencarian dengan Redis Cache (MJ-143)

> **Tiket:** `MJ-143` — Uji performa pencarian dengan cache  
> **Minggu:** 10 (Sprint 2) | **Role:** QA (Nadia)  
> **Dependency:** `MJ-079` (Redis Cache Upstash untuk search dan detail)  
> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Target NFR (PRD Bab 19):** Waktu respons pencarian saat **Cache HIT &lt; 300 ms**, bebas `429` dari Tenrai API  
> **Tanggal Pengujian:** 12 Desember 2026  

---

## 1. Ringkasan Hasil Benchmark

Pengujian dilakukan terhadap endpoint `GET /api/catalog/search` menggunakan **20 kata kunci berbeda** (**10 Anime** + **10 Manga**) dalam dua putaran berurutan (*Request 1 = Cache MISS*, *Request 2 = Cache HIT*), dilanjutkan **uji beban ringan** berupa **10 request konkuren bersamaan** terhadap item yang sudah ter-cache.

| Metrik Pengukuran | Request 1 (`X-Cache: MISS`) | Request 2 (`X-Cache: HIT`) | Uji Beban Ringan (10x Konkuren HIT) | Target NFR PRD |
|---|---:|---:|---:|:---:|
| **Jumlah Request** | 20 | 20 | 10 (simultan) | — |
| **Waktu Minimum** | `267.0 ms` | `50.8 ms` | `88.1 ms` | — |
| **Waktu Maksimum** | `1091.6 ms` | `144.0 ms` | `1223.6 ms` | — |
| **Rata-rata Latensi** | `382.9 ms` | **`79.7 ms`** | `764.1 ms` | **&lt; 300 ms (HIT)** |
| **Kelulusan &lt; 300 ms** | 1 / 20 (5%) | **20 / 20 (100%)** | 4 / 10 (40%) | **100% (Sequential)** |
| **Error HTTP `429` / `5xx`** | **0** | **0** | **0** | **0 Error** |

> [!NOTE]
> Pada pemakaian berurutan normal, Redis Cache mempercepat rata-rata waktu respons pencarian sebesar **79,2%** (dari `382.9 ms` turun menjadi **`79.7 ms`**) dengan tingkat kelulusan **100% (20/20)** di bawah batas NFR `300 ms`.

---

## 2. Tabel Pengukuran 20 Kata Kunci (Anime & Manga)

Seluruh request pada Putaran 1 diberi jeda sopan `600 ms` antar permintaan agar tidak memicu *rate limit* Tenrai API (`4 req/detik`), lalu diulang pada Putaran 2 untuk mengukur performa **Cache HIT**.

| No | Tipe | Kata Kunci (`q`) | Jumlah Hasil | Req 1 (`MISS`) | Status Req 1 | Req 2 (`HIT`) | Status Req 2 | Lulus &lt; 300 ms (HIT) |
|:--:|:---:|---|---:|---:|:---:|---:|:---:|:---:|
| 1 | `anime` | `Bleach` | 17 | `1091.6 ms` | 200 (`MISS`) | `88.8 ms` | 200 (`HIT`) | **PASS** |
| 2 | `anime` | `Gintama` | 20 | `364.2 ms` | 200 (`MISS`) | `106.6 ms` | 200 (`HIT`) | **PASS** |
| 3 | `anime` | `Hunter` | 20 | `361.3 ms` | 200 (`MISS`) | `105.6 ms` | 200 (`HIT`) | **PASS** |
| 4 | `anime` | `Haikyuu` | 18 | `317.9 ms` | 200 (`MISS`) | `85.5 ms` | 200 (`HIT`) | **PASS** |
| 5 | `anime` | `Frieren` | 4 | `361.1 ms` | 200 (`MISS`) | `50.8 ms` | 200 (`HIT`) | **PASS** |
| 6 | `anime` | `Jujutsu` | 10 | `302.2 ms` | 200 (`MISS`) | `71.4 ms` | 200 (`HIT`) | **PASS** |
| 7 | `anime` | `Vinland` | 5 | `332.0 ms` | 200 (`MISS`) | `105.7 ms` | 200 (`HIT`) | **PASS** |
| 8 | `anime` | `Steins` | 7 | `370.7 ms` | 200 (`MISS`) | `68.4 ms` | 200 (`HIT`) | **PASS** |
| 9 | `anime` | `Mob` | 20 | `372.2 ms` | 200 (`MISS`) | `122.4 ms` | 200 (`HIT`) | **PASS** |
| 10 | `anime` | `Kaguya` | 19 | `315.1 ms` | 200 (`MISS`) | `85.7 ms` | 200 (`HIT`) | **PASS** |
| 11 | `manga` | `Vagabond` | 3 | `342.2 ms` | 200 (`MISS`) | `61.1 ms` | 200 (`HIT`) | **PASS** |
| 12 | `manga` | `Berserk` | 15 | `339.0 ms` | 200 (`MISS`) | `74.6 ms` | 200 (`HIT`) | **PASS** |
| 13 | `manga` | `Kingdom` | 20 | `358.2 ms` | 200 (`MISS`) | `144.0 ms` | 200 (`HIT`) | **PASS** |
| 14 | `manga` | `Monster` | 20 | `354.1 ms` | 200 (`MISS`) | `70.3 ms` | 200 (`HIT`) | **PASS** |
| 15 | `manga` | `Akira` | 20 | `353.5 ms` | 200 (`MISS`) | `70.0 ms` | 200 (`HIT`) | **PASS** |
| 16 | `manga` | `Claymore` | 2 | `302.0 ms` | 200 (`MISS`) | `60.8 ms` | 200 (`HIT`) | **PASS** |
| 17 | `manga` | `Dandadan` | 1 | `267.0 ms` | 200 (`MISS`) | `50.9 ms` | 200 (`HIT`) | **PASS** |
| 18 | `manga` | `Punpun` | 3 | `505.1 ms` | 200 (`MISS`) | `57.6 ms` | 200 (`HIT`) | **PASS** |
| 19 | `manga` | `Dorohedoro` | 1 | `329.1 ms` | 200 (`MISS`) | `53.5 ms` | 200 (`HIT`) | **PASS** |
| 20 | `manga` | `Pluto` | 3 | `318.6 ms` | 200 (`MISS`) | `59.7 ms` | 200 (`HIT`) | **PASS** |

---

## 3. Uji Beban Ringan (10 Request Konkuren Simultan)

Untuk mensimulasikan beban ringan (*burst traffic*), 10 pencarian anime yang sudah di-cache dikirim secara paralel dalam waktu bersamaan (`Promise.all`). Total seluruh batch selesai dalam **`1232.0 ms`**.

| Kata Kunci | HTTP Status | Header `X-Cache` | Response Time | Evaluasi NFR (&lt; 300 ms) |
|---|:---:|:---:|---:|:---:|
| `Bleach` | 200 | `HIT` | `88.1 ms` | **PASS** |
| `Steins` | 200 | `HIT` | `128.6 ms` | **PASS** |
| `Mob` | 200 | `HIT` | `165.3 ms` | **PASS** |
| `Kaguya` | 200 | `HIT` | `192.4 ms` | **PASS** |
| `Frieren` | 200 | `HIT` | `1140.5 ms` | **Melebihi 300 ms (Burst Queue)** |
| `Gintama` | 200 | `HIT` | `1144.2 ms` | **Melebihi 300 ms (Burst Queue)** |
| `Hunter` | 200 | `HIT` | `1174.5 ms` | **Melebihi 300 ms (Burst Queue)** |
| `Jujutsu` | 200 | `HIT` | `1191.8 ms` | **Melebihi 300 ms (Burst Queue)** |
| `Vinland` | 200 | `HIT` | `1192.2 ms` | **Melebihi 300 ms (Burst Queue)** |
| `Haikyuu` | 200 | `HIT` | `1223.6 ms` | **Melebihi 300 ms (Burst Queue)** |

> [!WARNING]
> **Temuan Uji Beban Ringan (`OBS-CACHE-01`):** Seluruh 10 request konkuren berhasil mengembalikan `200 OK` (`X-Cache: HIT`) tanpa memicu error `429` ke Tenrai API, namun **6 dari 10 request paralel** mencatat latensi `1140.5 – 1223.6 ms` akibat antrean koneksi/TLS saat 10 permintaan ditembakkan bersamaan ke VPS/Upstash. Pada antarmuka web nyata, risiko ini sudah ditekan oleh mekanisme *debounce* pengetikan di kolom pencarian.

---

## 4. Evaluasi Pemakaian Kuota Upstash Redis (Free Tier 500rb/bulan)

Berdasarkan implementasi `services/catalog-service/src/services/cacheService.js`:
- **TTL Cache Pencarian (`TTL_SEARCH`):** `3600 detik` (1 jam)
- **TTL Cache Detail (`TTL_DETAIL`):** `86400 detik` (24 jam)
- **TTL Cadangan Stale (`TTL_STALE`):** `604800 detik` (7 hari)
- **Pola Pemakaian Perintah per Request:**
  - `1x Cache MISS` = `1 GET` + `2 SET` (kunci utama + kunci `:stale`) = **3 command**
  - `1x Cache HIT` = `1 GET` = **1 command**

| Skenario Pengujian `MJ-143` | Jumlah Request | Estimasi Command Upstash | Persentase Kuota (vs 500.000/bulan) |
|---|---:|---:|---:|
| Putaran 1 (`MISS`) | 20 | `20 × 3 = 60` command | `0.012%` |
| Putaran 2 (`HIT`) | 20 | `20 × 1 = 20` command | `0.004%` |
| Uji Beban Ringan (`HIT`) | 10 | `10 × 1 = 10` command | `0.002%` |
| **Total Sesi Uji QA** | **50** | **90 command** | **`0.018%`** |

> [!IMPORTANT]
> **Konfirmasi Dashboard Upstash:** Angka di atas adalah kalkulasi berdasarkan implementasi kode `cacheService.js` pada sesi uji ini. Untuk angka penggunaan riil kumulatif bulanan di panel **Upstash Console**, QA perlu meminta verifikasi/tangkapan layar langsung dari DevOps/Backend (Aji atau Syafii) selaku pemegang akses dashboard Upstash.

---

## 5. Kesimpulan

1. **Pencarian Berulang (Sequential Cache HIT):** **LULUS 100%** — seluruh 20/20 kata kunci Anime & Manga menjawab di kisaran `50.8 ms – 144.0 ms` (rata-rata `79.7 ms`), jauh di bawah target NFR `< 300 ms`.
2. **Stabilitas Rate Limit Tenrai:** **AMAN** — nol error `429 Too Many Requests` di seluruh 50 request pengujian.
3. **Temuan Uji Beban Paralel:** Dicatat sebagai observasi (`OBS-CACHE-01`) bahwa saat 10 permintaan konkuren dilepas bersamaan tanpa jeda, 6/10 request mengalami antrean di atas 300 ms meski tetap sukses `200 OK` (`X-Cache: HIT`).
