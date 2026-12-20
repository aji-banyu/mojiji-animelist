const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const { createProxyMiddleware } = require("http-proxy-middleware");
const {
  sanitizeHeaders,
  extractSession,
  requireAuth,
  requireAuthForMutations,
} = require("./middlewares/authMiddleware");
const { closeRedis } = require("./config/redis");

// Muat environment variables dari .env root saat dijalankan secara lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const app = express();
const PORT = process.env.PORT || process.env.PORT_GATEWAY || 4000;

// Percayai reverse proxy upstream (Caddy / reverse proxy VPS) agar IP klien asli terdeteksi
app.set("trust proxy", 1);

// Standar keamanan: nonaktifkan header x-powered-by
app.disable("x-powered-by");

// CORS: Izinkan frontend Next.js lokal (http://localhost:3000) dengan credentials: true
const isProduction =
  process.env.APP_ENV === "production" ||
  process.env.APP_ENV === "staging" ||
  process.env.NODE_ENV === "production";

if (!isProduction) {
  app.use(
    cors({
      origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
      credentials: true,
    })
  );
}

// Parsing Cookie sesi untuk verifikasi autentikasi di tingkat Gateway
app.use(cookieParser());

// Bersihkan header spoofing dari request eksternal (Tiket MJ-097 & MJ-064)
app.use(sanitizeHeaders);

// Ekstrak sesi login (JWT) pada setiap request (jika ada cookie / token)
app.use(extractSession);

// Endpoint health check
const healthHandler = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "api-gateway",
    message: "API Gateway is running",
  });
};

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// Menentukan alamat internal microservices
let userServiceUrl = process.env.USER_SERVICE_URL;
if (!userServiceUrl) {
  userServiceUrl = process.platform === "win32" ? "http://localhost:4001" : "http://user-service:4001";
}

let catalogServiceUrl = process.env.CATALOG_SERVICE_URL;
if (!catalogServiceUrl) {
  catalogServiceUrl = process.platform === "win32" ? "http://localhost:4002" : "http://catalog-service:4002";
}

let trackerServiceUrl = process.env.TRACKER_SERVICE_URL;
if (!trackerServiceUrl) {
  trackerServiceUrl = process.platform === "win32" ? "http://localhost:4003" : "http://tracker-service:4003";
}

let interactionServiceUrl = process.env.INTERACTION_SERVICE_URL;
if (!interactionServiceUrl) {
  interactionServiceUrl = process.platform === "win32" ? "http://localhost:4004" : "http://interaction-service:4004";
}

let notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL;
if (!notificationServiceUrl) {
  notificationServiceUrl =
    process.platform === "win32" ? "http://localhost:4005" : "http://notification-service:4005";
}

// Handler event proxy umum
const createServiceProxyOptions = (serviceName, targetUrl) => ({
  target: targetUrl,
  changeOrigin: true,
  on: {
    proxyReq: (proxyReq, req, res) => {
      // Keamanan: Hapus header identitas bawaan dari klien eksternal (Anti-Spoofing Tiket MJ-097)
      proxyReq.removeHeader("x-user-id");
      proxyReq.removeHeader("x-user-name");
      proxyReq.removeHeader("x-user-email");
      proxyReq.removeHeader("x-internal-key");

      // Jika pengguna terautentikasi oleh Gateway, teruskan identitas terverifikasi ke downstream microservice (Tiket MJ-064)
      if (req.user) {
        proxyReq.setHeader("x-user-id", String(req.user.id));
        if (req.user.username) {
          proxyReq.setHeader("x-user-name", String(req.user.username));
        }
        if (req.user.email) {
          proxyReq.setHeader("x-user-email", String(req.user.email));
        }

        const internalKey = process.env.INTERNAL_KEY;
        if (internalKey) {
          proxyReq.setHeader("x-internal-key", internalKey);
        }
      }
    },
    error: (err, req, res) => {
      console.error(`[Gateway Proxy Error] Gagal meneruskan ke ${serviceName}:`, err.message);
      if (!res.headersSent) {
        res.status(502).json({
          success: false,
          error: {
            code: "BAD_GATEWAY",
            message: `${serviceName} tidak dapat dihubungi atau sedang offline.`,
            details: [],
          },
        });
      }
    },
  },
});

