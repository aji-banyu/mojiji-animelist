const path = require("path");

// Muat .env root jika dijalankan lokal
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

const TENRAI_BASE_URL = process.env.TENRAI_BASE_URL || "https://api.tenrai.org/v1";

/**
 * Antrian Rate Limiter (Token Bucket / Sliding Window)
 * Batas publik Tenrai API: Maksimal 4 permintaan per detik per IP
 */
class RateLimitedQueue {
  constructor(maxPerSecond = 4) {
    this.maxPerSecond = maxPerSecond;
    this.queue = [];
    this.running = false;
    this.timestamps = [];
  }

  async add(taskFn) {
    return new Promise((resolve, reject) => {
      this.queue.push({ taskFn, resolve, reject });
      this.processQueue();
    });
  }

  async processQueue() {
    if (this.running || this.queue.length === 0) return;
    this.running = true;

    while (this.queue.length > 0) {
      const now = Date.now();
      // Bersihkan timestamp yang lebih lama dari 1 detik (1000ms)
      this.timestamps = this.timestamps.filter((t) => now - t < 1000);

      // Jika kuota 4 req/detik tercapai, tunggu jeda waktu sampai kuota tersedia kembali
      if (this.timestamps.length >= this.maxPerSecond) {
        const oldestTime = this.timestamps[0];
        const waitTime = Math.max(10, 1000 - (now - oldestTime) + 10);
        await new Promise((r) => setTimeout(r, waitTime));
        continue;
      }

      const item = this.queue.shift();
      this.timestamps.push(Date.now());

      try {
        const result = await item.taskFn();
        item.resolve(result);
      } catch (err) {
        item.reject(err);
      }
    }

    this.running = false;
  }
}

// Inisialisasi antrian global 4 request per detik
const queue = new RateLimitedQueue(4);

/**
 * Memetakan error jaringan/fetch mentah ke kode error upstream yang dipahami controller
 * sehingga tidak jatuh menjadi HTTP 500 dan dapat memicu fallback stale cache.
 */
function normalizeUpstreamError(err) {
  if (!err) {
    const unknown = new Error("Gagal menghubungi provider katalog.");
    unknown.code = "UPSTREAM_ERROR";
    return unknown;
  }
  if (err.code === "RATE_LIMITED" || err.code === "NOT_FOUND" || err.code === "UPSTREAM_TIMEOUT" || err.code === "UPSTREAM_ERROR") {
    return err;
  }
  const causeCode = err.cause && err.cause.code ? String(err.cause.code) : "";
  if (
    err.name === "TimeoutError" ||
    err.name === "AbortError" ||
    causeCode === "UND_ERR_CONNECT_TIMEOUT" ||
    causeCode === "ETIMEDOUT"
  ) {
    const timeoutError = new Error("Koneksi ke provider katalog mengalami timeout.");
    timeoutError.code = "UPSTREAM_TIMEOUT";
    return timeoutError;
  }
  const upstreamError = new Error(`Koneksi ke provider katalog terganggu: ${err.message}`);
  upstreamError.code = "UPSTREAM_ERROR";
  return upstreamError;
}

async function attemptFetchTenrai(targetUrl) {
  try {
    // Timeout 8 detik untuk mencegah request menggantung jika Tenrai lambat
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "User-Agent": "MOJIJI-AnimeList-Service/1.0",
      },
      signal: AbortSignal.timeout(8000),
    });

    // Tangani status HTTP 429 Too Many Requests dari Tenrai
    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after") || "2";
      const error = new Error("Batas permintaan ke provider katalog tercapai. Silakan coba sebentar lagi.");
      error.code = "RATE_LIMITED";
      error.retryAfter = retryAfter;
      throw error;
    }

    // Tangani status HTTP 404 Not Found dari Tenrai (item tidak ditemukan)
    if (response.status === 404) {
      const error = new Error("Data tidak ditemukan pada provider katalog");
      error.code = "NOT_FOUND";
      error.status = 404;
      throw error;
    }

    // Jika provider mengalami error 5xx
    if (!response.ok) {
      const error = new Error(`Provider katalog mengembalikan error status ${response.status}`);
      error.code = "UPSTREAM_ERROR";
      error.status = response.status;
      throw error;
    }

    return await response.json();
  } catch (err) {
    throw normalizeUpstreamError(err);
  }
}

/**
 * Fungsi pembantu untuk memanggil endpoint Tenrai API (dengan 1x retry pada error jaringan/5xx)
 */
async function fetchTenrai(endpointPath) {
  const targetUrl = `${TENRAI_BASE_URL}${endpointPath}`;
  try {
    return await queue.add(() => attemptFetchTenrai(targetUrl));
  } catch (err) {
    if (err.code === "UPSTREAM_ERROR" || err.code === "UPSTREAM_TIMEOUT") {
      await new Promise((r) => setTimeout(r, 150));
      return await queue.add(() => attemptFetchTenrai(targetUrl));
    }
    throw err;
  }
}

/**
 * Pencarian anime atau manga ke Tenrai API
 * @param {'anime' | 'manga'} type 
 * @param {string} query 
 * @param {number} page 
 * @param {number} limit 
 */
async function searchCatalog(type, query, page = 1, limit = 20) {
  const cleanQuery = encodeURIComponent(query.trim());
  const endpoint = `/${type}?q=${cleanQuery}&page=${page}&limit=${limit}&sfw`;
  return await fetchTenrai(endpoint);
}

/**
 * Mengambil detail penuh judul; fallback ke endpoint dasar jika /full mengembalikan 404
 */
async function fetchDetailWithFullFallback(type, malId) {
  try {
    return await fetchTenrai(`/${type}/${malId}/full`);
  } catch (err) {
    if (err.code === "NOT_FOUND") {
      return await fetchTenrai(`/${type}/${malId}`);
    }
    throw err;
  }
}

/**
 * Mengambil detail lengkap satu anime atau manga (beserta characters & staff) dari Tenrai API
 * @param {'anime' | 'manga'} type
 * @param {number} malId
 */
async function getCatalogDetail(type, malId) {
  const [mainRes, charsRes, staffRes] = await Promise.allSettled([
    fetchDetailWithFullFallback(type, malId),
    fetchTenrai(`/${type}/${malId}/characters`),
    type === "anime" ? fetchTenrai(`/anime/${malId}/staff`) : Promise.resolve(null),
  ]);

  if (mainRes.status === "rejected") {
    throw mainRes.reason;
  }

  const basePayload = mainRes.value || {};
  return {
    ...basePayload,
    characters:
      charsRes.status === "fulfilled" && Array.isArray(charsRes.value?.data)
        ? charsRes.value.data
        : null,
    staff:
      staffRes.status === "fulfilled" && Array.isArray(staffRes.value?.data)
        ? staffRes.value.data
        : null,
  };
}

module.exports = {
  searchCatalog,
  getCatalogDetail,
  fetchTenrai,
};
