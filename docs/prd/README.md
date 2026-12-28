---
title: "Product Requirement Document (PRD): MOJIJI"
sidebar_position: 1
tags: [prd, requirements, user-stories, acceptance-criteria, plan-vs-actual]
---

# Product Requirement Document (PRD): MOJIJI

Dokumen ini merupakan intisari spesifikasi kebutuhan produk yang diselaraskan 100% dengan **Mini PRD: MOJIJI (Web Tracking Anime & Manga) Revisi 4 (Versi 1.4, Minggu 3)**. Berkas dokumen induk lengkap dalam format OpenXML tersedia di [Mini_PRD_MOJIJI.docx](./Mini_PRD_MOJIJI.docx).

---

## 1. Identitas Produk
* **Nama Aplikasi:** MOJIJI (Web Tracking Anime & Manga)
* **Mata Kuliah:** Pemrograman Web Framework (Semester 5, STMIK Bina Patria)
* **Dosen Pengampu:** Joni Rodito, S.Kom
* **Fungsi Utama:** Jurnal pelacak pribadi untuk memantau status dan progres episode tontonan anime serta chapter bacaan manga dengan 1–2 klik.

---

## 2. Matriks User Story (Berdasarkan PRD Bagian 13)

Format penulisan User Story: *Sebagai [user], saya ingin [kebutuhan], sehingga [manfaat].*

| ID | User Story | Kategori MoSCoW | Sprint Rilis | Status Ketercapaian |
| :--- | :--- | :---: | :---: | :---: |
| **US-001** | Sebagai pengguna, saya ingin mencari anime atau manga, sehingga saya dapat menemukan informasinya. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-002** | Sebagai pengguna, saya ingin login dan logout, sehingga data tracker saya aman dan tersimpan di akun saya. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-003** | Sebagai pengguna, saya ingin mengubah status (Plan, Watching/Reading, Completed, On Hold, Dropped), sehingga saya tahu progres saya. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-004** | Sebagai pengguna, saya ingin menambah progres dengan tombol "+1", sehingga pencatatan lebih cepat. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-005** | Sebagai pengguna, saya ingin menulis komentar, sehingga saya dapat membagikan opini saya. | Should Have | Sprint 2 | **Selesai 100% (Live `v1.1.0` & Lulus QA `MJ-195`)** |
| **US-006** | Sebagai pengguna, saya ingin mengatur pengingat manual, sehingga saya tidak lupa jadwal menonton atau membaca. | Could Have | Sprint 2 | **Selesai 100% (`GO` — Live `v1.1.0` & Lulus QA `MJ-195`)** |
| **US-007** | Sebagai pengunjung, saya ingin mendaftar akun, sehingga saya dapat memakai fitur tracker. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-008** | Sebagai pengguna, saya ingin melihat detail anime/manga, sehingga saya tahu sinopsis, skor, dan jumlah episode/chapter. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-009** | Sebagai pengguna, saya ingin melihat daftar tracker saya, sehingga saya dapat memantau semua progres di satu tempat. | **Must Have** | Sprint 1 (UTS) | **Selesai 100% (Live `v1.0.0-mvp`)** |
| **US-010** | Sebagai pengguna, saya ingin melihat profil saya, sehingga saya tahu informasi akun saya. | Should Have | Sprint 2 | **Selesai 100% (Live `v1.1.0` & Lulus QA `MJ-195`)** |
| **US-011** | Sebagai pengguna, saya ingin mengganti tema terang atau gelap, sehingga tampilan nyaman di mata. | Should Have | Sprint 2 | **Selesai 100% (Live `v1.1.0` & Lulus QA `MJ-195`)** |

---

## 3. Acceptance Criteria MVP (Berdasarkan PRD Bagian 14)

