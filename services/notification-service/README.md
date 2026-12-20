# Mojiji AnimeList — Notification Service (`services/notification-service`)

Microservice manajemen langganan Web Push, penjadwalan pengingat manual, dan worker pengirim notifikasi VAPID latar belakang untuk **Mojiji AnimeList**.

---

## Tanggung Jawab Utama

- **Distribusi Kunci VAPID (`notificationController`):** Menyediakan `GET /api/notifications/public-key` untuk pendaftaran Service Worker browser (`503 SERVICE_UNAVAILABLE` bila kunci belum diset).
- **Manajemen Langganan Push (`push_subscriptions`):** Mendaftarkan dan memperbarui langganan Web Push perangkat pengguna secara idempoten (`ON CONFLICT (endpoint)`).
- **Manajemen Pengingat (`reminders`):** Membuat pengingat jadwal (wajib minimal `+1 menit` dari waktu saat ini), memfilter daftar menurut status (`pending`, `sent`, `cancelled`, `failed`, `all`), dan menghapus jadwal dengan *strict ownership*.
- **Background Worker (`reminderWorker`, `pushService`):** Memeriksa pengingat jatuh tempo secara berkala setiap 60 detik (dapat dikonfigurasi via `REMINDER_POLL_INTERVAL_MS`), mengirim payload terenkripsi via `web-push`, memperbarui status menjadi `sent`/`failed`, dan menghapus endpoint yang merespons `404`/`410` secara otomatis.

---

## Daftar Endpoint

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/health`, `/api/health`, `/api/notifications/health` | Publik | Health check layanan |
| `GET` | `/api/notifications/public-key` | Publik | Ambil `VAPID_PUBLIC_KEY` untuk browser PushManager |
| `POST` | `/api/notifications/subscriptions` | Privat (`Gateway Auth`) | Simpan atau perbarui subscription Web Push perangkat |
| `GET` | `/api/notifications/reminders?status=...` | Privat (`Gateway Auth`) | Ambil daftar pengingat pengguna |
| `POST` | `/api/notifications/reminders` | Privat (`Gateway Auth`) | Buat jadwal pengingat manual (`201 Created`) |
| `DELETE` | `/api/notifications/reminders/:id` | Privat (`Ownership`) | Hapus pengingat milik pengguna (`204 No Content`) |

*(Rute alias di bawah `/api/notification/*` juga didukung penuh.)*

---

## Menjalankan & Menguji di Lokal

```bash
cd services/notification-service
npm ci
npm start        # Menjalankan server + reminder worker (default port 4005)
npm test         # Menjalankan unit test (notification.test.js) & E2E push (reminder-e2e.test.js)
```

---

## Variabel Environment

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` / `PORT_NOTIFICATION` | `4005` | Port HTTP Notification Service (`5005` pada production) |
| `APP_ENV` | `local` | Menentukan kebijakan *fail-closed* `INTERNAL_KEY` di production |
| `DATABASE_URL` | — *(wajib)* | Connection string PostgreSQL (schema `notification_service`) |
| `INTERNAL_KEY` | — *(wajib di prod)* | Kunci validasi akses rute privat dari Gateway |
| `VAPID_PUBLIC_KEY` | — | Kunci publik VAPID ECDSA P-256 |
| `VAPID_PRIVATE_KEY` | — | Kunci privat VAPID (tidak pernah dikirim ke klien atau log) |
| `VAPID_SUBJECT` | `mailto:admin@mojiji.web.id` | Identitas kontak protokol Web Push VAPID |
| `REMINDER_POLL_INTERVAL_MS` | `60000` | Interval polling worker pengingat dalam milidetik |

---

## Struktur Direktori

```text
services/notification-service/
├── src/
│   ├── config/
│   │   └── db.js                     # Pool pg (max: 3, keepAlive, 1x transient retry)
│   ├── controllers/
│   │   └── notificationController.js # Public key, subscriptions UPSERT, & reminders CRUD
│   ├── middlewares/
│   │   ├── authMiddleware.js         # Ekstrak x-user-id dari Gateway
│   │   └── internalAuthMiddleware.js # Verifikasi x-internal-key (fail-closed prod)
│   ├── routes/
│   │   └── notificationRoutes.js
│   ├── services/
│   │   └── pushService.js            # Konfigurasi VAPID web-push & pengiriman notifikasi
│   ├── validators/
│   │   └── notificationValidator.js  # Validasi Zod subscription & waktu pengingat (>= +1m)
│   ├── workers/
│   │   └── reminderWorker.js         # Scheduler polling & pembersihan subscription 404/410
│   └── index.js                      # Entry point Express 5, worker startup, & shutdown
├── tests/
│   ├── notification.test.js          # Unit & integrasi API + worker (13/13 PASS)
│   └── reminder-e2e.test.js          # Uji E2E Web Push aes128gcm & VAPID (7/7 PASS)
├── .dockerignore
├── Dockerfile
├── package.json
└── README.md
```
