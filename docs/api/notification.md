---
title: "Kontrak API Notification Service & AC Reminder (MJ-116)"
sidebar_position: 6
tags: [backend, api, notification, reminder, web-push, sprint-2, docusaurus]
---

# Kontrak API Notification Service & AC Reminder

* **Tiket Terkait:** MJ-116 (AC US-006 & Kontrak API Sprint 2) & MJ-124 (Sinkronisasi Review QA)
* **Fitur / Lingkup:** US-006 (Pengingat Manual / Manual Reminder & Web Push Notification)
* **Status Dokumen:** Tersinkronisasi dengan Review QA (`MJ-124`), AC Frontend, & Migrasi DBA `007` (`MJ-138`)
* **Pemilik Dokumen:** Syafii (Backend)
* **Reviewer:** Dika (Frontend), Nadia (QA), Ryan (DBA), Aji (DevOps)
* **Port Layanan (Lokal):** `services/notification-service` (Port `4005`), diakses publik via API Gateway pada rute `/api/notifications/*`

---

## 1. Kriteria Penerimaan (Acceptance Criteria) US-006 — Manual Reminder

> **Formulasi User Story:**  
> *"Sebagai pengguna, saya ingin mengatur pengingat manual, sehingga saya tidak lupa jadwal menonton anime atau membaca komik manga."*

Berikut adalah kriteria penerimaan terukur yang disepakati untuk memverifikasi fitur pengingat (Reminder):

### 1.1 Kasus Positif (Positive Scenarios)

* **AC-006-01 (Permintaan Izin Notifikasi Browser):**  
  * **Given:** Pengguna yang telah login membuka modal/dialog *"Atur Pengingat"* pada halaman detail anime/manga.
  * **When:** Pengguna mengklik tombol *"Aktifkan Notifikasi"*.
  * **Then:** Browser menampilkan dialog sistem perizinan notifikasi (`Notification.requestPermission()`).
  * **And:** Jika pengguna memilih *"Allow / Izinkan"*, Frontend memperoleh objek `PushSubscription` dan mengirimkannya ke `POST /api/notifications/subscriptions`. Server merespons `201 Created` dan menyimpan token endpoint tersebut.

* **AC-006-02 (Penjadwalan Pengingat Sukses — Diselaraskan `Q-124-07`):**  
  * **Given:** Izin notifikasi browser telah aktif (`Notification.permission === 'granted'`).
  * **When:** Pengguna memilih tanggal dan jam minimal 1 menit di masa depan (`remindAt >= NOW() + 1 minute`) serta mengisi catatan opsional (`message`, boleh dikosongkan), lalu mengklik tombol *"Simpan Pengingat"*.
  * **Then:** Permintaan dikirim ke `POST /api/notifications/reminders` dan server mengembalikan HTTP `201 Created` dengan objek data pengingat berstatus `'pending'`.

* **AC-006-03 (Trigger Notifikasi Tepat Waktu):**  
  * **Given:** Pengingat telah dijadwalkan dengan waktu `remindAt` dan berstatus `'pending'`.
  * **When:** Waktu server mencapai `remindAt` (toleransi pengecekan cron 1 menit).
  * **Then:** Notification Service mendeteksi pengingat jatuh tempo (`WHERE status = 'pending' AND remind_at <= NOW()`), mengirim payload Web Push menggunakan kunci VAPID ke seluruh endpoint browser pengguna, dan mengubah `status` menjadi `'sent'` serta mengisi `sentAt`.
  * **And:** Notifikasi visual muncul di sistem operasi / browser pengguna menampilkan judul anime/manga dan catatan pengingat (jika ada).
  * **And:** Saat notifikasi diklik oleh pengguna, Service Worker memfokuskan tab MOJIJI jika sudah terbuka pada URL tersebut atau membuka tab baru mengarah ke halaman detail judul terkait.

---

### 1.2 Kasus Negatif & Keamanan (Negative & Security Scenarios)