### US-007: Register
* **Positive:** Given pengunjung belum punya akun; When mengisi username, email, dan password (minimal 8 karakter) dengan benar; Then akun dibuat dan pengguna diarahkan ke halaman login.
* **Negative:** Given email sudah terdaftar; When pengunjung mendaftar dengan email itu; Then sistem menolak dan menampilkan pesan error.

### US-002: Login & Logout
* **Positive:** Given user memiliki akun; When user memasukkan email dan password yang benar; Then user berhasil masuk ke dashboard (sesi tersimpan via Cookie HttpOnly).
* **Negative:** Given password yang dimasukkan salah; When user mencoba login; Then sistem menolak login dan menampilkan pesan error.

### US-001: Pencarian (Catalog Search)
* **Positive:** Given pengguna berada di halaman pencarian; When mengetik judul (misal: "Naruto") dan memilih tipe; Then daftar hasil dari Tenrai API tampil cepat via Redis cache (< 300 ms).
* **Negative:** Given kata kunci tidak ada hasilnya atau Tenrai tidak bisa dihubungi; When pengguna mencari; Then tampil pesan yang jelas ("Tidak ada hasil") dan aplikasi tidak error.

### US-008: Detail Anime/Manga
* **Positive:** Given pengguna memilih satu hasil pencarian; When halaman detail dibuka; Then tampil judul, gambar, sinopsis, skor, dan jumlah episode/chapter.
* **Negative:** Given judul tidak ditemukan; When membuka detail; Then tampil pesan ramah, bukan layar kosong.

### US-003: Ubah Status Tracker
* **Positive:** Given user sudah login; When user memilih status pada sebuah judul (Watching, Plan, Completed, Dropped); Then status tersimpan di Supabase dan muncul di tracker sesuai statusnya.
* **Negative:** Given user belum login; When user mencoba mengubah status; Then user diarahkan ke halaman login.

### US-004: Tambah Progres (+1)
* **Positive:** Given status Watching dan episode saat ini 4; When user menekan tombol "+1"; Then angka langsung menjadi 5 dan tersimpan secara instan.
* **Negative:** Given penyimpanan gagal; When user menekan "+1"; Then angka kembali ke semula dan muncul pesan error ramah.

### US-009: Dashboard / Daftar Tracker
* **Positive:** Given user login dan memiliki data tracker; When user membuka halaman tracker; Then daftar tracker miliknya tampil dan dapat disaring per status.
* **Negative:** Given user mencoba membuka tracker milik orang lain; When permintaan dikirim; Then sistem menolaknya secara aman.

---

## 4. Evaluasi Rencana vs Realisasi (Plan vs Actual - PRD Bagian 21)

Tabel evaluasi baseline PRD yang diperbarui pada akhir setiap sprint:

