---
title: "Retrospektif Tim & Arsip Board Kanban"
sidebar_position: 4
tags: [prd, retrospektif, kanban, kontribusi, evaluasi, final-sprint]
---

# Retrospektif Tim & Arsip Board Kanban

Dokumen ini merangkum hasil evaluasi retrospektif lintas-peran proyek **Mojiji AnimeList** sepanjang **Minggu 3 hingga Minggu 14** (Sprint 1, Sprint 2, dan Final Sprint) sekaligus menyajikan arsip resmi papan Kanban dan bukti kontribusi terukur dari seluruh 6 anggota tim pasca-rilis final **`v1.2.0`** pada `https://mojiji.web.id`.

---

## 1. Ringkasan Pencapaian Akhir Proyek

* **Versi Rilis Final:** **`v1.2.0`** (`main` `9778576`, PR `#506`, `Production Pipeline #8` success, `29 Desember 2026`).
* **URL Publik Aktif:** Production [`https://mojiji.web.id`](https://mojiji.web.id) & Staging [`https://staging.mojiji.web.id`](https://staging.mojiji.web.id) (HTTPS Let's Encrypt aktif).
* **Ketercapaian Fitur & Kualitas:** **`11/11` User Story** (`US-001` s.d. `US-011`, termasuk `US-006` Manual Reminder Web Push) dan **`7/7` NFR** lulus verifikasi QA dengan **`0` bug blocker** (`docs/qa/laporan-qa-final.md`).
* **Efisiensi Infrastruktur:** Total **13 kontainer** (6 Staging + 6 Production + Caddy) berjalan serentak di 1 VPS 2 GB RAM hanya dengan konsumsi **`257.41 MiB`** (RAM host **`40.42%`**, jauh di bawah batas `75%` PRD), pencarian ter-cache **`257 ms`** (`< 300 ms`), dan **`0` secret leak** pada `409` berkas ter-track.

---

## 2. Retrospektif Tim Lintas-Peran (Minggu 3 s.d. Minggu 14)

### A. Apa yang Berjalan Baik (*Keep*)
1. **Arsitektur Ringan & Disiplin *Zero-Build on VPS*:** Keputusan menggabungkan Next.js *static export* (`output: "export"`), Caddy reverse proxy, dan 6 microservice Express berbatas memori (`mem_limit: 96m`, heap V8 `64 MB`) membuat Staging dan Production beroperasi penuh secara bersamaan (*Always-On*) tanpa pernah kehabisan RAM di VPS 2 GB.
2. **Otomasi CI/CD & Pengujian Regresi Berkelanjutan:** Pipeline GitHub Actions (`ci.yml`, `staging.yml`, `production.yml`, `health-monitor.yml`) berhasil menjalankan lint, unit test, migrasi Dbmate, `23` skenario regression Postman/Newman, pre-migration backup `pg_dump`, healthcheck fail-closed, dan auto-rollback tanpa intervensi manual berisiko.
3. **Pengelolaan Kualitas & Ketahanan Lintas-Layer:** Lapisan cache Upstash Redis (`RateLimitedQueue(4)` + fallback `:stale`) menjaga performa pencarian `< 300 ms` tanpa terkena limit Tenrai API; validasi sesi terpusat (`HttpOnly` cookie + `x-internal-key` fail-closed + pencabutan JWT di Redis saat logout pada `MJ-189`) menutup celah keamanan pasca-audit QA.
4. **Kolaborasi Dokumentasi Terstandarisasi:** Seluruh peran menghasilkan dokumentasi teknis Docusaurus-ready di `docs/` (API, arsitektur/ADR, kamus data & migrasi, operasional/runbook deployment, PRD & Plan vs Actual, serta Test Evidence QA).

### B. Apa yang Kurang Baik / Kendala yang Dihadapi (*Problems*)
1. **Ketidakselarasan Kontrak Data Awal Sprint 2:** Perbedaan penamaan nilai enum status (`WATCHING` vs `watching`, `on_hold`, `reading`) dan nama schema (`interaction_svc` vs `interaction_service`) sempat menimbulkan kegagalan constraint di awal Sprint 2 sebelum diselesaikan melalui migrasi normalisasi (`005` & `006`).
2. **Eksekusi Migrasi Manual di Luar Pipeline:** Percobaan menjalankan migrasi SQL manual sebelum PR masuk branch sempat memicu konflik `schema_migrations_pkey` (`23505`) saat pipeline Dbmate otomatis berjalan di Staging.
3. **Penumpukan Integrasi Menjelang Akhir Sprint:** Beberapa PR integrasi Frontend masuk berdekatan di akhir Sprint 2 sehingga ruang pengujian QA menjadi sempit dan beberapa tiket dokumentasi/presentasi non-blocker UI/UX tertunda hingga akhir Final Sprint.
4. **Sinkronisasi Administratif Penutupan Issue GitHub:** Sebanyak `10` issue lama (DBA `8`, Frontend `2`) yang artefak dan PR-nya sudah ter-merge ke `develop` tidak langsung tertaut kata kunci `Closes #<nomor>` sehingga tetap tercatat `open` di tab GitHub Issues meski pekerjaannya sudah selesai (sedangkan QA, Backend, dan DevOps sudah 100% tertutup rapi).
5. **Ketergantungan Upstream Eksternal pada Runner CI:** Pemanggilan langsung Tenrai API dari IP bersama runner GitHub Actions sesekali memicu respons `HTTP 429` saat pengujian Newman berjalan rapat.

### C. Rencana Perbaikan untuk Proyek Berikutnya (*Try / Action Items*)

| No | Area Perbaikan | Aksi Konkret yang Diterapkan | Dampak yang Diharapkan |
| :---: | :--- | :--- | :--- |
| 1 | **Kontrak Skema & API** | Kunci penamaan schema DB, enum kanonik (*lowercase*), dan kontrak JSON sebelum baris kode pertama ditulis, disertai validasi otomatis di unit test. | Menghilangkan bug mismatch Frontend, Backend, dan Database sejak hari pertama. |
| 2 | **Single Source of Truth Migrasi** | Larang total eksekusi DDL manual ke Staging/Production; seluruh perubahan skema wajib melalui berkas migrasi di repo + pre-migration `pg_dump` di CI/CD. | Nol benturan `schema_migrations` dan keamanan data 100% terjaga. |
| 3 | **Sinkronisasi PR & Kanban Otomatis** | Wajibkan baris `Closes #<nomor-issue>` di template PR (`.github/PULL_REQUEST_TEMPLATE.md`) agar issue dan kartu papan otomatis berpindah ke **Done** saat PR di-merge. | Status papan Kanban selalu 100% akurat secara real-time tanpa kerja administratif ganda. |
| 4 | **Feature Freeze & Batch PR Kecil** | Terapkan *feature freeze* minimal H-2 sebelum jadwal QA dan pecah PR integrasi menjadi batch kecil harian. | QA dapat menguji bertahap dan memberi umpan balik lebih dini. |
| 5 | **Isolasi Uji CI dari Rate Limit Eksternal** | Gunakan mock/stub deterministik untuk upstream publik pada job CI rutin, sementara pengujian live upstream dijalankan pada smoke test Staging/Production terjadwal. | Pipeline CI 100% stabil dan kebal terhadap rate limit IP shared runner. |

---

## 3. Arsip Board Kanban & Bukti Kontribusi Anggota Tim

### A. Ekspor Lengkap Arsip Tiket Kanban (`237` Issues)
Seluruh daftar lengkap **`237` GitHub Issues / kartu papan Kanban** (diurutkan berdasarkan nomor tiket `MJ-001` s.d. `MJ-216`, lengkap dengan nomor issue, judul, status `open`/`closed`, label peran, assignee, tanggal dibuat, tanggal ditutup, dan tautan GitHub asli) disimpan dalam format CSV standar pada:

* **Berkas Ekspor Mentah:** [`docs/prd/arsip-board-kanban.csv`](arsip-board-kanban.csv) *(UTF-8 BOM, siap dibuka langsung di Microsoft Excel / Google Sheets sebagai lampiran bukti kontribusi evaluasi UAS).*

### B. Ringkasan Status Tiket Kanban per Peran (`29 Desember 2026`, Sinkronisasi Pasca-`MJ-206`)

| Label Peran | Total Tiket | Closed (Selesai) | Open | Catatan Verifikasi |
| :--- | :---: | :---: | :---: | :--- |
| **`role:qa`** | `37` | `37` | `0` | **100% selesai & ditutup.** |
| **`role:backend`** | `40` | `40` | `0` | **100% selesai & ditutup** (termasuk cek akhir Production `MJ-206`, `PR #510`). |
| **`role:devops`** | `40` | `40` | `0` | **100% selesai & ditutup** (termasuk `MJ-214`, `MJ-215`, `MJ-216`, tag `v1.2.0`). |
| **`role:frontend`** | `40` | `37` | `3` | `MJ-152` & `MJ-170` sudah terselesaikan di RC; tersisa cek pasca-rilis `MJ-203`. |
| **`role:dba`** | `23` | `15` | `8` | Seluruh 8 issue Sprint 2 (`#433`–`#440`) sudah selesai secara artefak & diverifikasi pada `PR #491`–`#495` (`MJ-174`–`176`, `MJ-192`–`193`, `MJ-210`). |
| **`role:uiux`** | `36` | `20` | `16` | 8 dokumen desain dasar tersedia di `docs/ui-ux/`; sisa 16 issue dokumentasi/presentasi akhir bersifat non-blocker. |
| **Fondasi / Umum (`unassigned`)** | `21` | `21` | `0` | **100% selesai & ditutup.** |
| **Total Keseluruhan** | **`237`** | **`210`** | **`27`** | **`88.6%` closed di GitHub** (`220/237` atau `92.8%` selesai secara artefak termasuk `10` issue lama yang sudah selesai: DBA `8`, FE `2`). |

### C. Bukti Kontribusi Terukur per Anggota Tim (`6/6` Anggota Aktif)

Berdasarkan data langsung GitHub API repositori `aji-banyu/mojiji-animelist` per `29 Desember 2026` (**`260` Pull Requests**, `0` PR terbuka, **`513` commits kontributor terindeks**):

| Anggota Tim | Akun GitHub | Peran Utama | Total PR | Total Commit | Bukti Artefak Utama di Repositori |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Aji** | [`@aji-banyu`](https://github.com/aji-banyu) | DevOps Engineer & Admin | `99` | `228` | `infra/` (Caddy, Compose dev/staging/prod, skrip deploy/rollback/health), `.github/workflows/` (6 pipeline CI/CD), `docs/deployment/` (17 dok), 5 tag rilis (`v1.0.0-mvp` s.d. `v1.2.0`), `README.md` & `docs/prd/` |
| **Syafii** | [`@spycy123`](https://github.com/spycy123) | Backend Developer | `56` | `115` | 6 microservices Express (`services/*`), JWT HttpOnly + Redis blacklist (`MJ-189`), `RateLimitedQueue` Tenrai, unit test lintas-service, `docs/api/` (termasuk `cek-akhir-production.md` `MJ-206`) & `docs/architecture/keputusan.md` |
| **Nadia** | [`@nadiapatricia101`](https://github.com/nadiapatricia101) | Quality Assurance (QA) | `39` | `65` | `tests/api/mojiji.postman_collection.json` (23 skenario regression), `docs/qa/` (48 berkas: skenario, benchmark cache, hasil Staging/Production, Test Evidence, & `laporan-qa-final.md`) |
| **Andika** | [`@andika-as`](https://github.com/andika-as) | Frontend Developer | `38` | `64` | `apps/web/` (Next.js 15 static export, UI Katalog/Detail/Tracker/Profil/Komentar/Reminder, Service Worker `/sw.js`, Optimistic UI, Dark/Light mode), panduan pengguna |
| **Ryan** | [`@Muhammad-RYAN-Alfauzi`](https://github.com/Muhammad-RYAN-Alfauzi) | Database Administrator (DBA) | `22` | `35` | `database/migrations/` (8 migrasi Dbmate multi-schema), `database/seeds/`, `docs/database/` (18 berkas: kamus data, review migrasi, verifikasi Production, panduan ekspor) |
| **Ichsan** | [`@massan19`](https://github.com/massan19) | UI/UX Designer | `6` | `6` | `docs/ui-ux/` (8 berkas: style guide, design tokens, user flow, spesifikasi komponen & tema) |

---

## 4. Prosedur Pengarsipan Papan GitHub Projects

Untuk menjaga integritas bukti kerja tim saat evaluasi akhir UAS:
1. Pastikan seluruh kartu tiket yang sudah merged (termasuk `MJ-214`, `MJ-215`, dan `MJ-216`) berada di kolom **Done** pada papan **GitHub Projects ("Mojiji Kanban")**.
2. Simpan tautan arsip CSV [`docs/prd/arsip-board-kanban.csv`](arsip-board-kanban.csv) dan halaman ini sebagai lampiran resmi laporan akhir.
3. Jangan menghapus papan GitHub Projects atau issue tertutup; ubah status papan menjadi **Closed / Read-only Archive** hanya setelah sesi penilaian UAS selesai seluruhnya.

---
*Dokumen ini dikelola oleh Aji (DevOps Engineer) sebagai pemenuhan Acceptance Criteria tiket penutup **MJ-216** (Minggu 14).*
