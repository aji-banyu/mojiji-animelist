"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/store/authStore";

/**
 * AuthGuard — Komponen pembungkus untuk halaman yang memerlukan login.
 *
 * Cara kerja:
 * 1. Menunggu client-side mount (menghindari hydration mismatch pada static export).
 * 2. Mengecek apakah user sudah login melalui authStore.
 * 3. Jika belum login → otomatis redirect ke /login.
 * 4. Jika sudah login → render halaman (children).
 */
// Flag modul agar navigasi SPA antar halaman tidak memicu ulang layar loading setelah hidrasi awal
let hasClientMounted = false;

export default function AuthGuard({ children }) {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);
  const router = useRouter();
  const [mounted, setMounted] = useState(() => hasClientMounted);

  useEffect(() => {
    hasClientMounted = true;
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isLoading || isLoggingOut) return;

    if (!user) {
      router.replace("/login/");
    }
  }, [user, isLoading, isLoggingOut, router, mounted]);

  // Tampilkan loading saat proses mount & pengecekan sesi
  if (!mounted || isLoading) {
    return (
      <div className="flex flex-1 min-h-[calc(100dvh-4rem)] items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs sm:text-sm text-text-2 animate-pulse">Memeriksa sesi...</p>
        </div>
      </div>
    );
  }

  // Jika belum login, jangan render apapun (sedang proses redirect)
  if (!user) {
    return (
      <div className="flex flex-1 min-h-[calc(100dvh-4rem)] items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs sm:text-sm text-text-2">
            {isLoggingOut ? "Mengalihkan ke beranda..." : "Mengalihkan ke login..."}
          </p>
        </div>
      </div>
    );
  }

  return children;
}