* **AC-006-04 (Izin Notifikasi Ditolak / Diblokir):**  
  * **Given:** Pengguna memilih *"Block / Tolak"* pada dialog izin peramban (`Notification.permission === 'denied'`).
  * **When:** Pengguna mencoba mengatur pengingat.
  * **Then:** Antarmuka menampilkan pesan peringatan ramah: *"Izin notifikasi diblokir oleh browser. Silakan aktifkan izin notifikasi pada setelan situs browser Anda untuk menerima pengingat."* Tombol simpan pengingat dinonaktifkan secara aman.

* **AC-006-05 (Waktu Pengingat di Masa Lalu atau Kurang dari +1 Menit — Diselaraskan `Q-124-08`):**  
  * **Given:** Pengguna memasukkan waktu `remindAt` yang lebih lampau atau kurang dari 1 menit dari waktu server saat ini (`remindAt < NOW() + 1 minute`, termasuk kasus batas seperti `NOW() + 30 detik`).
  * **When:** Form dikirim ke server.
  * **Then:** Server menolak permintaan dengan HTTP `400 Bad Request` dan kode error `VALIDATION_ERROR`, disertai pesan: *"Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)"*. Data tidak disimpan ke database.

* **AC-006-06 (Akses Tanpa Autentikasi — Diseragamkan `Q-124-06`):**  
  * **Given:** Pengunjung belum melakukan login (tidak memiliki cookie sesi `mojiji_session`).
  * **When:** Mencoba mengakses endpoint pengingat privat (`/api/notifications/subscriptions` atau `/api/notifications/reminders*`).
  * **Then:** API Gateway langsung menolak permintaan dengan HTTP `401 Unauthorized` dengan kode error `UNAUTHORIZED`.

* **AC-006-07 (Pembatalan Pengingat & Isolasi Kepemilikan — Tambahan `Q-124-09`):**  
  * **Given:** Pengguna A memiliki pengingat dengan `id` tertentu, dan Pengguna B sedang login dengan akun berbeda.
  * **When:** Pengguna B mengirim `DELETE /api/notifications/reminders/:id` milik Pengguna A.
  * **Then:** Server menolak penghapusan dengan HTTP `404 Not Found` (`NOT_FOUND`) dan data Pengguna A tetap utuh.
  * **When:** Pengguna A menghapus pengingat miliknya sendiri.
  * **Then:** Server menghapus data tersebut dan mengembalikan HTTP `204 No Content`.

* **AC-006-08 (Peramban Tidak Mendukung Web Push / Service Worker — Tambahan `Q-124-09`):**  
  * **Given:** Pengguna membuka aplikasi pada peramban atau mode yang tidak mendukung `Notification` atau `serviceWorker`.
  * **When:** Pengguna membuka modal *"Atur Pengingat"*.
  * **Then:** Antarmuka menampilkan pesan informasi ramah bahwa peramban tidak mendukung notifikasi Web Push dan menonaktifkan tombol aktivasi notifikasi tanpa crash.

---

## 2. Arsitektur Web Push & Alur Notifikasi

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna / Browser
    participant Gateway as API Gateway (:4000)
    participant NotifSvc as Notification Service (:4005)
    participant DB as PostgreSQL (notification_service)
    participant PushSvc as Web Push Service (FCM / Mozilla)

    Note over User,Gateway: 1. Registrasi Web Push Subscription
    User->>Gateway: POST /api/notifications/subscriptions
    Gateway->>NotifSvc: Forward + Header x-user-id
    NotifSvc->>DB: UPSERT push_subscriptions (user_id, endpoint, keys)
    NotifSvc-->>User: HTTP 201 Created

    Note over User,Gateway: 2. Buat Pengingat Terjadwal
    User->>Gateway: POST /api/notifications/reminders (remindAt: T+5 min)
    Gateway->>NotifSvc: Forward + Header x-user-id & x-internal-key
    NotifSvc->>DB: INSERT INTO reminders (remind_at, status: 'pending')
    NotifSvc-->>User: HTTP 201 Created (Reminder Object)

    Note over NotifSvc,PushSvc: 3. Cron Worker Memeriksa Jadwal Tiap 1 Menit
    loop Background Cron Trigger
        NotifSvc->>DB: SELECT * FROM reminders WHERE status = 'pending' AND remind_at <= NOW()
        DB-->>NotifSvc: Daftar Reminder Jatuh Tempo
        NotifSvc->>PushSvc: webpush.sendNotification(sub, payload, vapidKeys)
        PushSvc-->>User: Pop-up Notifikasi Tampil di Desktop/HP
        NotifSvc->>DB: UPDATE reminders SET status = 'sent', sent_at = NOW()
    end
