---
title: "Bukti Uji US-003, US-004 & US-009 (Tracker & Isolasi)"
sidebar_position: 4
tags: [qa, test-evidence, tracker, progress, dashboard, security]
---

# Bukti Uji US-003, US-004 & US-009 (Tracker & Isolasi Data)

> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tanggal Eksekusi Bukti API:** 11 Desember 2026  
> **Penguji:** Nadia (QA)  
> **Akun Uji:** Dua akun dummy terpisah (`qa_ev_a_071382` sebagai Pemilik, `qa_ev_b_071382` sebagai Pengguna Lain untuk uji isolasi `TC-016`)  

---

## 1. US-003 — Tambah & Ubah Status Tracker serta Proteksi Sesi

### TC-012 — Akses Tracker Tanpa Login (`401 UNAUTHORIZED`)
- **Request:** `GET /api/tracker` (tanpa cookie sesi)
- **Waktu Respons:** `37.3 ms`
- **Respons Aktual:**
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

### TC-011a — Tambah Anime ke Tracker (`201 Created`)
- **Request:** `POST /api/tracker` (`{ "mediaType": "anime", "malId": 20, "status": "watching", "progress": 4 }`)
- **Waktu Respons:** `317.2 ms`
- **Respons Aktual:**
```json
{
  "success": true,
  "data": {
    "id": "33f89dd1-9adc-45cd-813f-488afb805697",
    "userId": "79f83d4c-c670-401d-8a1f-579a2d1cda12",
    "mediaType": "anime",
    "malId": 20,
    "title": "Naruto",
    "imageUrl": "https://cdn.myanimelist.net/images/anime/1141/142503l.jpg",
    "total": 220,
    "status": "watching",
    "progress": 4,
    "createdAt": "2026-12-11T15:14:38.061Z",
    "updatedAt": "2026-12-11T15:14:38.061Z"
  }
}
```

### TC-011b — Ubah Status ke Completed (`200 OK`)
- **Request:** `PATCH /api/tracker/33f89dd1-9adc-45cd-813f-488afb805697/status` (`{ "status": "completed" }`)
- **Waktu Respons:** `76.9 ms`
- **Respons Aktual:** `status` berubah menjadi `"completed"`, `progress` tetap `5`.

---

## 2. US-004 — Progres `+1` (4 $\rightarrow$ 5)

### TC-013 — Increment Progres +1 (`200 OK`)
- **Request:** `POST /api/tracker/33f89dd1-9adc-45cd-813f-488afb805697/increment`
- **Waktu Respons:** `95.8 ms`
- **Respons Aktual:**
```json
{
  "success": true,
  "data": {
    "id": "33f89dd1-9adc-45cd-813f-488afb805697",
    "userId": "79f83d4c-c670-401d-8a1f-579a2d1cda12",
    "mediaType": "anime",
    "malId": 20,
    "title": "Naruto",
    "total": 220,
    "status": "watching",
    "progress": 5
  }
}
```
- **Catatan TC-014 (Rollback UI):** Logika *rollback* progres & pesan toast saat permintaan gagal terverifikasi di `apps/web/components/TrackerList.js` dan tercatat pada [`verifikasi-ac-mvp-nfr.md`](../verifikasi-ac-mvp-nfr.md).

---

## 3. US-009 — Dashboard Tracker & Isolasi Lintas Pengguna

### TC-015 — Daftar Tracker dengan Filter Status (`200 OK`)
- **Request:** `GET /api/tracker?status=watching` (sesi User A)
- **Waktu Respons:** `60.2 ms`
- **Hasil:** Mengembalikan daftar item tracker milik User A dengan `id: "33f89dd1-9adc-45cd-813f-488afb805697"`, `status: "watching"`, `progress: 5`.

### TC-016 — Penolakan Akses Tracker Milik Pengguna Lain (`404 NOT_FOUND`)
Uji isolasi nyata dilakukan dengan login sebagai **User B** (`qa_ev_b_071382`) dan mencoba mengubah/menghapus tracker milik **User A**:
- **Percobaan `PATCH /api/tracker/33f89dd1-9adc-45cd-813f-488afb805697/status` oleh User B:**
  - Status: **`404 Not Found`** (`53.4 ms`)
- **Percobaan `DELETE /api/tracker/33f89dd1-9adc-45cd-813f-488afb805697` oleh User B:**
  - Status: **`404 Not Found`** (`58.3 ms`)
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Item tracker tidak ditemukan atau bukan milik Anda.",
    "details": []
  }
}
```
- **Pembersihan Akhir (Cleanup oleh User A):** `DELETE /api/tracker/33f89dd1-9adc-45cd-813f-488afb805697` oleh pemilik sah mengembalikan **`204 No Content`** (`57.6 ms`).
