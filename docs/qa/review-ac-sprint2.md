---
title: "Review Acceptance Criteria Sprint 2 (Frontend & Backend)"
sidebar_position: 7
tags: [qa, review-ac, sprint-2, frontend, backend, testability]
---

# Review Acceptance Criteria Sprint 2 (Frontend & Backend)

> **Proyek:** MOJIJI — Web Tracking Anime & Manga  
> **Tiket:** `MJ-124` — Review AC Sprint 2 dari Frontend dan Backend  
> **Minggu:** 9 (Sprint 2) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-112` (Frontend — Dika) & `MJ-116` (Backend — Syafii)  
> **Dokumen yang Direview:**
> - `docs/architecture/ac-sprint-2-frontend.md` (`MJ-112`)
> - `docs/api/interaction.md` (`MJ-116`)
> - `docs/api/notification.md` (`MJ-116`)
> - Referensi pembanding: `docs/api/api-contract-mvp.md`, `docs/database/rancangan-notification.md`, `database/migrations/004_schema_interaction_dan_tabel_komen.sql`, `docs/qa/skenario-sprint2.md`  
> **Status:** **Menunggu Pembahasan & Konfirmasi Penulis AC (Dika & Syafii)**  
> **Tanggal Review:** 7 Desember 2026  

---

## 1. Tujuan dan Aturan Review

Review ini memeriksa seluruh Acceptance Criteria (AC) Sprint 2 untuk **US-010 (Profil)**, **US-011 (Dark/Light Mode)**, **US-005 (Komentar)**, dan **US-006 (Manual Reminder)** berdasarkan 3 tolok ukur QA:
1. **Terukur:** Apakah batasan, kondisi, dan perubahan state didefinisikan secara jelas?
2. **Bisa dites (*Testable*):** Apakah hasil yang diharapkan dapat diverifikasi secara objektif melalui UI atau Postman tanpa multitafsir?
3. **Memiliki kasus negatif:** Apakah skenario gagal, validasi batas input, dan proteksi akses sudah tercakup?

> [!IMPORTANT]
> **Aturan Peran QA:** Dokumen ini berisi temuan kelayakan uji (*testability*), celah sinkronisasi lintas role, serta saran perbaikan. QA **tidak mengubah Acceptance Criteria sendiri**; perubahan resmi menunggu persetujuan penulis AC (`MJ-112` dan `MJ-116`).

---

## 2. Ringkasan Evaluasi AC Frontend (`MJ-112`)

Sumber: `docs/architecture/ac-sprint-2-frontend.md`

### 2.1 US-010 — Halaman Profil Pengguna

| ID AC | Kategori | Penilaian QA | Temuan / Catatan Testability |
|---|:---:|---|---|
| **AC-010-P01** | Positif | Dapat diuji; perlu penyelarasan | Mengacu pada field `created_at` (snake_case), padahal kontrak `GET /api/users/me` di `docs/api/api-contract-mvp.md` memakai `createdAt` (camelCase). Selain itu, tiket `MJ-114` menyebut ringkasan koleksi tracker dari `useTrackerStore`, namun belum masuk kriteria `AC-010-P01`. |
| **AC-010-P02** | Positif | Dapat diuji | Tombol navigasi ke `/home/` dan `/tracker/` jelas dan mudah diverifikasi. |
| **AC-010-N01** | Negatif | Dapat diuji; perlu perbaikan minor | Menggunakan URL keras `https://mojiji.web.id/profile/` (domain Production). Sebaiknya merujuk rute relatif `/profile/` agar berlaku di local, staging, dan production. |
| **AC-010-N02** | Negatif | Dapat diuji; perlu simulasi | Kondisi gateway offline perlu diuji via DevTools network offline / block request atau simulasi saat staging. |
| *(Celah Keamanan)* | Security | Belum tertulis di AC | Belum ada AC eksplisit yang menegaskan bahwa payload profil (`GET /api/users/me`) dan tampilan UI tidak mengekspos `password_hash` atau data sensitif lain. |

### 2.2 US-011 — Mode Tema Terang dan Gelap

