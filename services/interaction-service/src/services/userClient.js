const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveUserServiceUrl() {
  if (process.env.USER_SERVICE_URL) {
    return process.env.USER_SERVICE_URL.replace(/\/+$/, "");
  }
  return process.platform === "win32"
    ? "http://localhost:4001"
    : "http://user-service:4001";
}

/**
 * Mengambil peta profil publik (displayName & avatarUrl) dari User Service secara batch.
 * Bersifat best-effort agar endpoint komentar tetap berfungsi normal meski User Service sibuk.
 */
async function fetchPublicProfilesMap(userIds = []) {
  const validIds = Array.from(
    new Set(
      (userIds || [])
        .map((id) => String(id || "").trim())
        .filter((id) => UUID_REGEX.test(id))
    )
  ).slice(0, 100);

  if (validIds.length === 0) {
    return {};
  }

  try {
    const baseUrl = resolveUserServiceUrl();
    const targetUrl = `${baseUrl}/api/users/public-profiles?ids=${encodeURIComponent(
      validIds.join(",")
    )}`;

    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "MOJIJI-Interaction-Service/1.0",
      },
      signal: AbortSignal.timeout(2000),
    });

    if (!response.ok) {
      return {};
    }

    const json = await response.json();
    const profiles = json?.data?.profiles;
    return profiles && typeof profiles === "object" ? profiles : {};
  } catch {
    return {};
  }
}

module.exports = {
  fetchPublicProfilesMap,
};