```

---

## 3. Rincian Endpoint API

### 3.1 GET `/api/notifications/public-key`
Mengambil VAPID Public Key yang dibutuhkan oleh peramban klien untuk mengonversi ke `Uint8Array` saat memanggil `serviceWorkerRegistration.pushManager.subscribe()`.

* **Metode HTTP:** `GET`
* **Autentikasi:** Publik

#### Respons Berhasil (HTTP 200 OK)
```json
{
  "success": true,
  "data": {
    "publicKey": "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvH9K0Nq09W61K9K201K..."
  }
}
```

---

### 3.2 POST `/api/notifications/subscriptions`
Mendaftarkan atau memperbarui token langganan Web Push perangkat peramban pengguna.

* **Metode HTTP:** `POST`
* **Autentikasi:** Wajib Login (Cookie `mojiji_session`)
* **Request Body (Standar W3C PushSubscription JSON):**
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/dK10a...",
  "expirationTime": null,
  "keys": {
    "p256dh": "BNcRdreALRFXTkOOUHK1dLK2o5882830...",
    "auth": "tBHItJI5svb..."
  }
}
```

#### Respons Berhasil (HTTP 201 Created)
```json
{
  "success": true,
  "data": {
    "message": "Langganan notifikasi berhasil didaftarkan"
  }
}
```

---

### 3.3 GET `/api/notifications/reminders`
Mengambil daftar pengingat yang telah dijadwalkan oleh pengguna yang sedang login.

* **Metode HTTP:** `GET`
* **Autentikasi:** Wajib Login (`UNAUTHORIZED` jika belum login) + `x-internal-key`
* **Parameter Query (`Q-124-07`):**
  * `status` *(string, opsional, default: `'pending'`)*: Pilihan: `'pending'`, `'sent'`, `'cancelled'`, `'failed'`, atau `'all'`.