| Fase Sprint | Rencana Fitur (Plan) | Realisasi Aktual (Actual) | Alasan & Analisis (Reason) |
| :--- | :--- | :--- | :--- |
| **Sprint 1 (UTS)** | Register, Login, Pencarian, Detail, Tracker | **Selesai 100% (`US-001`, `US-002`, `US-003`, `US-004`, `US-007`, `US-008`, `US-009`) & Live di Produksi (`https://mojiji.web.id`, tag `v1.0.0-mvp`).** Seluruh Acceptance Criteria terverifikasi lulus via pengujian otomatis Postman Newman Staging dan Produksi. | **Tercapai tepat waktu.** Optimasi reverse proxy dinamis & Next.js static export terbukti sangat efisien pada VPS 2 GB RAM (beban 4 service MVP + Caddy hanya ~91.6 MiB). |
| **Sprint 2** | Komentar, Profil, Dark/Light Mode, Reminder | **Selesai 100% di Staging RC (`US-005`, `US-010`, `US-011`, dan `US-006` Manual Reminder Web Push) pada `https://staging.mojiji.web.id` (tag `v1.1.0-rc1`).** Seluruh 6 microservice berjalan sehat (`healthy`, RAM host 39.91% untuk 11 kontainer Staging + Production), lulus uji QA `MJ-141` (12/12), `MJ-143` (20/20 < 300 ms), `MJ-158` (Reminder), `MJ-159` (44/44 RC, 0 bug blocker), serta `MJ-160` dengan keputusan resmi Reminder: **LANJUT (GO)** menuju Production. | **Tercapai sesuai target ruang lingkup Sprint 2.** Kendala teknis lintas-peran berhasil diselesaikan sebelum *freeze* RC: penyelarasan enum status database ke *canonical lowercase* (migrasi `005`), pemisahan pasangan kunci VAPID Staging & Production (`MJ-145`), integrasi 23 skenario regression Postman penuh di CI (`MJ-146`), hardening header Caddy/SSH & patch dependensi `npm audit` (`MJ-162`), serta audit kuota *free hosting* (`MJ-164`). |
| **Final Sprint (UAS)** | Deployment dan stabilization | **Rilis Final Product `v1.2.0` (`MJ-214`, PR `#506` / `9778576`) telah live di Production (`https://mojiji.web.id`) berdampingan dengan Staging (`https://staging.mojiji.web.id`, tag `v1.2.0-rc`) mencakup seluruh 6 microservices + frontend statis (`US-001` s.d. `US-011`), HTTPS aktif, migrasi `001–008` sinkron, isolasi jaringan `mojiji_prod_internal`, guard `PROD_INTERNAL_KEY`, pencabutan token JWT di Redis saat logout (`MJ-189`), backup `pg_dump` otomatis, dan pemantauan berkala `health-monitor.yml` setiap 6 jam.** Stabilisasi Frontend (`MJ-168`–`170`, `MJ-186`–`188`, `MJ-204`–`205`), Backend (`MJ-171`–`173`, `MJ-189`–`191`, `MJ-207`–`208`), DBA (`MJ-174`–`176`, `MJ-192`–`193`, `MJ-210`: `8/8` migrasi, `30` constraint aktif, `11.36 MB`, seed demo & panduan ekspor), QA (`MJ-177`–`179`, `MJ-194`–`196`, `MJ-211`–`213`: `11/11` User Story & `7/7` NFR lulus, `0` bug blocker), serta DevOps (`MJ-180`–`183`, `MJ-197`–`200`, `MJ-214`–`215`) selesai dengan beban 13 kontainer `257.41 MiB` (RAM host `40.42%`, jauh di bawah batas `75%`) dan `10/10` endpoint smoke test Production `v1.2.0` lulus `200 OK` (cached search `257 ms`). | **Tercapai penuh pada seluruh jalur engineering, database, QA, dan rilis Production final `v1.2.0`.** Seluruh hambatan teknis (`pg_dump` env parsing, `PROD_INTERNAL_KEY`, isolasi DNS `mojiji_prod_internal`, dan `OBS-PROD-01` JWT Redis revocation) telah diselesaikan dan aktif di Production (`Production Pipeline #8` sukses). Audit akhir repositori & papan (`MJ-215`) memastikan `0` secret leak, `9/9` Success Criteria terpenuhi/dijelaskan, dan seluruh 6 anggota tim memiliki kontribusi commit terverifikasi; sisa langkah penutup non-blocker adalah retrospektif & arsip Kanban (`MJ-216`), penutupan administratif issue lama, serta presentasi/arsip UI/UX (`docs/ui-ux/`). |

---

## 5. Catatan Sprint Review Sprint 2 & Perbaikan Proses untuk Final Sprint

Berdasarkan hasil demo Staging RC (`v1.1.0-rc1`) dan laporan penutupan pengujian QA (`docs/qa/laporan-sprint2.md` — `MJ-160`), berikut rangkuman evaluasi proses kerja tim Sprint 2 untuk perbaikan di **Final Sprint (Minggu 12–14)**:

