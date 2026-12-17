---
title: "Bukti Uji US-001 & US-008 (Katalog & Cache)"
sidebar_position: 3
tags: [qa, test-evidence, catalog, search, detail, redis-cache]
---

# Bukti Uji US-001 (Pencarian) & US-008 (Detail Katalog)

> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tanggal Eksekusi Bukti API:** 11 Desember 2026  
> **Penguji:** Nadia (QA)  

---

## 1. US-001 — Pencarian Anime & Manga serta Performa Redis Cache

| Test Case | Request | HTTP Status | Header `X-Cache` | Response Time | Hasil Verifikasi |
|---|---|---:|:---:|---:|---|
| **TC-005a (Req 1)** | `GET /api/catalog/search?type=anime&q=Naruto` | **200** | `MISS` | `813.3 ms` | 20 hasil anime, item pertama `"Naruto"` |
| **TC-005a (Req 2)** | `GET /api/catalog/search?type=anime&q=Naruto` | **200** | **`HIT`** | **`104.9 ms`** | **Lulus NFR (&lt; 300 ms)** |
| **TC-005b** | `GET /api/catalog/search?type=manga&q=Naruto` | **200** | `MISS` | `468.1 ms` | 20 hasil manga, item pertama `"Naruto"` |
| **TC-006** | `GET /api/catalog/search?type=anime&q=zzzxxyyqq123456` | **200** | — | `323.8 ms` | `data: []` (state kosong aman tanpa error) |

- **Catatan TC-007 (Tenrai bermasalah / fallback):** Mekanisme fallback stale cache & error `502`/`504` terstandarisasi telah diverifikasi pada `docs/qa/arsip-tiket/hasil-catalog.md` dan `services/catalog-service/src/controllers/catalogController.js`.

---

## 2. US-008 — Halaman Detail Anime & Manga

### TC-008a & TC-008b — Detail Valid & Cache HIT
| Test Case | Request | HTTP Status | Header `X-Cache` | Response Time | Metadata Terverifikasi |
|---|---|---:|:---:|---:|---|
| **TC-008a (Req 1)** | `GET /api/catalog/anime/20` | **200** | `MISS` | `1296 ms` | `title: "Naruto"`, `episodes: 220` |
| **TC-008a (Req 2)** | `GET /api/catalog/anime/20` | **200** | **`HIT`** | **`61.8 ms`** | **Lulus NFR (&lt; 300 ms)** |
| **TC-008b** | `GET /api/catalog/manga/11` | **200** | `MISS` | `784.9 ms` | `title: "Naruto"` |

### TC-009 — Retest Judul Tidak Ditemukan (`404 NOT_FOUND`)
- **Request:** `GET /api/catalog/anime/999999999`
- **Waktu Respons:** `1152.1 ms`
- **Catatan:** Sebelumnya tercatat sebagai `BUG-002` (HTTP `500`), setelah diperbaiki kini mengembalikan **`404 NOT_FOUND`**.
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Anime dengan ID 999999999 tidak ditemukan",
    "details": []
  }
}
```

### TC-010 — ID Katalog Tidak Valid (`400 VALIDATION_ERROR`)
- **Request:** `GET /api/catalog/anime/0`
- **Waktu Respons:** `36.1 ms`
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter detail katalog tidak valid",
    "details": [
      "Parameter 'malId' harus berupa angka positif"
    ]
  }
}
```
