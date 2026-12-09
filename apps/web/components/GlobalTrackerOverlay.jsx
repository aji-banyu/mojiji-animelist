"use client";

import { useEffect } from "react";
import TrackerAuthModal from "@/components/ui/TrackerAuthModal";
import useAuthStore from "@/store/authStore";
import useTrackerStore from "@/store/trackerStore";
import useTrackerUiStore from "@/store/trackerUiStore";

/**
 * Host global untuk menyinkronkan daftar tracker user terautentikasi serta
 * merender modal login tamu dan toast notifikasi quick-add satu kali di root app.
 */
export default function GlobalTrackerOverlay() {
  const userId = useAuthStore((s) => s.user?.id || null);
  const authModalItem = useTrackerUiStore((s) => s.authModalItem);
  const closeAuthModal = useTrackerUiStore((s) => s.closeAuthModal);
  const toast = useTrackerUiStore((s) => s.toast);

  // Sinkronkan daftar tracker saat user login agar status centang pada CatalogCard akurat di seluruh halaman
  useEffect(() => {
    if (!userId) return;
    useTrackerStore.getState().fetchTrackerList().catch(() => { });
  }, [userId]);

  const toastDotClass =
    toast?.type === "error"
      ? "bg-destructive"
      : toast?.type === "info"
        ? "bg-accent"
        : "bg-status-active";

  return (
    <>
      <TrackerAuthModal
        isOpen={Boolean(authModalItem)}
        item={authModalItem}
        onClose={closeAuthModal}
      />

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-[200] max-w-[calc(100vw-2rem)] flex items-center gap-2 rounded-xl border border-border/60 bg-surface px-4 py-3 text-xs font-semibold text-text shadow-lg backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-none"
        >
          <span className={`flex h-2 w-2 rounded-full shrink-0 ${toastDotClass}`} />
          <span className="max-w-[260px] leading-snug">{toast.message}</span>
        </div>
      )}
    </>
  );
}
