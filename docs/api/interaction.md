---
title: "Dokumentasi API Interaction Service — Komentar (Sprint 2)"
sidebar_position: 5
tags: [backend, api, interaction, comments, sprint-2, docusaurus]
---

# Dokumentasi API Interaction Service — Komentar

* **Tiket Terkait:** `MJ-116` (Kontrak Awal), `MJ-118` (Implementasi), `MJ-124` (Review QA), `MJ-155` (Sprint 2), `MJ-172` (Gate Gateway), & **`MJ-191` (Finalisasi API)**
* **Fitur / Lingkup:** `US-005` — Komentar, Balasan Thread, Stream Realtime (SSE), & Riwayat Komentar Profil
* **Status Dokumen:** **Final** — 100% dicocokkan dengan kode aktual `services/interaction-service` & `services/api-gateway` (20 Desember 2026)
* **Pemilik Dokumen:** Syafii (Backend)
* **Reviewer:** Dika (Frontend), Nadia (QA), Ryan (DBA), Aji (DevOps)
* **Port Layanan:** `services/interaction-service` (Port `4004` Lokal/Staging, `5004` Production), diakses publik via API Gateway pada rute kanonikal `/api/comments/*` (mendukung alias kompatibilitas `/api/interaction/*`)

---

## 1. Ringkasan Endpoint & Status Code

| Method | Endpoint Kanonikal | Alias Kompatibilitas | Akses | Status Sukses | Status Error |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/comments/health` | `/api/interaction/health`, `/health`, `/api/health` | Publik | `200 OK` | `500` |
| `GET` | `/api/comments/:mediaType/:malId` | `/api/comments?type=&malId=`, `/api/interaction/comments` | Publik | `200 OK` | `400`, `500` |
| `GET` | `/api/comments/:mediaType/:malId/stream` | `/api/interaction/comments/:mediaType/:malId/stream` | Publik (SSE) | `200 OK` (`text/event-stream`) | `400` |
| `GET` | `/api/comments/me` | `/api/interaction/comments/me` | Login (Gateway) + Internal Key | `200 OK` | `400`, `401`, `403`, `500` |
| `POST` | `/api/comments/:mediaType/:malId` | `/api/interaction/comments` (body `mediaType`, `malId`, `content`, opsional `parentId`) | Login (Gateway `requireAuthForMutations`) + Internal Key | `201 Created` | `400`, `401`, `403`, `404`, `429`, `500` |
| `DELETE` | `/api/comments/:id` | `/api/interaction/comments/:id` | Login (Gateway `requireAuthForMutations`) + Internal Key + Owner | `204 No Content` | `400`, `401`, `403`, `404`, `500` |

---

## 2. Arsitektur & Alur Permintaan

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna / Browser
    participant Caddy as Caddy Reverse Proxy (:80/:443)
    participant Gateway as API Gateway (:4000/:5000)
    participant InteractSvc as Interaction Service (:4004/:5004)
    participant UserSvc as User Service (:4001/:5001)
    participant DB as PostgreSQL (interaction_service)

    Note over User,Caddy: 1. Baca Komentar & Thread Balasan (Publik)
    User->>Caddy: GET /api/comments/anime/20?page=1&limit=20
    Caddy->>Gateway: Proxy /api/comments/*
    Gateway->>InteractSvc: Forward GET /api/comments/anime/20
    InteractSvc->>DB: SELECT komentar induk + replies (parent_id)
    DB-->>InteractSvc: Daftar Komentar & Balasan
    InteractSvc->>UserSvc: GET /api/users/public-profiles?ids=...
    UserSvc-->>InteractSvc: Peta displayName & avatarUrl
    InteractSvc-->>User: HTTP 200 OK (comments + replies + pagination)

    Note over User,Caddy: 2. Tulis Komentar / Balasan (Wajib Login)
    User->>Caddy: POST /api/comments/anime/20 (Cookie sesi)
    Caddy->>Gateway: Proxy /api/comments/*
    Note over Gateway: requireAuthForMutations -> Inject x-user-id, x-user-name, x-internal-key
    Gateway->>InteractSvc: Forward POST + Header Terverifikasi
    InteractSvc->>DB: INSERT INTO interaction_service.comments (opsional parent_id)
    DB-->>InteractSvc: Record Komentar Baru
    InteractSvc-->>User: HTTP 201 Created (+ event SSE comment_created)

    Note over User,Caddy: 3. Hapus Komentar Sendiri (Strict Ownership)
    User->>Caddy: DELETE /api/comments/:id (Cookie sesi)
    Caddy->>Gateway: Proxy /api/comments/*
    Gateway->>InteractSvc: Forward DELETE + x-user-id + x-internal-key
    InteractSvc->>DB: DELETE FROM interaction_service.comments WHERE id=$1 AND user_id=$2
    DB-->>InteractSvc: rowCount = 1 (atau 0 -> 404)
    InteractSvc-->>User: HTTP 204 No Content (+ event SSE comment_deleted)
```