| ID AC | Kategori | Penilaian QA | Temuan / Catatan Testability |
|---|:---:|---|---|
| **AC-011-P01** | Positif | Perlu penyesuaian tolok ukur | Kriteria `< 50 milidetik` sulit diukur secara konsisten pada pengujian manual QA tanpa profiler browser. Lebih terukur bila dirumuskan sebagai *"kelas `.dark`/`.light` pada `<html>` dan token warna berubah seketika tanpa page reload"*. |
| **AC-011-P02** | Positif | Dapat diuji; perlu sinkronisasi key | Menyebut key `localStorage` adalah `mojiji_theme` (underscore). Perlu disamakan dengan implementasi aktual di `themeStore.js` dan skenario QA (`skenario-sprint2.md` sebelumnya menulis `mojiji-theme`). |
| **AC-011-P03** | Positif | Dapat diuji | Rasio kontras minimal `4.5:1` (WCAG 2.1 AA) jelas dan dapat diverifikasi dengan Chrome DevTools / Lighthouse. |
| **AC-011-N01** | Negatif | Dapat diuji; perlu persiapan | Perlu cara simulasi memblokir `localStorage` di browser (atau unit test mock) dan kejelasan perilaku tema awal saat kunjungan pertama kali sebelum user menekan toggle (default Dark Mode atau mengikuti OS?). |

### 2.3 US-005 — Komentar di Halaman Detail Anime & Manga

| ID AC | Kategori | Penilaian QA | Temuan / Catatan Testability |
|---|:---:|---|---|
| **AC-005-P01** | Positif | Dapat diuji | Lokasi seksi komentar, total jumlah komentar, daftar ulasan, dan form jelas. |
| **AC-005-P02** | Positif | **Bentrok dengan Backend (`MJ-116`)** | 1) Path endpoint ditulis `POST /api/interaction/comments`, sedangkan `docs/api/interaction.md` menulis `POST /api/comments/:mediaType/:malId`.<br/>2) Panjang minimal ditulis **3 karakter**, sedangkan `interaction.md` dan DB migration `004` menetapkan **1 karakter** (setelah trim).<br/>3) Toast hijau perlu dipastikan konsisten dengan design token UI/UX. |
| **AC-005-P03** | Positif | Dapat diuji | Elemen kartu (avatar, username, waktu relatif, line-break) sudah terukur. |
| **AC-005-N01** | Negatif | Dapat diuji | Validasi komentar kosong / whitespace saja sudah jelas. |
| **AC-005-N02** | Negatif | Dapat diuji | Akses baca publik dan pemblokiran form tulis untuk tamu sudah jelas. |
| **AC-005-N03** | Negatif | Dapat diuji | Empty state saat daftar komentar bernilai `[]` sudah jelas. |
| *(Celah AC)* | Negatif / Security | **Belum ada di tabel AC** | 1) Spesifikasi tiket `MJ-131` (baris 158 `ac-sprint-2-frontend.md`) merujuk **`AC-005-N04`**, namun `AC-005-N04` tidak ada di tabel Bab 2.3.<br/>2) Belum ada AC untuk batas **> 500 karakter** (501 karakter), **rate limit `429`**, dan **hapus komentar milik sendiri** (`DELETE /api/comments/:id` yang tercantum di `MJ-115` dan `interaction.md`). |

---

## 3. Ringkasan Evaluasi AC & Kontrak API Backend (`MJ-116`)

Sumber: `docs/api/notification.md` dan `docs/api/interaction.md`

### 3.1 US-006 — Manual Reminder (`docs/api/notification.md`)

| ID AC | Kategori | Penilaian QA | Temuan / Catatan Testability |
|---|:---:|---|---|
| **AC-006-01** | Positif | Dapat diuji | Alur klik tombol, `Notification.requestPermission()`, dan `POST /api/notifications/subscriptions` (`201 Created`) terukur jelas. |
| **AC-006-02** | Positif | **Perlu sinkronisasi field JSON** | Menyebut status pengingat `'active'`, sedangkan contoh JSON `POST/GET /api/notifications/reminders` tidak memiliki field `status` (memakai `isSent: false`), sementara rancangan DB DBA (`rancangan-notification.md`) memakai `status: 'pending'` dan `remind_at` (bukan `scheduledAt`). |
| **AC-006-03** | Positif | Dapat diuji; perlu syarat jelas | Toleransi cron 1 menit, status berubah ke `'sent'` (atau `isSent: true`), notifikasi muncul, dan klik notifikasi membuka detail anime terkait. Perlu dipastikan perilaku klik jika browser sedang tidak membuka tab MOJIJI vs sudah terbuka. |
| **AC-006-04** | Negatif | Dapat diuji | Kondisi `Notification.permission === 'denied'` dengan pesan ramah dan tombol simpan nonaktif sudah jelas. |
| **AC-006-05** | Negatif | **Ambigu di batas waktu** | Kondisi **Given** menulis `scheduledAt <= NOW()`, sedangkan pesan error dan aturan validasi 3.4 menulis **minimal +1 menit dari sekarang** (`scheduledAt < NOW() + 1 minute`). Batas waktu valid harus disepakati agar pengujian boundary (`NOW() + 30 detik`) tidak salah ekspektasi. |
| **AC-006-06** | Negatif | **Bentrok kode error** | Menulis kode error `UNAUTHENTICATED`, sedangkan kontrak MVP (`api-contract-mvp.md`) dan `Tracker` memakai `UNAUTHORIZED`. |
| *(Celah AC)* | Negatif / Security | Belum tertulis di AC | 1) Belum ada AC untuk **menghapus/membatalkan reminder** (`DELETE /api/notifications/reminders/:id`) dan **penolakan hapus reminder milik user lain** (`404 NOT_FOUND`).<br/>2) Belum ada AC fallback jika browser/perangkat **tidak mendukung Web Push / Service Worker**. |

