import { create } from "zustand";

let activeToastTimer = null;
let toastSequence = 0;

/**
 * UI Store terpusat untuk quick-add Tracker (modal login tamu & toast notifikasi)
 * agar tidak menduplikasi DOM overlay di setiap instance CatalogCard.
 */
const useTrackerUiStore = create((set) => ({
  authModalItem: null,
  toast: null,

  openAuthModal: (item) =>
    set({
      authModalItem: item || null,
    }),

  closeAuthModal: () =>
    set({
      authModalItem: null,
    }),

  showToast: (message, type = "success", durationMs = 3200) => {
    if (activeToastTimer) {
      clearTimeout(activeToastTimer);
      activeToastTimer = null;
    }

    toastSequence += 1;
    const currentId = toastSequence;

    set({
      toast: { id: currentId, message, type },
    });

    if (typeof window !== "undefined" && durationMs > 0) {
      activeToastTimer = window.setTimeout(() => {
        set((state) =>
          state.toast?.id === currentId ? { toast: null } : state
        );
        activeToastTimer = null;
      }, durationMs);
    }
  },

  clearToast: () => {
    if (activeToastTimer) {
      clearTimeout(activeToastTimer);
      activeToastTimer = null;
    }
    set({ toast: null });
  },
}));

export default useTrackerUiStore;
