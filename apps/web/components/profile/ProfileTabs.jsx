"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const PROFILE_TABS = [
  { id: "overview", label: "Statistik" },
  { id: "collection", label: "Koleksi" },
  { id: "history", label: "Aktivitas" },
  { id: "comments", label: "Komentar" },
];

/**
 * ProfileTabs — Tab navigasi horizontal pada halaman profil dengan garis indikator bergeser mulus.
 */
export default function ProfileTabs({ activeTab, onChangeTab }) {
  const containerRef = useRef(null);
  const tabRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const updateIndicator = useCallback(() => {
    const activeEl = tabRefs.current[activeTab];
    if (!activeEl) return;
    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeTab]);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateIndicator);
    const containerEl = containerRef.current;
    let observer = null;

    if (containerEl && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateIndicator);
      observer.observe(containerEl);
    }
    window.addEventListener("resize", updateIndicator);

    return () => {
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [updateIndicator]);

  return (
    <nav
      aria-label="Navigasi tab profil"
      className="mt-6 border-b border-border"
    >
      <div
        ref={containerRef}
        className="relative grid grid-cols-4 sm:flex sm:items-center sm:gap-0.5 sm:px-1"
      >
        {PROFILE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                if (el) tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={cn(
                "relative whitespace-nowrap px-1.5 py-2.5 text-center text-xs sm:px-4 sm:text-left sm:text-sm transition-colors duration-200 cursor-pointer select-none",
                active ? "font-bold text-primary" : "font-semibold text-text-2 hover:text-text"
              )}
            >
              {tab.label}
            </button>
          );
        })}

        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-0 left-0 h-[2px] bg-primary rounded-full transition-[transform,width,opacity] duration-300 ease-out",
            indicator.ready ? "opacity-100" : "opacity-0"
          )}
          style={{
            width: `${indicator.width}px`,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      </div>
    </nav>
  );
}
