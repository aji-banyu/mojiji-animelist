const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const pool = require("./config/db");
const { closeRedis } = require("./config/redis");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();
const PORT = process.env.PORT || 4001;

// Percayai reverse proxy upstream (Caddy / API Gateway) agar IP klien asli terdeteksi dengan tepat untuk rate limiting
app.set("trust proxy", 1);

// Standar keamanan: nonaktifkan header x-powered-by
app.disable("x-powered-by");

// Middleware untuk mem-parsing body JSON
app.use(express.json());

// Middleware untuk mem-parsing Cookie HTTP
app.use(cookieParser());

// Endpoint health check (sesuai arsitektur, deployment, & seragam lintas service MJ-173)
const healthHandler = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "user-service",
    message: "User Service is running",
  });
};

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);
app.get("/api/auth/health", healthHandler);
app.get("/api/users/health", healthHandler);

// Registrasi routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

// Handler 404 jika route tidak ditemukan
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan pada User Service`,
      details: [],
    },
  });
});

// Handler error terpusat (Global Error Handler)
app.use((err, req, res, next) => {
  // Penanganan error sintaks JSON rusak pada request body (Bad Request)
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Format JSON pada request body tidak valid",
        details: ["Sintaks JSON tidak dapat diparsing"],
      },
    });
  }

  console.error("[User Service Unhandled Error]", err);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan internal pada server",
      details: [],
    },
  });
});

let server;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`User Service running on http://localhost:${PORT}`);
  });

  // Penanganan Graceful Shutdown saat menerima sinyal terminasi
  const gracefulShutdown = (signal) => {
    console.log(`Menerima sinyal ${signal}. Menutup server dan koneksi database dengan rapi...`);
    server.close(async () => {
      try {
        await closeRedis();
        await pool.end();
        console.log("Koneksi database PostgreSQL berhasil ditutup.");
        process.exit(0);
      } catch (err) {
        console.error("Gagal menutup koneksi database:", err.message);
        process.exit(1);
      }
    });
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

module.exports = app;