### 3.2 Kontrak API Interaction & Notification (`docs/api/interaction.md` & `notification.md`)

| Aspek Kontrak | Penilaian QA | Temuan Sinkronisasi |
|---|---|---|
| **Endpoint Komentar** | Perlu kesepakatan | Backend memakai `/api/comments/:mediaType/:malId` (`GET`/`POST`) dan `/api/comments/:id` (`DELETE`). Frontend (`ac-sprint-2-frontend.md`) dan `backend-task-breakdown` draft sebelumnya memakai `/api/interaction/comments`. Wajib dipilih satu dan disamakan di kedua dokumen. |
| **Skema DB Interaction** | Ketidakcocokan minor | `interaction.md` menulis schema `interaction_service.comments` dengan kolom `updated_at`, sedangkan migration resmi yang sudah jalan di Supabase (`004_schema_interaction_dan_tabel_komen.sql`) memakai `interaction_svc.comments` dan tidak memiliki kolom `updated_at`. |
| **Skema DB Notification** | **Bentrok Backend vs DBA** | `notification.md` menulis schema `notification_service` (`scheduled_at`, `is_sent`, `sent_at`, `note`), sedangkan `rancangan-notification.md` menulis `notification_svc` (`remind_at`, `status` IN `pending/sent/cancelled/failed`, tanpa kolom `note`). Perlu disepakati sebelum migration 005 dibuat. |
| **Kode Error `401`** | Perlu penyeragaman | `api-contract-mvp.md` memakai `UNAUTHORIZED`, sedangkan `interaction.md` dan `notification.md` memakai `UNAUTHENTICATED`. |
| **Spesifikasi RAM VPS** | Catatan konsistensi | `interaction.md` dan `notification.md` menyebut *"VPS 2 GB"*, perlu diselaraskan dengan catatan DevOps terkait batas memori aktual container. |

---

## 4. Daftar Saran & Pertanyaan untuk Penulis AC

