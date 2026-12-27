---
title: "Laporan QA Final MOJIJI (MJ-212)"
sidebar_position: 21
tags: [qa, laporan-final, ac, nfr, bug-report, test-evidence, docusaurus]
---

# Laporan QA Final MOJIJI (MJ-212)

> **Tiket:** `MJ-212` — Laporan QA final  
> **Minggu:** 14 (Penutup & Evaluasi Akhir Proyek) | **Role:** QA (Nadia)  
> **Prasyarat:** `MJ-196` (Test Evidence akhir) & `MJ-211` (Smoke test final pasca-rilis)  
> **Lingkungan Uji:** MOJIJI Staging (`https://staging.mojiji.web.id`) & Production (`https://mojiji.web.id`)  
> **Status Rilis:** **LAYAK RILIS / SIAP PRESENTASI UAS (11/11 User Story LULUS, 7/7 NFR MEMENUHI, 0 Bug Blocker)**  
> **Tanggal Laporan:** 27 Desember 2026

---

## 1. Ringkasan Eksekutif & Cakupan Pengujian

Selama **Minggu 3 hingga Minggu 14**, tim Quality Assurance (QA) mengawal pengujian MOJIJI AnimeList dari tahap penyusunan skenario awal, verifikasi MVP Sprint 1 (UTS), pengembangan fitur lanjutan Sprint 2 + keputusan fitur Reminder, stabilisasi Production & Final Release Candidate (RC), hingga *smoke test* pasca-rilis final.

```mermaid
flowchart LR
    P1["M3–M5: Persiapan<br/>Skenario AC, DoD & Postman"] --> P2["M6–M8: MVP Sprint 1<br/>7 US MVP + NFR (UTS Live)"]
    P2 --> P3["M9–M11: Sprint 2 & RC<br/>US-005, 010, 011, 006 (GO)"]
    P3 --> P4["M12–M13: Prod & Final RC<br/>Uji Publik, AC Final & Evidence"]
    P4 --> P5["M14: Post-Release & Final<br/>MJ-211 (21/21) & MJ-212 Laporan Final"]
```

### Ruang Lingkup Pengujian Akhir
- **Cakupan Fungsional (`11 / 11` User Stories):**
  - **MVP Sprint 1 (`7 Story`):** `US-001` (Pencarian Anime/Manga), `US-002` (Login & Logout), `US-003` (Status Tracker), `US-004` (Progres `+1` Optimistis), `US-007` (Registrasi Akun), `US-008` (Detail Judul), dan `US-009` (Dashboard & Filter Tracker).
  - **Lanjutan Sprint 2 (`4 Story`):** `US-005` (Komentar), `US-010` (Profil Pengguna), `US-011` (Dark/Light Mode), dan `US-006` (Manual Reminder & Web Push — resmi diputuskan **LANJUT / GO** pada `MJ-160`).
- **Cakupan Non-Fungsional (`7 / 7` Aspek NFR PRD Bab 19):** Performa Redis Cache, Rate Limit Tenrai, Kapasitas RAM VPS & Kuota Free Tier, Keamanan & Isolasi Data, Transport HTTPS, Validasi Error Terstandar, dan Responsivitas UI Desktop/Mobile.
- **Permukaan Uji:** Antarmuka web statis (Desktop & Mobile HP) serta endpoint REST API melalui gateway (`Postman` / paket regression `tests/api/mojiji.postman_collection.json`), menggunakan akun uji dummy sementara yang dibersihkan di akhir sesi.

---

## 2. Rekap Hasil Pengujian Akhir (`MVP`, `Sprint 2`, `Final RC`, & `Post-Release`)