> [!NOTE]
> **Prinsip Hak Akses:**
> - **Membaca Komentar (`GET`):** Bersifat **Publik** — dapat diakses tanpa sesi login.
> - **Menulis (`POST`) & Menghapus (`DELETE`):** Wajib sesi login aktif melalui cookie HttpOnly `mojiji_session` (atau header `Authorization: Bearer <token>` untuk Postman/API Client). API Gateway menyuntikkan `x-user-id`, `x-user-name`, dan `x-internal-key` setelah memverifikasi JWT.

---

## 3. Standar Format Respons

Seluruh endpoint mengembalikan struktur respons seragam:
* **Sukses (dengan data):** `{ "success": true, "data": ... }`
* **Sukses tanpa body:** `HTTP 204 No Content` (`DELETE` berhasil)
* **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`

---

## 4. Rincian Endpoint API

### 4.1 `GET /api/comments/:mediaType/:malId`
Mengambil daftar komentar publik untuk suatu judul anime atau manga, diurutkan dari komentar terbaru (`created_at DESC`).

* **Metode HTTP:** `GET`
* **Rute Kanonikal & Alias:**
  * Kanonikal: `GET /api/comments/:mediaType/:malId`
  * Alias query string: `GET /api/comments?type=anime&malId=20` atau `GET /api/interaction/comments?mediaType=anime&malId=20` (menerima `type`/`mediaType` dan `malId`/`mal_id`)
* **Autentikasi:** Publik (tanpa sesi)
* **Parameter Path:**
  * `mediaType` *(string, wajib)*: `'anime'` atau `'manga'`
  * `malId` *(integer, wajib)*: bilangan bulat positif (`> 0`)
* **Parameter Query:**
  * `page` *(integer, opsional, default: `1`, minimal: `1`)*
  * `limit` *(integer, opsional, default: `20`, minimal: `1`, maksimal: `50`)*

#### Contoh Request
```http
GET /api/comments/anime/20?page=1&limit=20 HTTP/1.1
Host: staging.mojiji.web.id
```

#### Respons Berhasil (`200 OK`)
```json
{
  "success": true,
  "data": {
    "comments": [
      {
        "id": "7b8e1f2a-9c4d-4a1e-8b5a-3f2d1e0c9b8a",
        "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
        "username": "syafii_dev",
        "displayName": "Syafii Dev",
        "avatarUrl": "/api/users/media/9d1e2f3a-4b5c-6d7e-8f90-1a2b3c4d5e6f",
        "mediaType": "anime",
        "malId": 20,
        "parentId": null,
        "content": "Pertarungan Naruto vs Sasuke di Lembah Akhir bener-bener legendaris!",
        "createdAt": "2026-11-18T10:30:00.000Z",
        "updatedAt": "2026-11-18T10:30:00.000Z",
        "replies": []
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalRoots": 32,
      "totalPages": 2
    }
  }
}
```

#### Respons Daftar Kosong (`200 OK`)
```json
{
  "success": true,
  "data": {
    "comments": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

#### Respons Error Validasi Parameter (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter permintaan tidak valid",
    "details": [
      "mediaType harus bernilai 'anime' atau 'manga'",
      "malId harus berupa bilangan bulat positif"
    ]
  }
}
```

---

### 4.2 `POST /api/comments/:mediaType/:malId`
Menambahkan komentar baru pada judul anime atau manga.

* **Metode HTTP:** `POST`
* **Rute Kanonikal & Alias:**
  * Kanonikal: `POST /api/comments/:mediaType/:malId` — body: `{ "content": "..." }`
  * Alias kompatibilitas Frontend/QA: `POST /api/interaction/comments` — body: `{ "mediaType": "anime", "malId": 20, "content": "..." }` (juga menerima alias field `type` dan `mal_id`)
* **Autentikasi:** Wajib Login (Cookie `mojiji_session` / Bearer JWT) + verifikasi `x-internal-key` dari API Gateway
* **Rate Limiting:** Maksimal **5 komentar per menit per pengguna** (*in-memory sliding window*)

#### Aturan Validasi Input
* `mediaType` *(string, wajib)*: `'anime'` atau `'manga'`
* `malId` *(integer, wajib)*: bilangan bulat positif (`> 0`)
* `content` *(string, wajib)*:
  * Minimal **1 karakter** dan maksimal **500 karakter** setelah di-*trim*
  * Dilarang hanya berisi spasi kosong (*whitespace only*)
  * Karakter HTML khusus (`&`, `<`, `>`, `"`, `'`) disanitasi (HTML entity escape) untuk mencegah XSS
* `parentId` *(UUID string | null, opsional; alias: `parent_id`)*: ID komentar induk jika mengirim balasan; jika merujuk ke balasan lain, server meratakan ke thread induk 1 level. Mengembalikan `404 NOT_FOUND` jika `parentId` tidak ditemukan atau berbeda judul/media.

#### Contoh Request (Kanonikal)
```http
POST /api/comments/anime/20 HTTP/1.1
Host: staging.mojiji.web.id
Content-Type: application/json
Cookie: mojiji_session=<jwt_token>

{
  "content": "Arc Chunin Exam adalah salah satu arc turnamen terbaik sepanjang masa."
}
```

#### Respons Berhasil Dibuat (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "8c9f2e3b-0d5e-5b2f-9c6b-4e3f2a1d0c9b",
    "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
    "username": "syafii_dev",
    "mediaType": "anime",
    "malId": 20,
    "content": "Arc Chunin Exam adalah salah satu arc turnamen terbaik sepanjang masa.",
    "createdAt": "2026-11-18T10:35:12.000Z",
    "updatedAt": "2026-11-18T10:35:12.000Z"
  }
}
```

#### Respons Error Validasi (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validasi komentar gagal",
    "details": [
      "Panjang komentar minimal 1 karakter dan maksimal 500 karakter"
    ]
  }
}
```

