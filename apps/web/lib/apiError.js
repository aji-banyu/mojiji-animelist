/**
 * Utilitas terpusat untuk mendeteksi pembatalan request (AbortController / Axios)
 * dan mengekstrak pesan error ramah dari respons standar API Gateway.
 */

export function isCanceledRequest(err, signal = null) {
  return Boolean(
    signal?.aborted ||
      err?.isCanceled ||
      err?.name === "AbortError" ||
      err?.name === "CanceledError" ||
      err?.code === "ERR_CANCELED"
  );
}

export function extractApiErrorMessage(
  err,
  fallbackMessage,
  {
    unauthorizedMessage = "Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.",
    rateLimitFallback = "Terlalu banyak permintaan. Harap tunggu beberapa saat sebelum mencoba lagi.",
  } = {}
) {
  if (err?.status === 401) {
    return unauthorizedMessage;
  }

  if (err?.status === 429) {
    return err?.error?.message || rateLimitFallback;
  }

  // Jangan tampilkan pesan teknis internal (skema DB / nomor migrasi / 5xx non-offline) ke pengguna
  if (
    err?.error?.code === "SCHEMA_NOT_MIGRATED" ||
    (typeof err?.status === "number" && err.status >= 500 && !err?.isOffline)
  ) {
    return fallbackMessage;
  }

  const details = err?.error?.details;
  if (Array.isArray(details) && details.length > 0) {
    const first = details[0];
    if (typeof first === "string" && first.trim()) return first;
    if (typeof first?.message === "string" && first.message.trim()) {
      return first.message;
    }
  }

  if (typeof err?.error?.message === "string" && err.error.message.trim()) {
    if (/(skema|migrasi\s+\d+|postgres|sql)/i.test(err.error.message)) {
      return fallbackMessage;
    }
    return err.error.message;
  }

  return fallbackMessage;
}