| Fase & Tiket | Lingkungan | Cakupan Pengujian | Hasil Aktual | Bug Blocker | Dokumen Acuan |
|---|---|---|---|:---:|---|
| **Sprint 1 / UTS** (`MJ-102`–`105`) | Staging & Production | 7 US MVP (`16` AC), E2E Desktop/HP, Postman Core API | **16/16 AC PASS**, **8/8 alur E2E**, **12/12 Postman PASS** | **0** | [`laporan-sprint1.md`](laporan-sprint1.md) |
| **Sprint 2 & RC** (`MJ-141`–`160`) | Staging RC (`v1.1.0-rc1`) | Fitur Sprint 2, Benchmark Cache, Reminder (`US-006`), RC | **12/12 Skenario**, **20/20 Cache &lt; 300 ms** (`79.7 ms`), **44/44 RC PASS** | **0** | [`laporan-sprint2.md`](laporan-sprint2.md) |
| **Verifikasi Production** (`MJ-177`–`179`) | Production (`mojiji.web.id`) | Smoke publik, E2E 25 langkah MVP + Sprint 2, monitoring bug | **24/25 langkah PASS** + `1` observasi (`OBS-PROD-01`), **0 blocker** | **0** | [`hasil-production.md`](hasil-production.md) |
| **Final RC & Sign-Off** (`MJ-194`–`196`) | Staging (`develop`) | Regression penuh Final RC, Verifikasi AC `11` US & `7` NFR, Evidence | **10/10 aset `200`**, **36/36 API PASS**, **11/11 US & 7/7 NFR LULUS** | **0** | [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md) |
| **Smoke Pasca-Rilis** (`MJ-211`) | Production (`mojiji.web.id`) | Verifikasi rilis akhir publik (`25 Des 2026`) | **10/10 rute statis & `/sw.js` `200`**, **21/21 alur inti PASS** | **0** | [`smoke-final-post-release.md`](smoke-final-post-release.md) |

### Ringkasan Kelulusan AC & NFR Akhir
1. **Acceptance Criteria (`11 / 11` User Stories — `LULUS 100%`):** Seluruh skenario positif dan negatif pada `US-001` s.d. `US-011` telah terverifikasi pada [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md).
2. **Performa Redis Cache (`MEMENUHI` — Target `&lt; 300 ms`):**
   - Benchmark 20 kata kunci (`MJ-143`): **20/20 lulus** dengan rata-rata **`79.7 ms`** (`50.8–144.0 ms`) dan **`0` error `429`**.
   - Verifikasi Final RC Staging (`MJ-194`): Detail ID `20` = **`50.3 ms`** (`X-Cache: HIT`).
   - Verifikasi Pasca-Rilis Production (`MJ-211`): Detail ID `20` = **`71.9 ms`** (`X-Cache: HIT`).
3. **Kapasitas Infrastruktur & Kuota (`MEMENUHI`):** Sesuai audit [`batas-hosting.md`](../deployment/batas-hosting.md) (`MJ-164` & pembaruan `v1.1.0` untuk `13` kontainer aktif bersamaan: 6 Staging + Caddy + 6 Production), beban RAM VPS berada di **`40.42%`** (`795 MB` used, `1.172 MB` available; jauh di bawah batas `75%` PRD), **Supabase `2.20%`** (`11 / 500 MB` per env), dan **Upstash Redis `0.08%`** (`420 / 500.000` commands/bulan).

---

## 3. Rekap Status Bug, Retest & Catatan Terbuka

> [!NOTE]
> Hingga laporan final ini disusun, terdapat **0 bug dengan tingkat Blocker/High/Medium yang terbuka**. Seluruh bug fungsional dari Sprint 1 dan Sprint 2 telah diperbaiki dan dinyatakan **CLOSED**.

### 3.1 Bug yang Sudah Ditutup (`CLOSED`)

