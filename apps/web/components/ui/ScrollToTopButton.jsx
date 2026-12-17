"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/**
 * Tombol mengambang transparan (glass) untuk menggulir halaman kembali ke paling atas.
 */
export default function ScrollToTopButton({
  threshold = 420,
  className = "",
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScrollVisibility = () => {
      const shouldShow = window.scrollY > threshold;
      setVisible((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    handleScrollVisibility();
    window.addEventListener("scroll", handleScrollVisibility, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollVisibility);
  }, [threshold]);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Gulir ke atas"
      title="Kembali ke atas"
      className={`fixed bottom-20 md:bottom-7 right-4 sm:right-6 lg:right-8 z-40 hidden md:flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-border/80 dark:border-white/15 bg-surface/45 dark:bg-surface/35 text-text shadow-sm backdrop-blur-md transition-all duration-200 ease-out hover:bg-surface/75 dark:hover:bg-surface/60 hover:border-primary/60 hover:text-primary-text hover:-translate-y-0.5 hover:shadow-md active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer select-none ${
        visible
          ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
          : "opacity-0 translate-y-3 scale-95 pointer-events-none"
      } ${className}`}
    >
      <ArrowUp size={18} strokeWidth={2.2} />
    </button>
  );
}
