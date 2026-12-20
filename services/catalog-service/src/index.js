const express = require("express");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const catalogRoutes = require("./routes/catalogRoutes");
const internalCatalogRoutes = require("./routes/internalCatalogRoutes");
const { redisClient } = require("./config/redis");

const app = express();
const PORT = process.env.PORT || process.env.PORT_CATALOG || 4002;

// Standar keamanan: nonaktifkan header x-powered-by
app.disable("x-powered-by");

// Middleware parsing JSON
app.use(express.json());

// Endpoint health check (sesuai arsitektur dan deployment)
const healthHandler = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "catalog-service",
    message: "Catalog Service is running",
  });
};

app.get("/health", healthHandler);
app.get("/api/health", healthHandler);
app.get("/api/catalog/health", healthHandler);

// Rute Publik (diteruskan oleh API Gateway)
app.use("/api/catalog", catalogRoutes);

// Rute Internal Microservice (akses privat antar-layanan, misal Tracker Service)
app.use("/internal/catalog", internalCatalogRoutes);

// Handler 404 jika route tidak ditemukan
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Rute ${req.method} ${req.originalUrl} tidak ditemukan pada Catalog Service`,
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

  console.error("[Catalog Service Unhandled Error]", err);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan internal pada Catalog Service",
      details: [],
    },
  });
});

let server;
if (require.main === module) {
  server = app.listen(PORT, () => {
    console.log(`Catalog Service running on http://localhost:${PORT}`);
  });

  // Penanganan Graceful Shutdown saat menerima sinyal terminasi (termasuk penutupan Redis)
  const gracefulShutdown = (signal) => {
    console.log(`Menerima sinyal ${signal}. Menutup Catalog Service dengan rapi...`);
    server.close(async () => {
      try {
        if (redisClient && typeof redisClient.quit === "function") {
          await redisClient.quit();
          console.log("Koneksi Redis Catalog Service berhasil ditutup.");
        }
      } catch (err) {
        console.warn("Gagal menutup koneksi Redis secara rapi:", err.message);
        if (redisClient && typeof redisClient.disconnect === "function") {
          redisClient.disconnect();
        }
      }
      console.log("Catalog Service berhasil ditutup.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

module.exports = app;