#### Respons Belum Login (`401 Unauthorized`)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Anda harus login terlebih dahulu untuk menulis komentar",
    "details": []
  }
}
```

#### Respons Akses Internal Tidak Sah (`403 Forbidden`)
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Akses internal ditolak. Kunci internal tidak valid atau tidak disertakan.",
    "details": []
  }
}
```

#### Respons Anti-Spam / Rate Limited (`429 Too Many Requests`)
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "Terlalu banyak komentar dalam waktu singkat. Silakan tunggu 1 menit.",
    "details": []
  }
}
```

---

### 4.3 `DELETE /api/comments/:id`
Menghapus komentar milik pengguna sendiri (*Strict Ownership Deletion*).

* **Metode HTTP:** `DELETE`
* **Rute Kanonikal & Alias:**
  * Kanonikal: `DELETE /api/comments/:id`
  * Alias: `DELETE /api/interaction/comments/:id`
* **Autentikasi:** Wajib Login + verifikasi `x-internal-key` dari API Gateway
* **Parameter Path:**
  * `id` *(UUID string, wajib)*: ID komentar yang akan dihapus
* **Aturan Kepemilikan:**
  * Mengeksekusi `DELETE FROM interaction_service.comments WHERE id = $1 AND user_id = $2 RETURNING id`.
  * Jika komentar tidak ada atau milik pengguna lain, server mengembalikan `404 NOT_FOUND` untuk mencegah enumerasi ID komentar pengguna lain.

#### Respons Berhasil Dihapus (`204 No Content`)
* Status: `204 No Content`
* Body: *Kosong (0 bytes)*

#### Respons ID Tidak Valid (`400 Bad Request`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter ID komentar tidak valid",
    "details": [
      "Format ID komentar tidak valid (harus berupa UUID)"
    ]
  }
}
```

