const { z } = require("zod");

// Skema validasi untuk request registrasi (MJ-043)
const registerSchema = z.object({
  username: z
    .string({ required_error: "Username wajib diisi" })
    .trim()
    .min(3, "Username minimal terdiri dari 3 karakter")
    .max(50, "Username maksimal terdiri dari 50 karakter")
    .regex(/^[a-zA-Z0-9_]+$/, "Username hanya boleh memuat huruf, angka, dan garis bawah (_)"),
  email: z
    .string({ required_error: "Email wajib diisi" })
    .trim()
    .email("Format email tidak valid")
    .max(255, "Email maksimal terdiri dari 255 karakter")
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: "Password wajib diisi" })
    .min(8, "Password minimal terdiri dari 8 karakter"),
});

// Skema validasi untuk request login (MJ-044)
const loginSchema = z.object({
  email: z
    .string({ required_error: "Email wajib diisi" })
    .trim()
    .email("Format email tidak valid")
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: "Password wajib diisi" })
    .min(1, "Password tidak boleh kosong"),
});

// Middleware helper untuk validasi register
function validateRegister(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Format request body tidak valid",
        details: ["Body wajib berupa JSON object dan tidak boleh kosong"],
      },
    });
  }

  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    const issues = result.error.issues || result.error.errors || [];
    const details = issues.map((issue) => issue.message);
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validasi input registrasi gagal",
        details: details,
      },
    });
  }

  req.validatedData = result.data;
  next();
}

// Middleware helper untuk validasi login
function validateLogin(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Format request body tidak valid",
        details: ["Body wajib berupa JSON object dan tidak boleh kosong"],
      },
    });
  }

  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    const issues = result.error.issues || result.error.errors || [];
    const details = issues.map((issue) => issue.message);
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validasi input login gagal",
        details: details,
      },
    });
  }

  req.validatedData = result.data;
  next();
}

const ALLOWED_BANNER_PRESETS = new Set([
  "preset:seigaiha",
  "preset:halftone",
  "preset:asanoha",
  "preset:cinema",
  "preset:sakura-ink",
  // Kompatibilitas mundur preset lama
  "preset:ocean",
  "preset:indigo",
  "preset:sunset",
  "preset:forest",
  "preset:slate",
]);

const INTERNAL_MEDIA_URL_REGEX =
  /^\/api\/users\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidHttpImageUrl(val) {
  if (!val) return true;
  if (/^data:/i.test(val)) return false;
  if (INTERNAL_MEDIA_URL_REGEX.test(val)) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

// Skema validasi untuk pembaruan profil pengguna (PATCH /api/users/me)
const updateProfileSchema = z.object({
  displayName: z
    .string({ invalid_type_error: "Nama tampilan harus berupa teks" })
    .trim()
    .max(50, "Nama tampilan maksimal 50 karakter")
    .optional()
    .nullable(),
  bio: z
    .string({ invalid_type_error: "Bio harus berupa teks" })
    .trim()
    .max(160, "Bio maksimal 160 karakter")
    .optional()
    .nullable(),
  avatarUrl: z
    .string({ invalid_type_error: "URL foto profil harus berupa teks" })
    .trim()
    .max(500, "URL foto profil maksimal 500 karakter")
    .refine(isValidHttpImageUrl, {
      message: "URL foto profil harus berupa tautan http/https yang valid (bukan data Base64)",
    })
    .optional()
    .nullable(),
  bannerUrl: z
    .string({ invalid_type_error: "Banner profil harus berupa teks" })
    .trim()
    .max(500, "URL banner profil maksimal 500 karakter")
    .refine(
      (val) => !val || ALLOWED_BANNER_PRESETS.has(val) || isValidHttpImageUrl(val),
      {
        message:
          "Banner profil harus berupa preset tema atau tautan http/https yang valid (bukan data Base64)",
      }
    )
    .optional()
    .nullable(),
});

// Middleware helper untuk validasi update profil
function validateUpdateProfile(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Format request body tidak valid",
        details: ["Body wajib berupa JSON object"],
      },
    });
  }

  const result = updateProfileSchema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || result.error.errors || [];
    const details = issues.map((issue) => issue.message);
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validasi pembaruan profil gagal",
        details,
      },
    });
  }

  const data = result.data;
  req.validatedData = {
    displayName: data.displayName ? data.displayName : null,
    bio: data.bio ? data.bio : null,
    avatarUrl: data.avatarUrl ? data.avatarUrl : null,
    bannerUrl: data.bannerUrl ? data.bannerUrl : null,
    hasDisplayName: Object.prototype.hasOwnProperty.call(req.body, "displayName"),
    hasBio: Object.prototype.hasOwnProperty.call(req.body, "bio"),
    hasAvatarUrl: Object.prototype.hasOwnProperty.call(req.body, "avatarUrl"),
    hasBannerUrl: Object.prototype.hasOwnProperty.call(req.body, "bannerUrl"),
  };
  next();
}

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  ALLOWED_BANNER_PRESETS,
  validateRegister,
  validateLogin,
  validateUpdateProfile,
};
