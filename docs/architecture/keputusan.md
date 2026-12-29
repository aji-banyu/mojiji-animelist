---
title: "Catatan Keputusan Arsitektur & Pelajaran Teknis"
sidebar_label: "Keputusan Arsitektur (ADR)"
sidebar_position: 6
description: "Architecture Decision Records (ADR-01 hingga ADR-06), trade-off microservices, Next.js static export, Caddy, JWT Redis blacklist, Supabase pooler, dan pelajaran teknis."
tags: [architecture, adr, lessons-learned, backend, microservices, cache, security, docusaurus]
---

# Catatan Keputusan Arsitektur & Pelajaran Teknis

## 1. Informasi Dokumen

| Kolom | Nilai |
| :--- | :--- |
| **Proyek** | Mojiji AnimeList |
| **Pemilik** | Tim Backend & Arsitektur |
| **Rilis Acuan** | Production Final `v1.2.0` (`https://mojiji.web.id`) |
| **Target Pembaca** | Seluruh tim (Backend, Frontend, DBA, QA, DevOps, UI/UX) |

---

## 2. Keputusan Arsitektur Penting & Alasannya

### ADR-01: Microservices Domain + API Gateway Tunggal

* **Keputusan:** Memecah backend menjadi 6 layanan Node.js (Express 5) independen dalam satu monorepo (`api-gateway`, `user-service`, `catalog-service`, `tracker-service`, `interaction-service`, dan `notification-service`), dengan satu schema PostgreSQL terpisah per layanan ber-database (`user_service`, `tracker_service`, `interaction_service`, `notification_service`).
* **Pertimbangan & Alasan:**
  * Pemisahan batas domain memudahkan pembagian kerja Sprint 1–Sprint 2 tanpa saling mengunci proses rilis antar modul (misalnya katalog + Redis dapat di-cache terpisah dari transaksi tracker).
  * Setiap kontainer dibatasi memori `mem_limit: 96m` dan `NODE_OPTIONS="--max-old-space-size=64"` sehingga seluruh 13 kontainer (6 Staging + 6 Production + Caddy) tetap hanya memakai ~257 MiB pada VPS 2 GB RAM (`docs/deployment/ram.md`).
* **Konsekuensi (*Trade-off*):** Helper umum seperti konfigurasi pool PostgreSQL (`db.js`), klien Redis, dan middleware `x-internal-key` harus dikelola per direktori `services/*` karena setiap `Dockerfile` memakai build context foldernya masing-masing.

---

### ADR-02: Next.js Static Export (`output: "export"`) + Caddy Web Server

* **Keputusan:** Menggunakan mode *static export* pada `apps/web` (menghasilkan berkas HTML/JS/CSS statis murni di `out/`) dan menyajikannya langsung via Caddy tanpa kontainer Next.js runtime/SSR.
* **Pertimbangan & Alasan:**
  * VPS memiliki plafon RAM fisik 2 GB (~1.967 MB) yang juga menjalankan dua lingkungan backend penuh (Staging & Production). Menghilangkan dua proses Node.js SSR menghemat ratusan MiB RAM serta menyederhanakan artefak deploy menjadi transfer berkas statis di pipeline CI/CD.
  * Halaman detail dan jelajah mengandalkan parameter query (`/detail/?type=anime&id=...`) dan rendering klien (`useEffect` / `Suspense`) ke `/api/*`.
* **Konsekuensi (*Trade-off*):** Tidak tersedia Server-Side Rendering (SSR) maupun API Route Next.js; seluruh logika server-side dan proteksi rahasia dipusatkan sepenuhnya di API Gateway dan microservices backend.

---

### ADR-03: Caddy Reverse Proxy & Isolasi Jaringan Production vs Staging

