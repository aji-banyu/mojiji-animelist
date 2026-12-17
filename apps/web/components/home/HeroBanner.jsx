"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Loader2, Pause, Play, Plus } from "lucide-react";
import RatingBadge from "@/components/ui/RatingBadge";
import TrackerAuthModal from "@/components/ui/TrackerAuthModal";
import useAuthStore from "@/store/authStore";
import useFilterStore from "@/store/filterStore";
import useTrackerStore, { getTrackerCompositeKey } from "@/store/trackerStore";

/**
 * Isolated Hero Carousel Banner for Beranda so 6s auto-slide ticks do not re-render sliders.
 */
export default function HeroBanner({ heroItems = [], onNotify }) {
  const currentHeroIndex = useFilterStore((state) => state.homeHeroIndex);
  const setCurrentHeroIndex = useFilterStore((state) => state.setHomeHeroIndex);

  const trackerItems = useTrackerStore((state) => state.items);
  const addTrackerItem = useTrackerStore((state) => state.addTrackerItem);

  const [submittingId, setSubmittingId] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const trackedKeys = useMemo(() => {
    const keys = new Set();
    for (const it of trackerItems) {
      keys.add(
        getTrackerCompositeKey(
          it.mediaType || it.media_type || "anime",
          it.malId ?? it.mal_id
        )
      );
    }
    return keys;
  }, [trackerItems]);

  // Auto-slide 6 detik sinkron dengan timer animasi progress bar (berhenti saat dijeda / reduced motion)
  useEffect(() => {
    if (heroItems.length <= 1 || isPaused || prefersReducedMotion) return;
    const timer = setTimeout(() => {
      setCurrentHeroIndex((prev) => (prev + 1) % heroItems.length);
    }, 6000);
    return () => clearTimeout(timer);
  }, [heroItems.length, currentHeroIndex, setCurrentHeroIndex, isPaused, prefersReducedMotion]);

  const safeHeroIndex =
    heroItems.length > 0 ? currentHeroIndex % heroItems.length : 0;
  const activeHero = heroItems[safeHeroIndex] || heroItems[0];

  if (!activeHero) return null;

  const heroType = activeHero.type || "anime";
  const heroFormat = (() => {
    const raw = activeHero.format || activeHero.typeLabel;
    if (raw && raw.toLowerCase() !== heroType.toLowerCase()) {
      return raw;
    }
    return heroType === "anime" ? "TV" : null;
  })();
  const isTracked = trackedKeys.has(getTrackerCompositeKey(heroType, activeHero.id));
  const isSubmitting = submittingId === activeHero.id;

  const handleQuickAdd = async (item) => {
    if (isSubmitting) return;

    const user = useAuthStore.getState().user;
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    const itemType = item.type || "anime";
    if (trackedKeys.has(getTrackerCompositeKey(itemType, item.id))) {
      onNotify?.(`"${item.title}" sudah ada di Tracker kamu.`, "info");
      return;
    }

    setSubmittingId(item.id);
    try {
      const result = await addTrackerItem({
        type: itemType,
        malId: item.id,
        status: "plan",
        progress: 0,
        metadata: {
          title: item.title,
          imageUrl: item.image,
        },
      });

      if (result.alreadyExists) {
        onNotify?.(`"${item.title}" sudah ada di Tracker kamu.`, "info");
      } else {
        onNotify?.(`"${item.title}" ditambahkan ke Tracker.`, "success");
      }
    } catch (err) {
      const msg =
        err?.status === 401
          ? "Sesi login berakhir. Silakan masuk kembali."
          : err?.isOffline || err?.status === 503 || err?.code === "ERR_NETWORK"
            ? "Koneksi terputus. Gagal menambahkan ke Tracker."
            : err?.error?.message || "Gagal menambahkan ke Tracker.";
      onNotify?.(msg, "error");
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section className="relative w-full bg-bg min-h-[430px] sm:min-h-[540px] flex flex-col justify-end overflow-hidden">
      {/* Latar Belakang Wallpaper/Backdrop Anime HD 1080p */}
      {activeHero.bannerImage || activeHero.image ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={activeHero.bannerImage || activeHero.image}
          alt={activeHero.title}
          width={1920}
          height={1080}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-top sm:object-center select-none scale-[1.03] sm:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-surface" />
      )}

      {/* Scrim Atas Mobile agar logo & tombol navbar transparan selalu terbaca jelas di tema light maupun dark */}
      <div className="sm:hidden absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-bg/75 dark:from-[#0b0d12]/65 to-transparent pointer-events-none" />

      {/* Scrim Bawah Mobile (< sm) merata kiri-kanan untuk kontras teks penuh */}
      <div
        className="sm:hidden absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to top, var(--bg) 0%, var(--bg) 28%, color-mix(in srgb, var(--bg) 82%, transparent) 54%, color-mix(in srgb, var(--bg) 38%, transparent) 78%, transparent 100%)",
        }}
      />

      {/* Scrim Radial Desktop (>= sm) */}
      <div
        className="hidden sm:block absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 62% 80% at 0% 80%, var(--bg) 0%, var(--bg) 26%, color-mix(in srgb, var(--bg) 90%, transparent) 44%, color-mix(in srgb, var(--bg) 68%, transparent) 58%, color-mix(in srgb, var(--bg) 42%, transparent) 72%, color-mix(in srgb, var(--bg) 20%, transparent) 85%, color-mix(in srgb, var(--bg) 6%, transparent) 95%, transparent 100%)",
        }}
      />

      {/* Masking Halus Batas Bawah */}
      <div
        className="absolute inset-x-0 bottom-0 h-14 sm:h-20 pointer-events-none"
        style={{
          background:
            "linear-gradient(to top, var(--bg) 0%, color-mix(in srgb, var(--bg) 85%, transparent) 30%, color-mix(in srgb, var(--bg) 30%, transparent) 65%, transparent 100%)",
        }}
      />

      {/* Konten Hero Kiri */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8 pt-24 sm:pt-32 pb-6 sm:pb-9 flex flex-col justify-end">
        <div className="max-w-2xl space-y-2.5 sm:space-y-4 pb-1 sm:pb-3">
          {/* Judul — di atas (Opsi A) */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-text tracking-tight leading-[1.12] font-heading select-none text-shadow-media line-clamp-2 sm:line-clamp-none">
            {activeHero.title}
          </h1>

          {/* Badge metadata: RatingBadge + Tahun + Format + Tipe + Genre — dirapikan untuk mobile */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <RatingBadge
              score={activeHero.score}
              size="hero"
              className="px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs leading-tight gap-1 [&>svg]:h-2.5 [&>svg]:w-2.5 sm:[&>svg]:h-3 sm:[&>svg]:w-3"
            />

            {[
              activeHero.year ? { key: "year", label: activeHero.year } : null,
              heroFormat ? { key: "format", label: heroFormat } : null,
              heroType && heroType.toLowerCase() !== heroFormat?.toLowerCase()
                ? { key: "type", label: heroType, extraClass: "capitalize" }
                : null,
              activeHero.genres?.[0]
                ? { key: "genre", label: activeHero.genres[0] }
                : null,
            ]
              .filter(Boolean)
              .map((tag) => (
                <span
                  key={tag.key}
                  className={`inline-flex items-center justify-center px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-[4px] bg-surface-2 text-text dark:text-[#d4e4ed] border border-border/70 text-[10px] sm:text-xs font-semibold leading-tight select-none ${
                    tag.extraClass || ""
                  }`.trim()}
                >
                  {tag.label}
                </span>
              ))}
          </div>

          <p className="text-xs sm:text-[15px] font-medium text-text leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-xl text-shadow-media">
            {activeHero.synopsis}
          </p>

          {/* Tombol Aksi Hero (min 44px touch target di mobile, tanpa colored glow) */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
            <Link
              href={`/detail/?type=${heroType}&id=${activeHero.id}`}
              className="inline-flex min-h-[44px] sm:min-h-[42px] items-center justify-center px-4 sm:px-6 py-2 sm:py-2.5 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs sm:text-sm transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer"
            >
              Lihat detail
            </Link>

            <button
              type="button"
              onClick={() => handleQuickAdd(activeHero)}
              disabled={isSubmitting}
              className="inline-flex min-h-[44px] sm:min-h-[42px] items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-md text-xs sm:text-sm font-bold bg-secondary hover:bg-secondary-hover text-secondary-foreground transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} strokeWidth={2.5} aria-hidden="true" className="animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : isTracked ? (
                <>
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>Di Tracker</span>
                </>
              ) : (
                <>
                  <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>Tracker</span>
                </>
              )}
            </button>
          </div>

          {/* Indikator Banner dengan target sentuh lega + tombol Jeda (R-03 & R-39) */}
          <div className="flex items-center gap-1 sm:gap-1.5 pt-2 sm:pt-4">
            {heroItems.map((_, idx) => {
              const isActive = safeHeroIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentHeroIndex(idx)}
                  aria-label={`Pindah ke slide ${idx + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group relative flex min-h-[44px] items-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded cursor-pointer"
                >
                  <span
                    className={`relative block h-1.5 w-6 sm:w-8 rounded-full overflow-hidden transition-colors duration-300 ${
                      isActive
                        ? "bg-indicator-inactive"
                        : "bg-indicator-inactive group-hover:bg-indicator-inactive-hover"
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`${safeHeroIndex}-${isPaused ? "paused" : "play"}`}
                        className="absolute inset-y-0 left-0 rounded-full bg-accent"
                        style={
                          isPaused || prefersReducedMotion
                            ? { width: "100%" }
                            : { animation: "heroProgressBar 6s linear forwards" }
                        }
                      />
                    )}
                  </span>
                </button>
              );
            })}

            {heroItems.length > 1 && !prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Lanjutkan slide otomatis" : "Jeda slide otomatis"}
                title={isPaused ? "Lanjutkan slide" : "Jeda slide"}
                className="ml-1 inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md text-text-2 hover:bg-surface-2 hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer"
              >
                {isPaused ? (
                  <Play size={13} aria-hidden="true" />
                ) : (
                  <Pause size={13} aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Prompt Auth Sinematik untuk Tamu yang Mengklik + Tracker di Hero Banner */}
      <TrackerAuthModal
        isOpen={showAuthModal}
        item={{
          id: activeHero.id,
          type: heroType,
          title: activeHero.title,
          year: activeHero.year,
          format: heroFormat,
          score: activeHero.score,
          synopsis: activeHero.synopsis,
          poster: activeHero.image,
          bannerImage: activeHero.bannerImage,
          redirectPath: "/",
        }}
        onClose={() => setShowAuthModal(false)}
        disableEnrich
      />
    </section>
  );
}