| ID | Sumber | Tingkat | Ringkasan Masalah | Resolusi / PR | Hasil Retest Terakhir | Status |
|---|---|---:|---|---|---|---|
| **BUG-001** | `MJ-087` | Tinggi (Blocker) | `user-service` offline (`502 Bad Gateway`) saat login/register Staging | Perbaikan network & memori container (PR #256) | Login & Register Staging/Prod normal (`201`/`200`) | **CLOSED** |
| **BUG-002** | `MJ-069`/`087` | Sedang | Detail ID `999999999` sempat melempar HTTP `500` | Penanganan `NOT_FOUND` di `catalogController.js` (PR #198) | Mengembalikan `404 NOT_FOUND` di Staging & Prod | **CLOSED** |
| **BUG-003** | Sprint 1 | Rendah | Layout navbar mobile & static build font import turbopack | Penyesuaian CSS responsif & font (PR #258, #259) | Build statis `200 OK` & responsif HP/Desktop | **CLOSED** |
| **BUG-004** | `MJ-087` | Rendah | `baseUrl` environment Postman Staging & Production kosong | Pengisian URL resmi & paket collection (`MJ-104`, PR #240) | Environment & collection `tests/api/` siap ulang | **CLOSED** |
| **OBS-RC-01** | `MJ-159` | Rendah | `GET /api/catalog/health` sempat merespons `404` | Routing health di `MJ-172` (PR #476) | Merespons `200 OK` di Staging (`86.6 ms`) & Prod (`189.8 ms`) | **CLOSED** |

### 3.2 Observasi Non-Blocker yang Tercatat (`OPEN — Rendah / Dokumentasi`)

| ID | Sumber | Tingkat | Kondisi Aktual | Dampak ke Pengguna | Rencana / Tindak Lanjut Tim |
|---|---|---:|---|---|---|
| **OBS-PROD-01** | `MJ-178` & `MJ-211` | Rendah (Hardening) | Patch `MJ-189` (PR #484) sudah diverifikasi **PASS (`401 UNAUTHORIZED`) di Staging (`20 Des 2026`)**, namun pada uji pasca-rilis Production (`MJ-211`, `25 Des 2026`), replay manual cookie JWT lama setelah `POST /api/auth/logout` masih merespons `200 OK` (`56.4 ms`). | **Tidak mengganggu pengguna browser normal** karena browser menghapus cookie dari header `Set-Cookie` kedaluwarsa (`1970`). | Dibahas bersama DevOps/Backend untuk memastikan sinkronisasi image terbaru `api-gateway`/`user-service` ke Production bila diperlukan. |
| **OBS-CACHE-01** | `MJ-143` | Rendah | Pada uji burst `10` request bersamaan dalam `1 ms`, `6/10` request antre di koneksi TLS (`1140.5–1223.6 ms`), namun `0` error `429` dan pencarian normal `20/20 &lt; 300 ms`. | Pencarian UI sudah aman karena ada *debounce* pada input pencarian. | Pantau kuota bulanan Upstash menjelang demo. |
| **OBS-S2-02** | `MJ-142` | Rendah (Dok) | Folder `docs/qa/test-evidence/screenshots/` baru berisi `.gitkeep`; seluruh bukti teknis API & JSON tersensor sudah tersimpan lengkap di Markdown `test-evidence/`. | Tidak memengaruhi fungsi aplikasi. | Dapat dilengkapi tangkapan layar UI `.png` saat persiapan slide presentasi (`MJ-213`). |
| **OBS-REM-01** | `MJ-158` | Rendah (Verifikasi) | Endpoint `/sw.js`, `/public-key`, `POST /subscriptions`, `POST/DELETE /reminders`, dan cron worker 60 detik lulus di Staging & Production; pop-up OS Web Push Chrome interaktif belum tereksekusi via agent otomatis. | Layanan reminder dan pendaftaran izin berjalan di browser HTTPS. | Lakukan 1x demo klik izin notifikasi langsung di Chrome saat presentasi/latihan tim. |

---

## 4. Analisis Risiko Operasional & Mitigasi Menjelang UAS

Berdasarkan laporan [`batas-hosting.md`](../deployment/batas-hosting.md) dan hasil uji Production, berikut risiko operasional utama yang perlu dijaga tim agar demo/evaluasi akhir berjalan mulus:

| No | Risiko Operasional | Penyebab / Batas Paket Gratis | Mitigasi yang Harus Dijalankan Tim | PIC Utama |
|:--:|---|---|---|---|
| 1 | **Hibernasi Database Supabase (`Auto-Pause`)** | Proyek gratis Supabase berhenti otomatis bila tidak ada aktivitas selama **7 hari**. | DevOps/QA membuka aplikasi Production & Staging serta cek `/api/health` pada **H-1 dan H-2 jam sebelum presentasi UAS**. | DevOps (Aji) & QA (Nadia) |
| 2 | **Batas Upstream Tenrai API (`4 req/s`, `120/min`)** | API pihak ketiga bisa terkena *rate limit* jika diuji bersamaan oleh banyak peserta saat demo. | Sudah dimitigasi dengan `RateLimitedQueue(4)` + cache Redis (`X-Cache: HIT`); hindari spam pencarian berulang tanpa jeda saat demo. | Backend (Syafii) |
| 3 | **Kuota Upstash Redis (`500k` commands/bulan)** | Satu instance gratis dipakai bersama oleh Staging dan Production (prefix terpisah). | Cache sudah memakai TTL wajib dan blok `try-catch` *graceful fallback* sehingga aplikasi tetap berjalan meski Redis limit. | Backend & DevOps |
| 4 | **Kapasitas Disk & RAM VPS (`20 GB` Disk, `2 GB` RAM)** | Penumpukan image Docker lama saat deploy berulang dapat memenuhi disk NVMe (`aktual 40%`). | Jalankan `docker image prune -f` bila disk melewati `70%`, dan cek `free -m` / `docker stats --no-stream` sebelum demo. | DevOps (Aji) |

---

## 5. Lampiran Bukti Pengujian Lengkap (`docs/qa/`)

Seluruh bukti teknis terperinci tersedia dan dapat ditelusuri melalui tautan berikut:
1. **Verifikasi Akhir AC & NFR (`MJ-195`):** [`verifikasi-ac-final-nfr.md`](verifikasi-ac-final-nfr.md)
2. **Smoke Test Pasca-Rilis Production (`MJ-211`):** [`smoke-final-post-release.md`](smoke-final-post-release.md)
3. **Regression Penuh Final RC (`MJ-194`):** [`regression-final.md`](regression-final.md)
4. **Indeks Test Evidence Lengkap (`MJ-142` & `MJ-196`):** [`test-evidence/README.md`](test-evidence/README.md) dan [`test-evidence/evidence-nfr-dan-bug.md`](test-evidence/evidence-nfr-dan-bug.md)
5. **Pengujian Live Production (`MJ-177`–`179`):** [`smoke-production.md`](smoke-production.md), [`hasil-production.md`](hasil-production.md), [`monitoring-bug-production.md`](monitoring-bug-production.md)
6. **Bukti Postman & Paket Regression (`MJ-104` & `MJ-125`):** [`bukti-postman/README.md`](bukti-postman/README.md), [`paket-regression-postman.md`](paket-regression-postman.md)
7. **Benchmark Cache & Reminder (`MJ-143` & `MJ-158`):** [`performa-cache.md`](performa-cache.md), [`hasil-reminder.md`](hasil-reminder.md)
8. **Laporan Milestone Sebelumnya:** [`laporan-sprint1.md`](laporan-sprint1.md) & [`laporan-sprint2.md`](laporan-sprint2.md)

---

## 6. Kesimpulan & Poin Pembahasan Bersama Tim

1. **Keputusan Kualitas Akhir:** Aplikasi **MOJIJI AnimeList** dinyatakan **LULUS VERIFIKASI QA** (`11/11` User Stories, `7/7` NFR, `0` Bug Blocker) dan **siap dipresentasikan untuk evaluasi UAS**.
2. **Poin Sinkronisasi Tim (*MJ-212 Step 3*):**
   - Konfirmasi ke **DevOps (Aji)** / **Backend (Syafii)** terkait status sinkronisasi image `MJ-189` di Production (`OBS-PROD-01`), serta pengingat prosedur pemanasan Supabase (`keep-alive`) menjelang demo UAS.
   - Siapkan 1x demonstrasi interaktif izin notifikasi Chrome di URL `https://mojiji.web.id` saat latihan presentasi (`OBS-REM-01`).
3. **Langkah Berikutnya:** QA melanjutkan ke tiket penutup **`MJ-213`** (*Arsip Test Evidence dan ringkasan kontribusi*).
