"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const PROFILE_TABS = [
  { id: "overview", label: "Statistik" },
  { id: "history", label: "Aktivitas" },
  { id: "comments", label: "Komentar" },
];

/**
 * ProfileTabs - Tab navigasi horizontal pada halaman profil dengan indikator aktif.
 */
export default function ProfileTabs({ activeTab, onChangeTab, counts = {} }) {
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
  }, [updateIndicator, counts]);

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % PROFILE_TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + PROFILE_TABS.length) % PROFILE_TABS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = PROFILE_TABS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = PROFILE_TABS[nextIdx];
      onChangeTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  return (
    <nav
      aria-label="Navigasi tab profil"
      className="mt-5 sm:mt-6 border-b border-border"
    >
      <div
        ref={containerRef}
        role="tablist"
        aria-label="Bagian profil"
        className="relative grid grid-cols-3 sm:flex sm:items-center sm:gap-1 sm:px-1"
      >
        {PROFILE_TABS.map((tab, idx) => {
          const active = activeTab === tab.id;
          const badgeCount = counts[tab.id];
          return (
            <button
              key={tab.id}
              id={`profile-tab-${tab.id}`}
              ref={(el) => {
                if (el) tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              aria-controls={`profile-panel-${tab.id}`}
              onClick={() => onChangeTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                "relative inline-flex min-h-[44px] items-center justify-center sm:justify-start gap-1.5 whitespace-nowrap px-2 py-2.5 text-center text-xs sm:px-4 sm:text-left sm:text-sm transition-colors duration-200 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded-t-md",
                active
                  ? "font-bold text-primary-text"
                  : "font-semibold text-text-2 hover:text-text"
              )}
            >
              <span>{tab.label}</span>
              {typeof badgeCount === "number" && badgeCount > 0 && (
                <span
                  className={cn(
                    "hidden sm:inline-flex items-center justify-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none transition-colors",
                    active
                      ? "bg-primary-soft border-primary/25 text-primary-text"
                      : "bg-surface-2 border-border text-text-2"
                  )}
                >
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              )}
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
