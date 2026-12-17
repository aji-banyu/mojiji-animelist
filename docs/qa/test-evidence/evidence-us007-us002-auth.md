---
title: "Bukti Uji US-007 & US-002 (Autentikasi)"
sidebar_position: 2
tags: [qa, test-evidence, auth, register, login, logout, security]
---

# Bukti Uji US-007 (Register) & US-002 (Login/Logout)

> **Environment:** MOJIJI Staging (`https://staging.mojiji.web.id`)  
> **Tanggal Eksekusi Bukti API:** 11 Desember 2026  
> **Penguji:** Nadia (QA)  
> **Akun Uji:** Akun dummy sementara (`qa_ev_a_071382`, tanpa data pribadi/password tersimpan)  

---

## 1. US-007 — Registrasi Akun Pengguna

### TC-001 — Register Data Valid (`201 Created`)
- **Request:** `POST /api/auth/register` (username, email dummy valid, password $\ge$ 8 karakter)
- **Waktu Respons:** `736 ms`
- **Respons Aktual (Tersensor):**
```json
{
  "success": true,
  "data": {
    "id": "79f83d4c-c670-401d-8a1f-579a2d1cda12",
    "username": "qa_ev_a_071382",
    "email": "qa.ev.a.1797002071382@example.com",
    "createdAt": "2026-12-11T15:14:32.101Z"
  }
}
```
- **Verifikasi Keamanan:** Field `password_hash` tidak ada pada payload respons.

### TC-002 — Register Email/Username Duplikat (`409 CONFLICT`)
- **Request:** `POST /api/auth/register` (email dan username yang sama)
- **Waktu Respons:** `110 ms`
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Email atau username sudah digunakan",
    "details": [
      "Email sudah digunakan",
      "Username sudah digunakan"
    ]
  }
}
```

### TC-002b — Register Password Kurang dari 8 Karakter (`400 VALIDATION_ERROR`)
- **Request:** `POST /api/auth/register` (password `"123"`)
- **Waktu Respons:** `35 ms`
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validasi input registrasi gagal",
    "details": [
      "Password minimal terdiri dari 8 karakter"
    ]
  }
}
```

---

## 2. US-002 — Login dan Logout Pengguna

### TC-004 — Login Password Salah (`401 UNAUTHORIZED`)
- **Request:** `POST /api/auth/login` (email terdaftar, password salah)
- **Waktu Respons:** `174.1 ms`
- **Respons Aktual:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Email atau password salah",
    "details": []
  }
}
```

### TC-003 — Login Valid & Audit Cookie (`200 OK`)
- **Request:** `POST /api/auth/login` (kredensial akun dummy valid)
- **Waktu Respons:** `181.1 ms`
- **Audit Header `Set-Cookie`:** `HttpOnly = true`, `Secure = true`, `SameSite = Lax` (nilai token disensor).
- **Respons Aktual:**
```json
{
  "success": true,
  "data": {
    "id": "79f83d4c-c670-401d-8a1f-579a2d1cda12",
    "username": "qa_ev_a_071382",
    "email": "qa.ev.a.1797002071382@example.com"
  }
}
```
- **Verifikasi UI E2E:** Terkonfirmasi pada [`regression-m8.md`](../arsip-tiket/regression-m8.md) bahwa Login di Desktop & Mobile berhasil mengalihkan pengguna ke halaman aktif dengan navbar terupdate.

### TC-004b — Logout & Pembatalan Sesi (`200 OK`)
- **Request:** `POST /api/auth/logout` (dengan cookie sesi aktif)
- **Waktu Respons:** `36.3 ms`
- **Header `Set-Cookie`:** `mojiji_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`
- **Respons Aktual:**
```json
{
  "success": true,
  "data": {
    "message": "Logout berhasil"
  }
}
```
