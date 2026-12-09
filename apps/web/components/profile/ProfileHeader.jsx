"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, Camera, LogOut, MoreVertical, SquarePen, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { fileToCompressedDataUrl } from "@/lib/profileImage";
import useProfileStore from "@/store/profileStore";

/**
 * ProfileHeader — Bagian atas halaman profil menampilkan banner, avatar, nama, bio,
 * dan tombol Edit Profil (pengaturan banner terintegrasi di modal Edit Profil).
 */
export default function ProfileHeader({ user, onEditProfile }) {
  const avatarUrl = useProfileStore((s) => s.avatarUrl);
  const bannerUrl = useProfileStore((s) => s.bannerUrl);
  const displayName = useProfileStore((s) => s.displayName);
  const bio = useProfileStore((s) => s.bio);
  const setAvatarUrl = useProfileStore((s) => s.setAvatarUrl);

  const trimmedDisplayName = (displayName?.trim() || "").slice(0, 50);
  const trimmedBio = (bio?.trim() || "").slice(0, 70);
  const hasDisplayName = Boolean(trimmedDisplayName);

  const avatarInputRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarLoading(true);
    try {
      const compressed = await fileToCompressedDataUrl(file, 512);
      setAvatarUrl(compressed);
    } catch {
      // Silakan abaikan
    } finally {
      setAvatarLoading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      })
    : "Maret 2026";

  return (
    <section className="relative w-full">
      {/* ========== Banner Full-Width ========== */}
      <div className="relative h-44 sm:h-52 md:h-60 w-full overflow-hidden rounded-none bg-gradient-to-br from-secondary via-accent/60 to-primary/40">
        {bannerUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={bannerUrl}
            alt="Banner profil"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {/* Gradasi halus tepi bawah agar menyatu rapi dengan latar halaman */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-bg/15 to-transparent" />
      </div>

      {/* ========== Avatar Overlap + Menu Mobile di Pojok Kanan Atas Area Profil ========== */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="relative -mt-12 sm:-mt-14 z-10 inline-block">
            <div
              className={cn(
                "h-24 w-24 sm:h-28 sm:w-28 rounded-full border-4 border-bg overflow-hidden bg-surface-2 shadow-lg flex items-center justify-center select-none",
                avatarLoading && "animate-pulse"
              )}
            >
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt={user?.username || "Avatar"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon size={40} className="text-text-3" strokeWidth={1.5} />
              )}
            </div>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarLoading}
              className="absolute bottom-0.5 right-0.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md hover:bg-primary-hover transition-colors cursor-pointer border-2 border-bg"
              aria-label="Ubah foto profil"
              title="Ubah foto profil"
            >
              <Camera size={12} />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          {/* Menu Titik Tiga (Edit Profil & Keluar) khusus Mobile (< md): sejajar di kanan atas samping avatar, tepat di bawah banner */}
          <div className="relative md:hidden pt-2.5 shrink-0" ref={mobileMenuRef}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menu opsi profil"
              aria-expanded={mobileMenuOpen}
              aria-haspopup="menu"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full border transition-colors cursor-pointer select-none shadow-xs active:scale-95",
                mobileMenuOpen
                  ? "border-primary bg-surface-2 text-text"
                  : "border-border-hover/90 bg-surface-2 text-text hover:bg-surface-2-hover"
              )}
            >
              <MoreVertical size={14} strokeWidth={2.3} />
            </button>

            {mobileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1 z-30 w-32 overflow-hidden rounded-md border border-border bg-surface p-1 shadow-md animate-in fade-in zoom-in-95 duration-150"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onEditProfile();
                  }}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-[11px] font-semibold text-text hover:bg-surface-2 transition-colors cursor-pointer"
                >
                  <SquarePen size={12} className="text-text-2 shrink-0" aria-hidden="true" />
                  <span>Edit Profil</span>
                </button>
                <Link
                  href="/reminder/"
                  role="menuitem"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-[11px] font-semibold text-text hover:bg-surface-2 transition-colors cursor-pointer"
                >
                  <Bell size={12} className="text-text-2 shrink-0" aria-hidden="true" />
                  <span>Pengingat</span>
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    window.dispatchEvent(new CustomEvent("mojiji:open-logout-modal"));
                  }}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-[11px] font-semibold text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <LogOut size={12} className="shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Baris Identitas (Kiri) + Tombol Edit Profil Desktop (Kanan) */}
        <div className="mt-3 flex flex-col md:flex-row md:items-start md:justify-between gap-2 md:gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-text tracking-tight font-heading truncate">
              {hasDisplayName ? trimmedDisplayName : user?.username || "Pengguna"}
            </h1>

            {hasDisplayName && user?.username && (
              <p className="text-xs sm:text-sm font-medium text-text-2 truncate">
                @{user.username}
              </p>
            )}
            {trimmedBio && (
              <p className="text-xs sm:text-sm font-semibold text-text leading-snug break-words pt-0.5">
                {trimmedBio}
              </p>
            )}
            <p className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-text-3 pt-0.5 whitespace-nowrap">
              <Calendar size={11} className="sm:h-3 sm:w-3 shrink-0" aria-hidden="true" />
              <span>Bergabung {joinedDate}</span>
            </p>
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              href="/reminder/"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface hover:bg-surface-2 hover:border-border-hover px-3 py-1.5 text-xs font-semibold text-text transition-colors cursor-pointer select-none shadow-xs active:scale-95"
            >
              <Bell size={12} className="text-primary-text dark:text-primary shrink-0" aria-hidden="true" />
              <span>Pengingat</span>
            </Link>
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface hover:bg-surface-2 hover:border-border-hover px-3 py-1.5 text-xs font-semibold text-text transition-colors cursor-pointer select-none shadow-xs active:scale-95"
            >
              <SquarePen size={12} className="text-text-2 shrink-0" aria-hidden="true" />
              <span>Edit Profil</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