### A. Hal yang Berjalan Baik di Sprint 2
1. **Keputusan Fitur `US-006` (Manual Reminder Web Push):** Berhasil diselesaikan end-to-end (migrasi `007`, worker polling 60 detik, pasangan kunci VAPID terpisah, halaman `/reminder/`, dan Service Worker `/sw.js`) sehingga diputuskan **LANJUT (GO)** masuk rilis Production Sprint 2 (`MJ-180`).
2. **Stabilitas Infrastruktur 6 Microservices:** Ekspansi dari 4 menjadi 6 microservice di VPS 2 GB RAM hanya mengonsumsi **124.99 MiB** (Staging + Caddy) dan **246.61 MiB** total saat berjalan serentak dengan Production (RAM host 39.91%, Swap 1 MB), sehingga Staging tetap beroperasi dalam **Mode A (Always-On)**.
3. **Otomasi Kualitas di CI/CD:** Pipeline `.github/workflows/ci.yml` kini otomatis menyalakan PostgreSQL, Redis, menjalankan 7 migrasi Dbmate, 6 microservice, serta 23 skenario regression Postman dalam ~53 detik dengan laporan HTML artifact.

### B. Evaluasi Kendala & Rencana Perbaikan Proses (Final Sprint Minggu 12–14)

| Area Proses | Kendala yang Terjadi di Sprint 2 | Perbaikan Proses untuk Final Sprint (Minggu 12–14) | PIC Utama |
| :--- | :--- | :--- | :--- |
| **Sinkronisasi Integrasi Frontend–QA** | Pengujian QA (`MJ-141`, `MJ-158`, `MJ-159`) sempat tertahan di akhir Minggu 10 karena integrasi Frontend (`MJ-131`–`133`, `MJ-150`) baru masuk serentak di Minggu 11. | Terapkan *feature freeze* lebih awal (H-2 sebelum batas pengujian QA) dan pecah PR Frontend menjadi *batch* kecil agar QA dapat menguji bertahap. | Frontend (Andika) & QA (Nadia) |
| **Bukti Uji Visual & Pop-up Browser** | Laporan QA (`OBS-S2-02` & `OBS-REM-01`) mencatat perlunya kelengkapan tangkapan layar `.png` dan 1x verifikasi pop-up notifikasi Chrome nyata. | Lengkapi verifikasi pop-up notifikasi langsung di Production (`MJ-178`) dan kumpulkan seluruh bukti tangkapan layar UI/Postman pada `MJ-196`. | QA (Nadia) |
| **Kelengkapan Dokumentasi Lintas Role** | Artefak dokumentasi desain Minggu 11 (`docs/ui-ux/`) belum ter-commit ke repositori bersamaan dengan penutupan RC. | Pastikan seluruh pembaruan dokumentasi (UI/UX, API, DB, QA, Deployment) di-commit ke repositori sebelum *Final RC* (`MJ-197`) untuk kesiapan portal Docusaurus. | UI/UX (Ichsan) & Semua Role |
| **Kesiapan Rilis Production (`MJ-180`)** | Production akan menerima 2 service baru (`interaction`, `notification`) dan migrasi baru (`004`–`007`). | Wajib menyelesaikan checklist prasyarat `MJ-168` (Frontend build prod & SW) dan `MJ-174` (DBA review migrasi prod) sebelum merge `develop` ke `main`, diikuti backup `pg_dump` otomatis dan smoke test `MJ-177`. | DevOps (Aji), DBA (Ryan), Frontend (Andika) |

---

## 6. Kesiapan Rilis Final & Checklist Success Criteria

Evaluasi akhir terhadap **Success Criteria PRD Bagian 20** dan syarat rilis (`tiket Done`, `dokumen`, `tidak ada secret`, `kesiapan backup`) didokumentasikan secara lengkap pada [`docs/deployment/checklist-rilis.md`](../deployment/checklist-rilis.md) untuk dibahas bersama seluruh anggota tim menjelang tag Final RC (`MJ-197`) dan rilis penutup Minggu 14 (`MJ-214`).