| ID | Target Role | Fitur / Dokumen | Saran / Pertanyaan QA | Tujuan Penyelarasan |
|---|---|---|---|---|
| **Q-124-01** | Frontend (Dika) & Backend (Syafii) | US-005 (`MJ-112`, `MJ-116`) | Rute resmi komentar mana yang dipakai Gateway: `/api/comments/:mediaType/:malId` (`interaction.md`) atau `/api/interaction/comments` (`ac-sprint-2-frontend.md`)? | Mencegah error 404 saat integrasi MJ-131 dan MJ-118 serta menyelaraskan koleksi Postman. |
| **Q-124-02** | Frontend (Dika) & Backend (Syafii) | US-005 (`MJ-112`, `MJ-116`) | Panjang minimal komentar apakah **1 karakter** (sesuai migration `004` & `interaction.md`) atau **3 karakter** (sesuai `AC-005-P02`)? | Menentukan batas boundary test input komentar yang konsisten di UI, API, dan DB. |
| **Q-124-03** | Frontend (Dika) | US-005 (`MJ-112`) | `MJ-131` merujuk `AC-005-N04` tetapi belum ada di Bab 2.3. Mohon lengkapi `AC-005-N04` (misal gagal jaringan / `429` / komentar >500 karakter) dan tambahkan AC untuk **hapus komentar** (sesuai `MJ-115` & `DELETE /api/comments/:id`). | Memastikan seluruh fitur yang dibuat punya AC dan skenario uji resmi. |
| **Q-124-04** | Frontend (Dika) & Backend (Syafii) | US-010 (`MJ-112`) | Di `AC-010-P01`, mohon ubah referensi `created_at` menjadi `createdAt` sesuai `api-contract-mvp.md` (`GET /api/users/me`), pastikan perilaku ringkasan tracker di `/profile/` (`MJ-114`) masuk AC (termasuk kondisi 0 item), dan ubah URL produksi di `AC-010-N01` menjadi path `/profile/`. | Agar AC Profil sinkron dengan kontrak API yang sudah ada dan dapat dites di Staging. |
| **Q-124-05** | Frontend (Dika) | US-011 (`MJ-112`) | Mohon pastikan nama key `localStorage` resmi (`mojiji_theme` atau lainnya), tema default saat kunjungan pertama (belum ada `localStorage`), dan ganti tolok ukur `< 50 ms` pada `AC-011-P01` menjadi perubahan class `.dark`/`.light` seketika tanpa page reload. | Supaya verifikasi UI manual di `TC-S2-10` s.d. `TC-S2-12` objektif. |
| **Q-124-06** | Backend (Syafii) | US-005 & US-006 (`MJ-116`) | Apakah kode error HTTP `401` pada Sprint 2 mengikuti kontrak MVP (`UNAUTHORIZED`) atau diganti ke `UNAUTHENTICATED`? | Menjaga konsistensi assertion Postman lintas service. |
| **Q-124-07** | Backend (Syafii) & DBA (Ryan) | US-006 (`MJ-116`, `MJ-122`) | Mohon selaraskan kontrak `notification.md` dengan `rancangan-notification.md` dan Tabel 4.1 Frontend: nama schema (`notification_svc` vs `notification_service`), nama field waktu (`scheduledAt` vs `remindAt`/`remind_at`), dan bentuk status (`isSent` boolean vs `status: pending/sent/cancelled/failed`, serta ada tidaknya kolom `note`). | Mencegah error query SQL saat `notification-service` diimplementasikan. |
| **Q-124-08** | Backend (Syafii) | US-006 (`MJ-116`) | Pada `AC-006-05`, apakah batas penolakan waktu adalah `<= NOW()` atau `< NOW() + 1 menit`? | Menentukan data uji batas waktu (contoh: `T + 30 detik`). |
| **Q-124-09** | Backend (Syafii) & Frontend (Dika) | US-006 (`MJ-116`, `MJ-132`) | Mohon tambahkan AC untuk **pembatalan/penghapusan reminder** (`DELETE /api/notifications/reminders/:id`), **isolasi akses antar-pengguna (`404`)**, dan perilaku UI jika **browser tidak mendukung Web Push**. | Melengkapi skenario negatif dan keamanan dasar Sprint 2. |
| **Q-124-10** | Backend (Syafii) | `interaction.md` | Di `interaction.md`, contoh payload masih mencantumkan `updatedAt` dan schema `interaction_service`, padahal migration `004` memakai `interaction_svc` tanpa `updated_at`. Mohon diselaraskan. | Memastikan contoh kontrak sesuai tabel aktual di Supabase Staging. |

---

## 5. Penyelarasan ke Dokumen QA (`docs/qa/skenario-sprint2.md`)

Sebagai tindak lanjut sementara sambil menunggu konfirmasi `Q-124-01` s.d. `Q-124-10`:
1. Skenario `TC-S2-01` s/d `TC-S2-12` di `docs/qa/skenario-sprint2.md` sudah mencakup kasus dasar US-005, US-010, dan US-011, namun **masih perlu diperbarui** setelah diskusi `MJ-124` selesai untuk menyamakan:
   - Path endpoint komentar final (`TC-S2-02` & `TC-S2-04`)
   - Key `localStorage` tema (`TC-S2-11`)
   - Skenario hapus komentar & rate limit `429` (jika disetujui)
2. Skenario pengujian **US-006 (Manual Reminder)** akan ditambahkan/disesuaikan pada tiket pengujian berikutnya (`MJ-158` & paket regression `MJ-125`) setelah kontrak `notification.md` dan `rancangan-notification.md` disepakati.

---

## 6. Catatan Diskusi & Keputusan Final AC (Diisi Setelah Pembahasan Tim)

> [!NOTE]
> Bagian ini diisi **setelah** catatan review dibahas bersama Dika (Frontend), Syafii (Backend), dan Ryan (DBA), serta penulis telah memperbarui dokumen AC masing-masing.

| Tanggal | Dibahas Bersama | ID Pertanyaan | Keputusan Final Disepakati | Dokumen yang Diperbarui | Status |
|---|---|---|---|---|:---:|
| — | Dika, Syafii, Ryan, Nadia | `Q-124-01` s.d. `Q-124-10` | *Menunggu tanggapan & sinkronisasi penulis AC* | `ac-sprint-2-frontend.md`, `interaction.md`, `notification.md` | **Menunggu Diskusi** |
