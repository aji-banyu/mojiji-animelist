const crypto = require("crypto");
const { getRedisClient, isRedisReady } = require("../config/redis");

const DEFAULT_JWT_TTL_SECONDS = 7 * 24 * 60 * 60;
const REDIS_OP_TIMEOUT_MS = 1500;

/**
 * Mengekstrak token JWT dari cookie sesi atau header Authorization Bearer.
 */
function extractRequestToken(req) {
  const cookieName = process.env.COOKIE_NAME || "mojiji_session";
  let token = req && req.cookies ? req.cookies[cookieName] : null;

  if (!token && req && req.headers && req.headers.authorization) {
    const parts = String(req.headers.authorization).split(" ");
    if (parts.length === 2 && parts[0].toLowerCase() === "bearer" && parts[1]) {
      token = parts[1];
    }
  }

  return token || null;
}

/**
 * Membentuk key blacklist JWT yang konsisten di Redis.
 * Harus identik dengan implementasi pada API Gateway.
 */
function getRevocationKey(token, decoded) {
  if (decoded && typeof decoded.jti === "string" && decoded.jti.trim() !== "") {
    return `auth:revoked:jti:${decoded.jti.trim()}`;
  }
  const tokenHash = crypto.createHash("sha256").update(String(token)).digest("hex");
  return `auth:revoked:sha256:${tokenHash}`;
}

async function withTimeout(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Redis operation timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Menyimpan token JWT ke blacklist Redis selama sisa masa berlakunya saat logout (OBS-PROD-01 / MJ-189).
 */
async function revokeToken(token, decoded) {
  if (!token || !isRedisReady()) {
    return false;
  }

  const client = getRedisClient();
  if (!client || typeof client.set !== "function") {
    return false;
  }

  let ttlSeconds = DEFAULT_JWT_TTL_SECONDS;
  if (decoded && typeof decoded.exp === "number") {
    const remaining = Math.ceil(decoded.exp - Date.now() / 1000);
    if (remaining <= 0) {
      return false;
    }
    ttlSeconds = remaining;
  }

  try {
    const key = getRevocationKey(token, decoded);
    await withTimeout(client.set(key, "1", "EX", ttlSeconds), REDIS_OP_TIMEOUT_MS);
    return true;
  } catch (err) {
    console.warn("[User Service Auth] Gagal menyimpan token blacklist ke Redis:", err.message);
    return false;
  }
}

/**
 * Memeriksa apakah token JWT telah dicabut saat logout.
 */
async function isTokenRevoked(token, decoded) {
  if (!token || !isRedisReady()) {
    return false;
  }

  const client = getRedisClient();
  if (!client || typeof client.get !== "function") {
    return false;
  }

  try {
    const key = getRevocationKey(token, decoded);
    const value = await withTimeout(client.get(key), REDIS_OP_TIMEOUT_MS);
    return value === "1";
  } catch (err) {
    console.warn("[User Service Auth] Gagal memeriksa token blacklist di Redis:", err.message);
    return false;
  }
}

module.exports = {
  extractRequestToken,
  getRevocationKey,
  revokeToken,
  isTokenRevoked,
};
