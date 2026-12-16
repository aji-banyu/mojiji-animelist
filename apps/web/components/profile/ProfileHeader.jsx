"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Bell,
  Calendar,
  LogOut,
  MoreVertical,
  SquarePen,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ProfileBannerArt from "@/components/profile/ProfileBannerArt";
import {
  getUserInitials,
  isPresetBanner,
  resolveProfileMediaUrl,
} from "@/lib/profilePresets";

/**
 * ProfileHeader - Bagian atas halaman profil menampilkan banner grafis/gambar server,
 * avatar, nama, bio, tanggal bergabung, serta tombol aksi terintegrasi backend.
 */
export default function ProfileHeader({ user, onEditProfile }) {
  const displayName = (user?.displayName || "").trim().slice(0, 50);
  const bio = (user?.bio || "").trim().slice(0, 160);
  const resolvedAvatarUrl = resolveProfileMediaUrl(user?.avatarUrl);

  const rawBanner = user?.bannerUrl || "";
  const isPreset = !rawBanner || isPresetBanner(rawBanner);
  const resolvedBannerUrl = isPreset ? "" : resolveProfileMediaUrl(rawBanner);

  const hasDisplayName = Boolean(displayName);
  const initials = getUserInitials(displayName, user?.username);

  const mobileMenuRef = useRef(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const hasVisibleAvatar = Boolean(resolvedAvatarUrl) && !avatarImgFailed;

  useEffect(() => {
    setAvatarImgFailed(false);
  }, [resolvedAvatarUrl]);

  useEffect(() => {
    setBannerImgFailed(false);
  }, [resolvedBannerUrl]);

  // Tutup pratinjau foto profil dengan tombol Escape & kunci scroll latar saat terbuka
  useEffect(() => {
    if (!avatarPreviewOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") setAvatarPreviewOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEsc);
    };
  }, [avatarPreviewOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleOutsideClick = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileMenuOpen]);

  const rawJoinedAt = user?.createdAt || user?.created_at || null;
  const parsedJoinedAt = rawJoinedAt ? new Date(rawJoinedAt) : null;
  const joinedDate =
    parsedJoinedAt && !Number.isNaN(parsedJoinedAt.getTime())
      ? parsedJoinedAt.toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        })
      : null;

  return (
    <section className="relative w-full">
      {/* Banner Full-Width (menyatu dengan Header Transparan saat scroll di atas) */}
      <div className="relative h-64 sm:h-72 md:h-80 w-full overflow-hidden rounded-none bg-surface-2">
        {resolvedBannerUrl && !bannerImgFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={resolvedBannerUrl}
            alt="Banner profil"
            width={1600}
            height={400}
            fetchPriority="high"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <ProfileBannerArt
            presetId={isPreset ? rawBanner : "preset:seigaiha"}
            className="absolute inset-0"
          />
        )}
        {/* Scrim Atas Halus untuk keterbacaan Header Transparan */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28"
          style={{
            background:
              "linear-gradient(to bottom, color-mix(in srgb, var(--bg) 65%, transparent) 0%, transparent 100%)",
          }}
          aria-hidden="true"
        />
        {/* Scrim Bawah Rendah: memudar ke --bg di bawah titik tengah avatar agar gambar banner lebih lega */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-28 md:h-32"
          style={{
            background:
              "linear-gradient(to top, var(--bg) 0%, color-mix(in srgb, var(--bg) 78%, transparent) 26%, color-mix(in srgb, var(--bg) 24%, transparent) 60%, transparent 100%)",
          }}
          aria-hidden="true"
        />
      </div>

      {/* Avatar Overlap + Identitas di Sebelah Kanan Avatar + Tombol Aksi */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 -mt-[82px] sm:-mt-[118px] md:-mt-[138px] flex items-start gap-3.5 sm:gap-6">
          <div className="relative shrink-0">
            {hasVisibleAvatar ? (
              <button
                type="button"
                onClick={() => setAvatarPreviewOpen(true)}
                aria-label="Lihat foto profil ukuran penuh"
                title="Klik untuk memperbesar foto profil"
                className="group block h-28 w-28 sm:h-40 sm:w-40 md:h-48 md:w-48 rounded-full border-4 border-bg overflow-hidden bg-surface-2 shadow-md select-none cursor-pointer transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedAvatarUrl}
                  alt={displayName || user?.username || "Avatar pengguna"}
                  width={192}
                  height={192}
                  onError={() => setAvatarImgFailed(true)}
                  className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-95"
                />
              </button>
            ) : (
              <div className="h-28 w-28 sm:h-40 sm:w-40 md:h-48 md:w-48 rounded-full border-4 border-bg overflow-hidden bg-surface-2 shadow-md flex items-center justify-center select-none">
                <span className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-primary-text font-heading">
                  {initials}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onEditProfile}
              className="absolute bottom-0 right-0 sm:bottom-1.5 sm:right-1.5 md:bottom-2 md:right-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary-text shadow-sm ring-1 ring-border-hover hover:bg-primary hover:text-primary-foreground hover:ring-primary transition-colors cursor-pointer border-2 border-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              aria-label="Edit profil dan gambar"
              title="Edit profil dan gambar"
            >
              <SquarePen size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Identitas (Tepat di Kanan Avatar pada permukaan solid --bg) + Aksi */}
          <div className="min-w-0 flex-1 pt-[88px] sm:pt-[124px] md:pt-[144px] flex flex-col md:flex-row md:items-start md:justify-between gap-3 md:gap-4">
            <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h1 className="text-xl sm:text-2xl md:text-[26px] font-bold text-text tracking-tight font-heading break-words leading-tight">
                    {hasDisplayName ? displayName : user?.username || "Pengguna"}
                  </h1>

                  {hasDisplayName && user?.username && (
                    <p className="text-xs sm:text-sm font-medium text-text-2 break-all">
                      @{user.username}
                    </p>
                  )}
                </div>

                {bio && (
                  <p className="hidden sm:block text-xs sm:text-sm font-medium text-text-2 leading-relaxed break-words pt-0.5 max-w-2xl">
                    {bio}
                  </p>
                )}

                {joinedDate && (
                  <p className="inline-flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-text-3 pt-0.5">
                    <Calendar size={12} className="shrink-0" aria-hidden="true" />
                    <span>Bergabung sejak {joinedDate}</span>
                  </p>
                )}
              </div>

              {/* Menu Titik Tiga khusus Mobile (< md) */}
              <div className="relative md:hidden shrink-0" ref={mobileMenuRef}>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-label="Menu opsi profil"
                  aria-expanded={mobileMenuOpen}
                  aria-haspopup="menu"
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border transition-colors cursor-pointer select-none shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring",
                    mobileMenuOpen
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-primary/30 bg-primary-soft text-primary-text hover:bg-primary/20"
                  )}
                >
                  <MoreVertical size={18} strokeWidth={2.2} aria-hidden="true" />
                </button>

                {mobileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-1.5 z-30 w-44 overflow-hidden rounded-lg border border-border bg-surface p-1.5 shadow-md animate-in fade-in zoom-in-95 duration-150"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onEditProfile();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-primary-text hover:bg-primary-soft transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                    >
                      <SquarePen size={14} className="shrink-0" aria-hidden="true" />
                      <span>Edit Profil</span>
                    </button>
                    <Link
                      href="/reminder/"
                      role="menuitem"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-secondary-text hover:bg-secondary-soft transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                    >
                      <Bell size={14} className="shrink-0" aria-hidden="true" />
                      <span>Pengingat</span>
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        window.dispatchEvent(new CustomEvent("mojiji:open-logout-modal"));
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-destructive dark:text-st-drop-muted hover:bg-st-drop-soft transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                    >
                      <LogOut size={14} className="shrink-0" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Tombol Aksi Desktop: Hierarki Sekunder (Indigo Soft) + Primer (Brand Teal) */}
            <div className="hidden md:flex items-center gap-2.5 shrink-0 pt-0.5">
              <Link
                href="/reminder/"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-secondary/35 bg-secondary-soft hover:bg-secondary/20 dark:hover:bg-secondary/45 px-4 py-2 text-xs font-semibold text-secondary-text transition-colors cursor-pointer select-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                <Bell size={14} className="shrink-0" aria-hidden="true" />
                <span>Pengingat</span>
              </Link>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-colors cursor-pointer select-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                <SquarePen size={14} className="shrink-0" aria-hidden="true" />
                <span>Edit Profil</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bio Mobile (< sm): penuh lebar di bawah baris avatar agar tidak sempit di layar ponsel */}
        {bio && (
          <p className="sm:hidden mt-3 text-xs font-medium text-text-2 leading-relaxed break-words">
            {bio}
          </p>
        )}
      </div>
      {/* Lightbox Pratinjau Foto Profil Bergaya Instagram (Tengah Layar + Latar Blur Transparan) */}
      {avatarPreviewOpen && hasVisibleAvatar && typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau foto profil"
            onClick={() => setAvatarPreviewOpen(false)}
            className="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-4 bg-black/65 backdrop-blur-md p-6 animate-in fade-in duration-150"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAvatarPreviewOpen(false);
              }}
              aria-label="Tutup pratinjau foto profil"
              className="fixed top-4 right-4 sm:top-6 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/65 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              <X size={22} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center gap-3 animate-in zoom-in-95 duration-200"
            >
              <div className="h-64 w-64 sm:h-80 sm:w-80 md:h-96 md:w-96 overflow-hidden rounded-full border-2 border-white/20 bg-surface-2 shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedAvatarUrl}
                  alt={displayName || user?.username || "Foto profil"}
                  width={384}
                  height={384}
                  className="h-full w-full object-cover select-none"
                />
              </div>

              <p className="text-sm font-semibold text-white/90 tracking-tight select-none">
                {hasDisplayName ? displayName : `@${user?.username || "pengguna"}`}
              </p>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
