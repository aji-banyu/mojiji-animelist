"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import useAuthStore from "@/store/authStore";
import TrackerList from "@/components/TrackerList";

export default function TrackerPage() {
  const user = useAuthStore((s) => s.user);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Cegah flash layout sebelum status auth terhidrasi
  if (!mounted) {
    return (
      <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 py-16 text-text flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-xs text-text-2">Memuat pelacak...</span>
        </div>
      </div>
    );
  }

  // Jika pengunjung sudah login, tampilkan antarmuka TrackerList penuh
  if (user) {
    return (
      <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-3 py-6 sm:py-12 text-text sm:px-6 lg:px-8 pb-24 md:pb-20 selection:bg-accent/30 selection:text-text">
        <div className="mx-auto max-w-7xl">
          <TrackerList />
        </div>
      </div>
    );
  }

  // Jika pengunjung publik (Guest), tampilkan Clean Guest Landing Teaser
  return (
    <div className="relative overflow-hidden flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 pt-14 pb-24 md:py-24 text-text flex items-center justify-center selection:bg-accent/30 selection:text-text">
      {/* Glow biru lembut di latar belakang agar terlihat jelas di Light & Dark Mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 sm:h-[26rem] sm:w-[38rem] rounded-full bg-primary/25 dark:bg-primary/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-2xl text-center space-y-6 sm:space-y-8">
        {/* Hero Title & Value Proposition */}
        <div className="space-y-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-text font-heading leading-[1.15]">
            Satu Tempat untuk Semua <br className="hidden sm:inline" />
            Daftar Anime &amp; Manga Kamu
          </h1>

          <p className="mx-auto max-w-lg text-sm sm:text-base text-text-2 leading-relaxed">
            Catat progres episode dan chapter dengan cepat, saring berdasarkan status koleksi,
            dan pantau daftar pribadimu kapan saja.
          </p>
        </div>

        {/* CTA Button */}
        <div className="flex justify-center pt-1">
          <Link
            href="/login/?redirect=/tracker/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-6 py-3 text-sm font-bold text-primary-foreground shadow-md transition-all select-none hover:shadow-lg active:scale-[0.98]"
          >
            <span>Masuk/Daftar Akun</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
