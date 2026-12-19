const { Pool } = require("pg");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

let connectionString = process.env.DATABASE_URL;

// Jika dijalankan di Windows host lokal, ganti @db:5432 menjadi @localhost:5432
if (connectionString && process.platform === "win32" && connectionString.includes("@db:5432")) {
  connectionString = connectionString.replace("@db:5432", "@localhost:5432");
}

// Batasan resource VPS: max 3 koneksi per microservice
const pool = new Pool({
  connectionString: connectionString,
  max: 3,
  idleTimeoutMillis: 15000,
  connectionTimeoutMillis: 5000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

const TRANSIENT_DB_CODES = new Set([
  "ECONNRESET",
  "EPIPE",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "57P01",
  "57P02",
  "57P03",
  "08000",
  "08003",
  "08006",
]);

function isTransientDbError(err) {
  if (!err) return false;
  if (err.code && TRANSIENT_DB_CODES.has(String(err.code))) return true;
  const msg = String(err.message || "");
  return (
    msg.includes("Connection terminated unexpectedly") ||
    msg.includes("Client has encountered a connection error") ||
    msg.includes("timeout exceeded when trying to connect")
  );
}

const rawQuery = pool.query.bind(pool);
/**
 * Membungkus pool.query agar otomatis retry 1x saat koneksi idle pooler Supabase terputus.
 */
pool.query = async function resilientQuery(...args) {
  try {
    return await rawQuery(...args);
  } catch (err) {
    if (isTransientDbError(err)) {
      console.warn(`[Notification DB Retry] Koneksi pooler terputus (${err.code || err.message}), mencoba ulang 1x...`);
      await new Promise((resolve) => setTimeout(resolve, 50));
      return await rawQuery(...args);
    }
    throw err;
  }
};

pool.on("error", (err) => {
  console.error(
    "Terjadi error tak terduga pada koneksi database PostgreSQL (Notification Service):",
    err.message
  );
});

module.exports = pool;
