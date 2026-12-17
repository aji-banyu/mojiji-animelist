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

  // Jika pengunjung publik (Guest), tampilkan Guest Landing Teaser tanpa glow orb dekoratif
  return (
    <div className="relative overflow-hidden flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 pt-14 pb-24 md:py-24 text-text flex items-center justify-center selection:bg-accent/30 selection:text-text">
      <div className="relative z-10 mx-auto w-full max-w-xl rounded-xl border border-border bg-surface px-6 py-10 sm:px-10 sm:py-12 text-center space-y-6">
        {/* Hero Title & Value Proposition */}
        <div className="space-y-3.5">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-text font-heading leading-[1.15]">
            Kelola Daftar Anime &amp; Manga di Satu Tempat
          </h1>

          <p className="mx-auto max-w-md text-sm sm:text-base text-text-2 leading-relaxed">
            Catat progres episode dan chapter, saring berdasarkan status koleksi,
            dan lanjutkan tontonan dari perangkat mana saja.
          </p>
        </div>

        {/* CTA Button (min 44px touch target) */}
        <div className="flex justify-center pt-1">
          <Link
            href="/login/?redirect=/tracker/"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-6 py-3 text-sm font-bold text-primary-foreground transition-colors select-none active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <span>Masuk untuk Mulai Mencatat</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
