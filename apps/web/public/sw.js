/**
 * Service Worker MOJIJI — Menangani Web Push Notification untuk fitur Manual Reminder (MJ-133 / US-006).
 */

const DEFAULT_TITLE = "Pengingat MOJIJI";
const DEFAULT_BODY = "Waktunya melanjutkan anime atau manga pilihanmu!";
const DEFAULT_ICON = "/images/logo_mojiji.png";
const FALLBACK_URL = "/reminder/";

function normalizeNotificationTargetUrl(rawUrl) {
  try {
    const candidate = typeof rawUrl === "string" && rawUrl.trim() ? rawUrl.trim() : FALLBACK_URL;
    const parsed = new URL(candidate, self.location.origin);

    // Tolak navigasi ke origin eksternal demi keamanan
    if (parsed.origin !== self.location.origin) {
      return new URL(FALLBACK_URL, self.location.origin).href;
    }

    // Selaraskan path Next.js static export (trailingSlash: true) misal /detail?type=... -> /detail/?type=...
    if (parsed.pathname === "/detail") {
      parsed.pathname = "/detail/";
    } else if (parsed.pathname === "/reminder") {
      parsed.pathname = "/reminder/";
    }

    return parsed.href;
  } catch {
    return new URL(FALLBACK_URL, self.location.origin).href;
  }
}

function parsePushPayload(event) {
  if (!event || !event.data) {
    return {
      title: DEFAULT_TITLE,
      body: DEFAULT_BODY,
      url: FALLBACK_URL,
      reminderId: null,
    };
  }

  try {
    const json = event.data.json();
    if (json && typeof json === "object") {
      return {
        title: typeof json.title === "string" && json.title.trim() ? json.title.trim() : DEFAULT_TITLE,
        body: typeof json.body === "string" && json.body.trim() ? json.body.trim() : DEFAULT_BODY,
        url: typeof json.url === "string" ? json.url : FALLBACK_URL,
        reminderId: json.reminderId || null,
      };
    }
  } catch {
    // Fallback jika payload berupa plain text
  }

  try {
    const text = event.data.text();
    return {
      title: DEFAULT_TITLE,
      body: typeof text === "string" && text.trim() ? text.trim() : DEFAULT_BODY,
      url: FALLBACK_URL,
      reminderId: null,
    };
  } catch {
    return {
      title: DEFAULT_TITLE,
      body: DEFAULT_BODY,
      url: FALLBACK_URL,
      reminderId: null,
    };
  }
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const payload = parsePushPayload(event);
  const targetUrl = normalizeNotificationTargetUrl(payload.url);

  const options = {
    body: payload.body,
    icon: DEFAULT_ICON,
    badge: DEFAULT_ICON,
    tag: payload.reminderId ? `mojiji-reminder-${payload.reminderId}` : "mojiji-reminder",
    renotify: true,
    data: {
      url: targetUrl,
      reminderId: payload.reminderId,
    },
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = normalizeNotificationTargetUrl(
    event.notification && event.notification.data ? event.notification.data.url : FALLBACK_URL
  );

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (windowClients) => {
        // 1. Fokus ke tab yang sudah berada tepat di URL tujuan
        for (const client of windowClients) {
          if (client.url === targetUrl && typeof client.focus === "function") {
            return client.focus();
          }
        }

        // 2. Atau pakai tab MOJIJI yang sedang terbuka lalu arahkan ke detail terkait
        for (const client of windowClients) {
          if (
            typeof client.url === "string" &&
            client.url.startsWith(self.location.origin) &&
            typeof client.focus === "function"
          ) {
            await client.focus();
            if (typeof client.navigate === "function") {
              return client.navigate(targetUrl);
            }
            return client;
          }
        }

        // 3. Jika belum ada tab terbuka, buka tab baru ke detail judul
        if (typeof self.clients.openWindow === "function") {
          return self.clients.openWindow(targetUrl);
        }
        return null;
      })
  );
});
