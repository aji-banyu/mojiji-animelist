"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import useAuthStore from "@/store/authStore";

/**
 * AuthGuard: Pembungkus halaman terproteksi yang memastikan sesi cookie terverifikasi
 * lewat GET /api/users/me sebelum merender konten atau mengalihkan ke /login/.
 */
let hasClientMounted = false;

export default function AuthGuard({ children }) {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);
  const hasCheckedSession = useAuthStore((s) => s.hasCheckedSession);
  const checkSession = useAuthStore((s) => s.checkSession);
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(() => hasClientMounted);

  useEffect(() => {
    hasClientMounted = true;
    setMounted(true);
  }, []);

  // Pastikan sesi terverifikasi ke server (tidak hanya mengandalkan cache localStorage)
  useEffect(() => {
    if (!mounted || hasCheckedSession || isLoggingOut) return;
    checkSession();
  }, [mounted, hasCheckedSession, isLoggingOut, checkSession]);

  useEffect(() => {
    if (!mounted || isLoading || isLoggingOut || !hasCheckedSession) return;

    if (!user) {
      const targetRedirect =
        pathname && pathname.startsWith("/") && pathname !== "/login/" && pathname !== "/login"
          ? `?redirect=${encodeURIComponent(pathname)}`
          : "";
      router.replace(`/login/${targetRedirect}`);
    }
  }, [user, isLoading, isLoggingOut, hasCheckedSession, pathname, router, mounted]);

  // Tampilkan loading saat proses mount & verifikasi sesi ke backend
  if (!mounted || isLoading || !hasCheckedSession) {
    return (
      <div className="flex flex-1 min-h-[calc(100dvh-4rem)] items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs sm:text-sm text-text-2 animate-pulse">Memeriksa sesi...</p>
        </div>
      </div>
    );
  }

  // Jika belum login, jangan render konten terproteksi saat proses redirect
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
