const { Pool } = require("pg");
const path = require("path");

// Muat environment variables dari .env root saat dijalankan secara lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

let connectionString = process.env.DATABASE_URL;

// Jika dijalankan di lingkungan lokal host Windows (di luar Docker container),
// ganti hostname 'db' menjadi 'localhost' agar dapat terhubung ke Docker forwarded port 5432
if (connectionString && process.platform === "win32" && connectionString.includes("@db:5432")) {
  connectionString = connectionString.replace("@db:5432", "@localhost:5432");
}

// Pool database PostgreSQL
// Sesuai aturan PRD & Panduan Server VPS 1 GB: max 3 koneksi per service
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
      console.warn(`[User DB Retry] Koneksi pooler terputus (${err.code || err.message}), mencoba ulang 1x...`);
      await new Promise((resolve) => setTimeout(resolve, 50));
      return await rawQuery(...args);
    }
    throw err;
  }
};

pool.on("error", (err) => {
  console.error("Terjadi error tak terduga pada koneksi database PostgreSQL:", err.message);
});

module.exports = pool;

