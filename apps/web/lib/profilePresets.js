/**
 * Preset grafis banner anti-slop, resolusi URL media server, dan kompresi biner untuk unggahan
 * langsung ke backend (user_service.user_media). Tidak menyimpan gambar di localStorage.
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");

const INTERNAL_MEDIA_URL_REGEX =
  /^\/api\/users\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PROFILE_BANNER_PRESETS = [
  {
    id: "preset:seigaiha",
    label: "Seigaiha",
    subtitle: "Gelombang Jepang",
  },
  {
    id: "preset:halftone",
    label: "Halftone",
    subtitle: "Screentone Manga",
  },
  {
    id: "preset:asanoha",
    label: "Asanoha",
    subtitle: "Geometri Daun",
  },
  {
    id: "preset:cinema",
    label: "Filmstrip",
    subtitle: "Frame 35mm",
  },
  {
    id: "preset:sakura-ink",
    label: "Sumi-e",
    subtitle: "Tinta & Cap",
  },
];

const LEGACY_PRESET_ALIAS = {
  "preset:ocean": "preset:seigaiha",
  "preset:indigo": "preset:cinema",
  "preset:sunset": "preset:halftone",
  "preset:forest": "preset:asanoha",
  "preset:slate": "preset:sakura-ink",
};

const PRESET_IDS = new Set(PROFILE_BANNER_PRESETS.map((p) => p.id));

export function normalizeBannerPresetId(value) {
  if (typeof value !== "string") return "preset:seigaiha";
  if (PRESET_IDS.has(value)) return value;
  if (LEGACY_PRESET_ALIAS[value]) return LEGACY_PRESET_ALIAS[value];
  return "preset:seigaiha";
}

export function isPresetBanner(value) {
  return (
    typeof value === "string" &&
    (PRESET_IDS.has(value) || Boolean(LEGACY_PRESET_ALIAS[value]))
  );
}

export function isValidProfileImageUrl(value) {
  if (!value) return true;
  const trimmed = String(value).trim();
  if (!trimmed) return true;
  if (/^data:/i.test(trimmed)) return false;
  if (INTERNAL_MEDIA_URL_REGEX.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function resolveProfileMediaUrl(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || /^data:/i.test(trimmed)) return "";
  if (INTERNAL_MEDIA_URL_REGEX.test(trimmed)) {
    return `${API_BASE_URL}${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

/**
 * Kompres file gambar lokal menjadi binary Blob ringan (JPEG/WebP) untuk diunggah ke backend.
 * Hasilnya berupa Blob sementara di memori, bukan string Base64 di localStorage.
 */
export function compressImageFileToBlob(
  file,
  { maxWidth = 512, maxHeight = 512, quality = 0.84 } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file || typeof window === "undefined") {
      reject(new Error("Berkas gambar tidak valid."));
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      reject(new Error("Format gambar harus JPEG, PNG, atau WebP."));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxWidth / w, maxHeight / h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        const targetMime = file.type === "image/png" ? "image/png" : "image/jpeg";
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error("Gagal memproses berkas gambar."));
              return;
            }
            if (blob.size > 2 * 1024 * 1024) {
              // Fallback kompresi JPEG lebih kecil jika PNG melebihi 2MB
              canvas.toBlob(
                (jpegBlob) => {
                  if (!jpegBlob || jpegBlob.size > 2 * 1024 * 1024) {
                    reject(new Error("Ukuran gambar setelah kompresi masih melebihi 2 MB."));
                    return;
                  }
                  resolve(jpegBlob);
                },
                "image/jpeg",
                0.8
              );
              return;
            }
            resolve(blob);
          },
          targetMime,
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Berkas tidak dapat dibaca sebagai gambar."));
    };
    img.src = objectUrl;
  });
}

export function decodeCommentEntities(text) {
  if (typeof text !== "string" || !text) return "";
  return text
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

export function getUserInitials(displayName, username) {
  const source = (displayName || username || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