* **Keputusan:** Menggunakan satu kontainer Caddy (`caddy:2-alpine`) sebagai terminasi HTTPS/TLS otomatis (Let's Encrypt) untuk `mojiji.web.id` dan `staging.mojiji.web.id`, sementara trafik internal antar-kontainer Production dipisahkan ke jaringan Docker eksternal `mojiji_prod_internal` dengan penamaan host eksplisit (`http://mojiji_<service>_server_production:500x`).
* **Pertimbangan & Alasan:**
  * Menghindari duplikasi setup Certbot/Nginx di VPS sempit dan memastikan satu pintu masuk seragam (`/api/*` menuju `api-gateway`, sisanya ke static files `/srv`).
  * Penamaan DNS jaringan default Compose sempat berpotensi menimbulkan konflik resolusi service antara kontainer Staging dan Production jika berada di bridge Docker yang sama; pemisahan `mojiji_prod_internal` memastikan Gateway Production tidak pernah salah me-route request ke kontainer Staging.
* **Konsekuensi (*Trade-off*):** Pengaturan jaringan `mojiji_prod_internal` dan `compose_default` harus dibuat sebagai *external networks* terlebih dahulu di VPS sebelum `docker compose up`.

---

### ADR-04: Sesi Cookie `HttpOnly` JWT, Anti-Spoofing Gateway, & Blacklist Token di Redis

* **Keputusan:** Autentikasi klien menggunakan cookie `HttpOnly`, `SameSite=Lax`, `Secure` (di Production/Staging) berisi JWT 7 hari dengan klaim unik `jti` (plus dukungan `Authorization: Bearer` untuk API client/Postman). Verifikasi sesi dan pencabutan token dilakukan di `api-gateway`, lalu diteruskan ke downstream lewat header tepercaya (`x-user-id`, `x-user-name`, `x-user-email`) yang diamankan dengan `x-internal-key` (**fail-closed** di `production`). Saat `POST /api/auth/logout`, token aktif dicabut ke blacklist Redis (`auth:revoked:jti:<jti>`) selama sisa masa berlakunya.
* **Pertimbangan & Alasan:**
  * Cookie `HttpOnly` melindungi token sesi dari pencurian via JavaScript/XSS di browser.
  * Gateway membersihkan header `x-user-*` dari luar sebelum mengekstrak JWT, sehingga klien eksternal tidak bisa memalsukan identitas pengguna (`SEC-01`).
  * Pengecekan blacklist Redis hanya dijalankan ketika request membawa JWT valid (0 perintah Redis untuk endpoint publik/healthcheck) dan bersifat *fail-open* bila Redis terputus agar gangguan cache tidak melumpuhkan seluruh API.
* **Konsekuensi (*Trade-off*):** Validasi autentikasi yang sebelumnya 100% *stateless* kini bergantung pada Redis untuk kasus pencabutan token pasca-logout, namun tetap terjaga ketahanannya lewat desain *fail-open*.

---

### ADR-05: Supabase PostgreSQL Session Pooler & Pool Ketat `max: 3` per Service

* **Keputusan:** Menggunakan PostgreSQL terkelola di Supabase lewat Session Pooler terpisah per lingkungan (Staging & Production), migrasi berurutan via **Dbmate** (`001` s.d. `008`), dan membatasi pool koneksi `pg` menjadi `max: 3` per microservice ber-DB (`4 x 3 = 12` koneksi maksimum per lingkungan) lengkap dengan `keepAlive`, `idleTimeoutMillis: 15000`, `connectionTimeoutMillis: 5000`, dan `1x` retry pada error jaringan transien.
* **Pertimbangan & Alasan:**
  * Paket gratis Supabase memiliki batas koneksi pooler yang ketat. Pembatasan `max: 3` mencegah error kehabisan slot koneksi saat ke-4 service berjalan serentak di Staging maupun Production.
  * Retry 1x (jeda `50 ms`) menahan error sesaat seperti `ECONNRESET` atau pemutusan socket pooler idle.
* **Konsekuensi (*Trade-off*):** Layanan tidak dapat menambah ukuran pool secara bebas di VPS ini tanpa meningkatkan tier database; seluruh query wajib efisien dan selalu berindeks serta menggunakan parameter SQL (`$1..$N`).

---

### ADR-06: Cache-Aside Upstash Redis & Ketahanan Tenrai API

* **Keputusan:** `catalog-service` menerapkan strategi *cache-aside* dengan **Upstash Redis** (isolasi `REDIS_KEY_PREFIX`: `mojiji_local:`, `mojiji_staging:`, `mojiji_prod:`), TTL bertingkat (`3600s` pencarian, `86400s` detail, `604800s` salinan `:stale`), pembatas antrean **`RateLimitedQueue(4)`** (maks 4 request/detik ke Tenrai), timeout `8000 ms`, `1x` retry hanya pada error jaringan/`5xx`/timeout, dan **tidak mengulang** `HTTP 429`.
* **Pertimbangan & Alasan:**
  * Menjaga pemakaian kuota gratis Upstash sangat hemat (~0,08% dari 500.000 commands/bulan) dan memangkas latensi berulang ke di bawah target NFR `< 300 ms` (`50–128 ms` `X-Cache: HIT`).
  * Melindungi aplikasi saat upstream Tenrai lambat atau limit tercapai dengan menyajikan `:stale` fallback (`X-Cache: STALE`) atau merespons `429 RATE_LIMITED` + header `Retry-After` secara bersih tanpa *retry storm*.
* **Konsekuensi (*Trade-off*):** Pembaruan data katalog dari upstream baru terlihat setelah TTL cache berakhir (1 jam untuk pencarian, 24 jam untuk detail).

---

## 3. Pelajaran Teknis Utama Selama Proyek

1. **Sinkronisasi Kontrak & Nilai Kanonikal Database Harus Dikunci Sejak Awal:**
   * Inkonsistensi nilai status `tracker_service.trackers` antara huruf besar (`WATCHING`, `PAUSED`) dan huruf kecil (`watching`, `on_hold`, `reading`) serta ketidakcocokan penamaan schema (`interaction_svc` vs `interaction_service`) sempat menimbulkan kegagalan constraint di awal Sprint 2.
   * Penyelarasan kontrak sejak dini dan migrasi normalisasi terstruktur (`005` & `006`) menghilangkan bug lintas layer Frontend–Backend–Database.
2. **Jangan Mendahului Pipeline Migrasi Secara Manual:**
   * Menjalankan migrasi SQL manual ke database staging/production sebelum commit masuk branch memicu benturan `schema_migrations_pkey` (`23505`) saat CI Dbmate berjalan otomatis. Seluruh migrasi wajib mengalir tunggal lewat repo (`develop`/`main`) + `pre-migration pg_dump`.
3. **Bedakan Kapan Sistem Harus *Fail-Closed* vs *Fail-Open*:**
   * Jalur otorisasi internal (`INTERNAL_KEY` di production) dan fallback penyimpanan komentar in-memory wajib bersifat **fail-closed** (menolak request / memaksa error DB terlihat, bukan diam-diam menulis data ke RAM yang akan hilang saat restart).
   * Sebaliknya, lapisan cache dan token revocation Redis wajib bersifat **fail-open** dengan timeout pendek dan `enableOfflineQueue: false` agar gangguan Redis tidak menjatuhkan API utama maupun menghabiskan memori Node.js.
4. **Pemisahan Gerbang `401` (Gateway) dan `403` (Internal Service) pada Rute Campuran:**
   * Pada endpoint dengan `GET` publik dan mutasi privat (`/api/comments*`), melewatkan permintaan mutasi tanpa login ke downstream service yang memakai `verifyInternalAccess` membuat tamu mendapat `403 FORBIDDEN` alih-alih `401 UNAUTHORIZED`. Penambahan middleware `requireAuthForMutations` di API Gateway menutup celah ini dengan rapi.
5. **Ketergantungan ke API Publik Eksternal di Pipeline CI Sangat Rentan terhadap Shared IP Rate Limit:**
   * Pemanggilan langsung ke `api.tenrai.org` dari runner CI (`ubuntu-latest` GitHub Actions) sesekali memicu `HTTP 429` pada uji regresi Newman ketika beberapa endpoint katalog (pencarian + detail yang memanggil `/full`, `/characters`, dan `/staff`) ditembak rapat dalam hitungan detik dari IP shared runner.
6. **Guard Entrypoint `if (require.main === module)` Sejak Awal Mempermudah Pengujian Otomatis:**
   * Memisahkan ekspor objek Express `app` dari `app.listen(...)` memastikan seluruh unit test dapat mengimpor aplikasi atau middleware dengan aman tanpa memicu port conflict maupun timer background worker yang menggantung di proses Node.js.

---

## 4. Hal yang Akan Diubah atau Ditingkatkan di Pengembangan Berikutnya

1. **Gunakan Mock / Replay Server Katalog di Pipeline CI `api-test`:**
   * Pada `.github/workflows/ci.yml`, `catalog-service` sebaiknya diarahkan ke mock server Tenrai lokal (atau rekaman HTTP deterministic) selama job Newman CI agar pipeline regresi tidak flaky terkena rate limit `429` IP publik runner GitHub Actions, sementara integrasi live `api.tenrai.org` cukup diuji di Staging/Production atau unit test terisolasi.
2. **Hemat Panggilan Parallel Tenrai pada ID Tidak Ditemukan (`404`):**
   * Pada `getCatalogDetail` (`catalog-service/src/services/tenraiClient.js`), ambil endpoint utama (`fetchDetailWithFullFallback`) terlebih dahulu sebelum memanggil `/characters` dan `/staff` agar item `404` tidak membakar 3–4 kuota request Tenrai secara paralel.
3. **Paket Shared Internal untuk Boilerplate Lintas Microservice:**
   * Menjadikan utilitas yang identik di 4–6 service (`config/db.js`, `middlewares/internalAuthMiddleware.js`, `services/tokenBlacklist.js`) sebagai paket internal npm workspaces (`packages/shared`) dengan penyesuaian build context Docker di root monorepo, sehingga pembaruan kebijakan pooler atau keamanan cukup diubah di satu tempat.
4. **Pengetatan Verifikasi Sertifikat TLS Penuh pada Klien Redis (`rejectUnauthorized: true`):**
   * Menghapus fallback `rejectUnauthorized: false` pada `rediss://` di `config/redis.js` setelah menyematkan validasi CA sertifikat resmi Upstash di environment container.
5. **Peningkatan Skalabilitas Jangka Panjang (Di Luar Free-Tier):**
   * Jika trafik melampaui 1 VPS 2 GB RAM, memisahkan *worker* scheduler pengingat (`notification-service`) ke proses/kontainer khusus dengan mekanisme *distributed lock* Redis agar penjadwal tidak mengirim duplikat saat replika service diperbanyak (*horizontal scaling*).
