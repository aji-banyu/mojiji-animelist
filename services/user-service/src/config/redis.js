const Redis = require("ioredis");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan secara lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

let redisUrl = process.env.REDIS_URL || "";

// Fallback jika berjalan di host Windows lokal di luar Docker
if (process.platform === "win32" && (redisUrl.includes("@redis:6379") || redisUrl === "redis://redis:6379")) {
  redisUrl = redisUrl.replace("redis://redis:6379", "redis://localhost:6379");
}

const keyPrefix = process.env.REDIS_KEY_PREFIX || "mojiji_local:";

let redisClient = null;
let isConnected = false;

// Inisialisasi koneksi Redis hanya jika REDIS_URL dikonfigurasi dan bukan mode unit test
if (redisUrl && process.env.NODE_ENV !== "test") {
  try {
    redisClient = new Redis(redisUrl, {
      keyPrefix,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      retryStrategy(times) {
        return Math.min(times * 100, 3000);
      },
      tls: redisUrl.startsWith("rediss://") ? { rejectUnauthorized: false } : undefined,
    });

    redisClient.on("connect", () => {
      isConnected = true;
    });

    redisClient.on("ready", () => {
      isConnected = true;
      console.log(`[User Service Redis] Terhubung dengan prefix '${keyPrefix}'`);
    });

    redisClient.on("error", (err) => {
      isConnected = false;
      console.warn("[User Service Redis Warning] Koneksi Redis terganggu:", err.message);
    });

    redisClient.on("close", () => {
      isConnected = false;
    });
  } catch (err) {
    console.warn("[User Service Redis Error] Gagal menginisialisasi Redis client:", err.message);
  }
}

async function closeRedis() {
  if (redisClient && typeof redisClient.disconnect === "function") {
    try {
      redisClient.disconnect();
    } catch (_) {
      // Abaikan error saat menutup socket test/shutdown
    }
  }
  isConnected = false;
}

function __setRedisClientForTest(mockClient) {
  redisClient = mockClient || null;
  isConnected = Boolean(mockClient);
}

module.exports = {
  getRedisClient: () => redisClient,
  isRedisReady: () => isConnected && Boolean(redisClient),
  keyPrefix,
  closeRedis,
  __setRedisClientForTest,
};