// Proteksi endpoint terlindungi di level API Gateway (Tiket MJ-064, MJ-134, MJ-172)
// Endpoint privat dan operasi mutasi komentar wajib login agar tamu ditolak 401 UNAUTHORIZED
app.use("/api/users/me", requireAuth);
app.use("/api/comments/me", requireAuth);
app.use("/api/interaction/comments/me", requireAuth);
app.use("/api/comments", requireAuthForMutations);
app.use("/api/interaction", requireAuthForMutations);
app.use("/api/notifications/subscriptions", requireAuth);
app.use("/api/notifications/reminders", requireAuth);
app.use("/api/notification/subscriptions", requireAuth);
app.use("/api/notification/reminders", requireAuth);

// Daftarkan rute proxy ke User Service
app.use(
  "/api/auth",
  createProxyMiddleware(createServiceProxyOptions("User Service", `${userServiceUrl}/api/auth`))
);

app.use(
  "/api/users",
  createProxyMiddleware(createServiceProxyOptions("User Service", `${userServiceUrl}/api/users`))
);

// Daftarkan rute proxy ke Catalog Service
app.use(
  "/api/catalog",
  createProxyMiddleware(createServiceProxyOptions("Catalog Service", `${catalogServiceUrl}/api/catalog`))
);

// Daftarkan rute proxy ke Tracker Service (dilindungi autentikasi gateway)
app.use(
  "/api/tracker",
  requireAuth,
  createProxyMiddleware(createServiceProxyOptions("Tracker Service", `${trackerServiceUrl}/api/tracker`))
);

// Daftarkan rute proxy ke Interaction Service (Komentar - Tiket MJ-117)
app.use(
  "/api/interaction",
  createProxyMiddleware(createServiceProxyOptions("Interaction Service", `${interactionServiceUrl}/api/interaction`))
);

app.use(
  "/api/comments",
  createProxyMiddleware(createServiceProxyOptions("Interaction Service", `${interactionServiceUrl}/api/comments`))
);

// Daftarkan rute proxy ke Notification Service (Reminder & Web Push - Tiket MJ-134)
app.use(
  "/api/notifications",
  createProxyMiddleware(createServiceProxyOptions("Notification Service", `${notificationServiceUrl}/api/notifications`))
);

app.use(
  "/api/notification",
  createProxyMiddleware(createServiceProxyOptions("Notification Service", `${notificationServiceUrl}/api/notification`))
);

// Handler 404 jika route tidak ditemukan di gateway
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan di API Gateway`,
      details: [],
    },
  });
});

// Handler error terpusat (Global Error Handler)
app.use((err, req, res, next) => {
  console.error("[API Gateway Unhandled Error]", err);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan internal pada API Gateway",
      details: [],
    },
  });
});

let server;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`API Gateway running on http://localhost:${PORT}`);
    console.log(`Routing /api/auth and /api/users to ${userServiceUrl}`);
    console.log(`Routing /api/catalog to ${catalogServiceUrl}`);
    console.log(`Routing /api/tracker to ${trackerServiceUrl}`);
    console.log(`Routing /api/interaction and /api/comments to ${interactionServiceUrl}`);
    console.log(`Routing /api/notifications to ${notificationServiceUrl}`);
  });

  // Penanganan Graceful Shutdown saat menerima sinyal terminasi (Tiket MJ-153)
  const gracefulShutdown = (signal) => {
    console.log(`Menerima sinyal ${signal}. Menutup API Gateway dengan rapi...`);
    if (server) {
      server.close(async () => {
        await closeRedis();
        console.log("API Gateway berhasil ditutup.");
        process.exit(0);
      });
    } else {
      closeRedis().finally(() => process.exit(0));
    }
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

module.exports = app;