#### Respons Belum Login (`401 Unauthorized`)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Anda harus login terlebih dahulu untuk menulis komentar",
    "details": []
  }
}
```

#### Respons Akses Internal Tidak Sah (`403 Forbidden`)
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Akses internal ditolak. Kunci internal tidak valid atau tidak disertakan.",
    "details": []
  }
}
```

#### Respons Tidak Ditemukan / Bukan Milik Pengguna (`404 Not Found`)
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Komentar tidak ditemukan",
    "details": []
  }
}
```

---

### 4.4 `GET /api/comments/me` *(Riwayat Komentar Pengguna — Halaman Profil)*
Mengambil daftar seluruh komentar dan balasan milik pengguna yang sedang login, diurutkan dari terbaru (`created_at DESC`).

* **Metode HTTP:** `GET` (alias: `GET /api/interaction/comments/me`)
* **Autentikasi:** Wajib Login (Gateway `requireAuth`) + `x-internal-key`
* **Parameter Query:** `page` (default `1`), `limit` (1–50, default `20`)
* **Respons Berhasil (`200 OK`):** `{ "success": true, "data": { "comments": [...], "pagination": { "page", "limit", "total", "totalPages" } } }`

---

### 4.5 `GET /api/comments/:mediaType/:malId/stream` *(Realtime SSE Stream)*
Membuka koneksi Server-Sent Events (*SSE*) publik agar komentar atau balasan baru dari pengguna lain langsung diperbarui di peramban tanpa perlu *polling* berulang.

* **Metode HTTP:** `GET` (alias: `GET /api/interaction/comments/:mediaType/:malId/stream`)
* **Autentikasi:** Publik
* **Header Respons:** `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`.
* **Event yang Dipancarkan:**
  * `connected`: `{ "channel": "anime:20" }`
  * `comment_update`: `{ "eventType": "comment_created" | "comment_deleted", "mediaType": "anime", "malId": 20, "commentId": "...", "parentId": null }`
  * Heartbeat komentar `: ping` setiap 25 detik.

---

## 5. Skema Basis Data & Batasan Operasional

Skema dikelola penuh oleh DBA melalui `dbmate` (`004_schema_interaction_dan_tabel_komen.sql`, `006_update_interaction_schema_and_comments.sql`, dan `008_add_user_profile_and_tracker_activities.sql`):
* **Tabel:** `interaction_service.comments` (`id`, `user_id`, `username`, `media_type`, `mal_id`, `parent_id`, `content`, `created_at`, `updated_at` + trigger `trg_comments_set_updated_at`).
* **Index:** `idx_comments_media_mal_created (media_type, mal_id, created_at DESC)`, `idx_comments_user_id (user_id)`, & `idx_comments_parent_id (parent_id)`.
* **Connection Pool:** `max: 3` koneksi PostgreSQL dengan 1x *transient retry*.
* **Referensi Skema Lengkap:** Lihat [skema-sprint2.md](../database/skema-sprint2.md).