#### Respons Berhasil (HTTP 200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": "4a1e9b8a-7b8e-4a1e-8b5a-3f2d1e0c9b8a",
      "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
      "mediaType": "anime",
      "malId": 20,
      "title": "Naruto",
      "message": "Nonton bareng episode 25",
      "remindAt": "2026-11-18T18:00:00.000Z",
      "status": "pending",
      "sentAt": null,
      "createdAt": "2026-11-18T12:00:00.000Z",
      "updatedAt": "2026-11-18T12:00:00.000Z"
    }
  ]
}
```

---

### 3.4 POST `/api/notifications/reminders`
Menjadwalkan pengingat baru untuk suatu judul anime atau manga.

* **Metode HTTP:** `POST`
* **Autentikasi:** Wajib Login + `x-internal-key`
* **Request Body (JSON):**
```json
{
  "mediaType": "anime",
  "malId": 20,
  "title": "Naruto",
  "remindAt": "2026-11-18T18:00:00.000Z",
  "message": "Nonton bareng episode 25"
}
```

#### Aturan Validasi Input (`Q-124-07` & `Q-124-08`):
* `mediaType` *(string, wajib)*: `'anime'` atau `'manga'`.
* `malId` *(integer, wajib)*: ID MyAnimeList numerik positif (`> 0`).
* `title` *(string, wajib)*: Judul anime/manga (tidak boleh kosong/spasi saja, maksimal 200 karakter).
* `remindAt` *(ISO 8601 string, wajib; menerima alias `scheduledAt`)*: Waktu harus **minimal +1 menit** di masa depan dari waktu saat request diterima server (`remindAt >= NOW() + 1 minute`).
* `message` *(string, opsional/nullable; menerima alias `note`)*: Catatan khusus pengingat (maksimal 250 karakter, boleh `null` atau tidak dikirim).

#### Respons Berhasil (HTTP 201 Created)
```json
{
  "success": true,
  "data": {
    "id": "4a1e9b8a-7b8e-4a1e-8b5a-3f2d1e0c9b8a",
    "userId": "e4b2d56a-1f87-4948-a0c5-343219488a01",
    "mediaType": "anime",
    "malId": 20,
    "title": "Naruto",
    "message": "Nonton bareng episode 25",
    "remindAt": "2026-11-18T18:00:00.000Z",
    "status": "pending",
    "sentAt": null,
    "createdAt": "2026-11-18T12:00:00.000Z",
    "updatedAt": "2026-11-18T12:00:00.000Z"
  }
}
```

#### Respons Waktu Tidak Valid (HTTP 400 Bad Request)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Waktu pengingat harus berada di masa depan (minimal 1 menit dari sekarang)",
    "details": [
      "remindAt harus minimal 1 menit lebih maju dari waktu server saat ini"
    ]
  }
}
```

---

### 3.5 DELETE `/api/notifications/reminders/:id`
Menghapus atau membatalkan pengingat yang telah dijadwalkan.

* **Metode HTTP:** `DELETE`
* **Autentikasi:** Wajib Login
* **Parameter Path:** `id` *(UUID string, wajib)*
* **Logika Keamanan:** Hanya pengguna pemilik pengingat (`WHERE id = $1 AND user_id = $2`) yang dapat menghapus.

#### Respons Berhasil (HTTP 204 No Content)
* Status: `204 No Content`
* Response Body: *Kosong (0 bytes)*

---

## 4. Skema Basis Data PostgreSQL (Tersinkronisasi dengan Migrasi DBA `007` — `Q-124-07`)

Skema dikelola sepenuhnya oleh DBA melalui `database/migrations/007_create_notification_schema.sql`:

```sql
CREATE SCHEMA IF NOT EXISTS notification_service;

-- Tabel data pengingat terjadwal
CREATE TABLE IF NOT EXISTS notification_service.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('anime', 'manga')),
    mal_id INT NOT NULL CHECK (mal_id > 0),
    title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
    message TEXT,
    remind_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'sent', 'cancelled', 'failed')
    ),
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabel token langganan Web Push peramban
CREATE TABLE IF NOT EXISTS notification_service.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    endpoint TEXT NOT NULL UNIQUE CHECK (char_length(btrim(endpoint)) > 0),
    p256dh TEXT NOT NULL CHECK (char_length(btrim(p256dh)) > 0),
    auth TEXT NOT NULL CHECK (char_length(btrim(auth)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indeks performa untuk kueri polling worker pengingat jatuh tempo
CREATE INDEX IF NOT EXISTS idx_reminders_status_remind_at
ON notification_service.reminders (status, remind_at);

-- Indeks daftar pengingat dan subscription milik user
CREATE INDEX IF NOT EXISTS idx_reminders_user_id
ON notification_service.reminders (user_id);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id
ON notification_service.push_subscriptions (user_id);
```

---

## 5. Pertimbangan Beban Memori VPS 2 GB
* Pustaka pengiriman Web Push (`web-push`) dijalankan secara *lightweight* tanpa daemon tambahan berat.
* Pengecekan jatuh tempo menggunakan scheduler interval 60 detik (`node-cron`) dengan batching query kecil (`LIMIT 50`) agar alokasi memori heap tetap berada di bawah 64 MB.
