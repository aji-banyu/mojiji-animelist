import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { getMeApi, updateUserProfileApi, uploadProfileMediaApi } from "@/lib/api";

let inflightSessionPromise = null;

function sanitizeStoredUrl(val) {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed || /^data:/i.test(trimmed)) return null;
  return trimmed;
}

function normalizeAuthUser(userData) {
  if (!userData || typeof userData !== "object" || !userData.id) {
    return null;
  }
  return {
    id: userData.id,
    username: userData.username || "",
    email: userData.email || "",
    displayName: userData.displayName ?? userData.display_name ?? null,
    bio: userData.bio ?? null,
    avatarUrl: sanitizeStoredUrl(userData.avatarUrl ?? userData.avatar_url),
    bannerUrl: sanitizeStoredUrl(userData.bannerUrl ?? userData.banner_url),
    createdAt: userData.createdAt ?? userData.created_at ?? null,
  };
}

function purgeLegacyLocalProfileStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("mojiji_profile");
    window.localStorage.removeItem("mojiji_profile_v2");
  } catch {
    // Abaikan jika akses storage dibatasi
  }
}

/**
 * Auth Store: Menyimpan data profil akun non-sensitif yang disinkronkan dengan backend.
 * Sesi dikelola oleh cookie httpOnly dari User Service; tidak menyimpan gambar Base64 di localStorage.
 */
const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isLoggingOut: false,
      hasCheckedSession: false,

      login: (userData) => {
        purgeLegacyLocalProfileStorage();
        const normalized = normalizeAuthUser(userData);
        set({
          user: normalized,
          isLoading: false,
          isLoggingOut: false,
          hasCheckedSession: true,
        });
      },

      logout: () => {
        inflightSessionPromise = null;
        purgeLegacyLocalProfileStorage();
        set({
          user: null,
          isLoading: false,
          hasCheckedSession: true,
        });
      },

      setLoading: (value) =>
        set({
          isLoading: value,
        }),

      setLoggingOut: (value) =>
        set({
          isLoggingOut: Boolean(value),
        }),

      updateProfile: async ({ displayName, bio, avatarUrl, bannerUrl }) => {
        const res = await updateUserProfileApi({
          displayName,
          bio,
          avatarUrl,
          bannerUrl,
        });
        if (res?.success && res?.data) {
          const normalized = normalizeAuthUser(res.data.user || res.data);
          set({ user: normalized });
          return normalized;
        }
        return get().user;
      },

      uploadProfileMedia: async (fileBlob, kind) => {
        const res = await uploadProfileMediaApi(fileBlob, kind);
        if (res?.success && res?.data) {
          if (res.data.user) {
            const normalized = normalizeAuthUser(res.data.user);
            set({ user: normalized });
          } else if (res.data.url && get().user) {
            set({
              user: {
                ...get().user,
                ...(kind === "banner"
                  ? { bannerUrl: res.data.url }
                  : { avatarUrl: res.data.url }),
              },
            });
          }
          return res.data;
        }
        return null;
      },

      checkSession: async ({ force = false } = {}) => {
        purgeLegacyLocalProfileStorage();
        if (inflightSessionPromise && !force) {
          return inflightSessionPromise;
        }

        const runCheck = (async () => {
          try {
            const res = await getMeApi();
            if (res?.success && res?.data) {
              const userData = res.data.user || res.data;
              const normalized = normalizeAuthUser(userData);
              set({
                user: normalized,
                isLoggingOut: false,
                hasCheckedSession: true,
              });
              return normalized;
            }
            set({ user: null, hasCheckedSession: true });
            return null;
          } catch (e) {
            if (e?.status === 401 || e?.status === 403) {
              set({ user: null, hasCheckedSession: true });
              return null;
            }
            const currentUser = get().user;
            set({ hasCheckedSession: true });
            return currentUser;
          } finally {
            inflightSessionPromise = null;
          }
        })();

        inflightSessionPromise = runCheck;
        return runCheck;
      },
    }),
    {
      name: "mojiji_auth",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
      // Hanya simpan identitas ringan agar tidak menyimpan gambar di localStorage
      partialize: (state) => ({
        user: state.user
          ? {
              id: state.user.id,
              username: state.user.username,
              email: state.user.email,
              displayName: state.user.displayName,
              bio: state.user.bio,
              createdAt: state.user.createdAt,
            }
          : null,
      }),
    }
  )
);

export default useAuthStore;
