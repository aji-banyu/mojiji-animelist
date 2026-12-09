import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Profile Store — Menyimpan data profil yang bersifat lokal (nama tampilan, avatar, banner, bio).
 *
 * Karena backend belum mendukung upload gambar, nama tampilan, dan kolom bio,
 * data ini disimpan di localStorage per-user dan sinkron dengan authStore.
 */
const STORAGE_KEY = "mojiji_profile";

const DEFAULT_PROFILE = {
  displayName: "",
  bio: "",
  avatarUrl: "",
  bannerUrl: "",
  joinedAt: null,
  historyClearedAt: 0,
};

const useProfileStore = create(
  persist(
    (set, get) => ({
      ...DEFAULT_PROFILE,

      // --- Actions ---
      setDisplayName: (displayName) =>
        set({ displayName: String(displayName || "").slice(0, 50) }),

      setBio: (bio) => set({ bio: String(bio || "").slice(0, 70) }),

      setAvatarUrl: (url) => set({ avatarUrl: url || "" }),

      setBannerUrl: (url) => set({ bannerUrl: url || "" }),

      setJoinedAt: (date) => set({ joinedAt: date || null }),

      clearAllHistory: (latestTimestampMs = 0) =>
        set({
          historyClearedAt: Math.max(Date.now(), Number(latestTimestampMs) || 0),
        }),

      resetProfile: () => set({ ...DEFAULT_PROFILE }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
    }
  )
);

export default useProfileStore;
