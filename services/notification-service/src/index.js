const express = require("express");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const pool = require("./config/db");
const notificationRoutes = require("./routes/notificationRoutes");
const { startReminderScheduler } = require("./workers/reminderWorker");

const app = express();
const PORT = process.env.PORT || process.env.PORT_NOTIFICATION || 4005;

// Standar keamanan: nonaktifkan header x-powered-by
app.disable("x-powered-by");

// Middleware parsing JSON
app.use(express.json());

// Logging permintaan dasar (tanpa mencetak kunci VAPID, cookie, header rahasia, atau body - MJ-171)
app.use((req, res, next) => {
  if (req.path === "/health" || req.path.endsWith("/health")) {
    return next();
  }
  const startedAt = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `[Notification Service] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`
    );
  });
  next();
});

// Endpoint health check (sesuai arsitektur microservices)
const healthHandler = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "notification-service",
    message: "Notification Service is running",
  });
};

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);
app.get("/api/notifications/health", healthHandler);
app.get("/api/notification/health", healthHandler);

// Rute Notification & Reminder (Tiket MJ-134 s.d. MJ-137 - US-006)
app.use("/api/notifications", notificationRoutes);
app.use("/api/notification", notificationRoutes);
app.use("/notifications", notificationRoutes);

// Handler 404 jika route belum diimplementasikan atau tidak ditemukan
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan pada Notification Service`,
      details: [],
    },
  });
});

// Handler error terpusat (Global Error Handler)
app.use((err, req, res, next) => {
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

  console.error("[Notification Service Error]:", err.message);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan internal pada Notification Service",
      details: [],
    },
  });
});

let server;
let reminderScheduler;
if (require.main === module) {
  server = app.listen(PORT, () => {
    const appEnv = process.env.APP_ENV || process.env.NODE_ENV || "local";
    const vapidReady = Boolean(
      (process.env.VAPID_PUBLIC_KEY || "").trim() &&
        (process.env.VAPID_PRIVATE_KEY || "").trim()
    );
    console.log(
      `[Notification Service] berjalan di http://localhost:${PORT} (env=${appEnv}, poolMax=3, vapidConfigured=${vapidReady}, internalKey=${Boolean(process.env.INTERNAL_KEY)})`
    );
    reminderScheduler = startReminderScheduler();
  });

  const gracefulShutdown = (signal) => {
    console.log(`Menerima sinyal ${signal}, menutup Notification Service secara rapi...`);
    if (reminderScheduler) {
      reminderScheduler.stop();
    }
    if (server) {
      server.close(async () => {
        try {
          await pool.end();
          console.log("Pool database Notification Service berhasil ditutup.");
        } catch (err) {
          console.error("Gagal menutup pool database:", err.message);
        }
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

module.exports = app;
