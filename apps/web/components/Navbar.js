"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Moon,
  Sun,
  User,
  LogOut,
  BookMarked,
  Bell,
  Compass,
  Home as HomeIcon,
} from "lucide-react";
import useAuthStore from "@/store/authStore";
import useThemeStore from "@/store/themeStore";
import useTrackerStore from "@/store/trackerStore";
import { logoutApi } from "@/lib/api";
import { clearHomeReturnState } from "@/lib/homeScrollState";
import { getUserInitials, resolveProfileMediaUrl } from "@/lib/profilePresets";
import NavbarSearch from "@/components/NavbarSearch";

const NAV_ITEMS = [
  { label: "Beranda", href: "/", aliases: ["/", "/home", "/dashboard"] },
  { label: "Jelajah", href: "/explore/", aliases: ["/explore", "/detail"] },
  { label: "Tracker", href: "/tracker/", aliases: ["/tracker"] },
];

const MOBILE_NAV_ITEMS = [
  { label: "Beranda", href: "/", aliases: ["/", "/home", "/dashboard"], icon: HomeIcon },
  { label: "Jelajah", href: "/explore/", aliases: ["/explore", "/detail"], icon: Compass },
  { label: "Tracker", href: "/tracker/", aliases: ["/tracker"], icon: BookMarked },
  {
    label: "Profil",
    href: "/profile/",
    guestHref: "/login/?redirect=/profile/",
    aliases: ["/profile"],
    icon: User,
  },
];

const HIDE_NAVBAR_ROUTES = ["/login", "/register"];
const KNOWN_NAVBAR_ROUTES = [
  "/",
  "/home",
  "/dashboard",
  "/explore",
  "/detail",
  "/tracker",
  "/profile",
  "/reminder",
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  // State User & Auth
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setAuthLoggingOut = useAuthStore((s) => s.setLoggingOut);
  const resetTracker = useTrackerStore((s) => s.reset);
  const [mounted, setMounted] = useState(false);

  // State Avatar Dropdown Menu
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const avatarRef = useRef(null);

  const resolvedAvatarUrl = resolveProfileMediaUrl(user?.avatarUrl);
  const avatarInitials = getUserInitials(user?.displayName, user?.username);

  useEffect(() => {
    setAvatarImgFailed(false);
  }, [resolvedAvatarUrl]);

  // State Konfirmasi Modal Logout
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // State Tema Dark/Light terpusat dari themeStore
  const initTheme = useThemeStore((s) => s.initTheme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  // Gunakan user terhidrasi hanya setelah mount agar HTML SSR & render awal client konsisten tanpa kedipan
  const displayUser = mounted ? user : null;

  // State Scroll untuk Efek Transparan Halus Header di Beranda, Detail, & Profil
  const [isScrolled, setIsScrolled] = useState(false);

  // Normalisasi rute halaman aktif
  const normalizedPath = (pathname || "").replace(/\/+$/, "") || "/";
  const isTransparentHeaderPage =
    normalizedPath === "/" ||
    normalizedPath === "/home" ||
    normalizedPath === "/dashboard" ||
    normalizedPath === "/detail" ||
    normalizedPath === "/profile";

  // Hangatkan prefetch rute navigasi utama agar transisi lebih responsif
  useEffect(() => {
    if (
      !mounted ||
      HIDE_NAVBAR_ROUTES.includes(normalizedPath) ||
      !KNOWN_NAVBAR_ROUTES.includes(normalizedPath)
    ) {
      return;
    }
    NAV_ITEMS.forEach((item) => {
      try {
        router.prefetch(item.href);
      } catch { }
    });
  }, [mounted, normalizedPath, router]);

  // Deteksi scroll layar secara sinkron sebelum paint agar header tidak berkedip saat pindah rute
  const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    const handleScroll = () => {
      const nextScrolled = window.scrollY > 35;
      setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    };

    const syncAfterNav = () => {
      handleScroll();
      window.requestAnimationFrame(handleScroll);
    };

    syncAfterNav();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("popstate", syncAfterNav);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("popstate", syncAfterNav);
    };
  }, [normalizedPath]);

  // Cek sesi dan muat preferensi tema
  useEffect(() => {
    setMounted(true);
    useAuthStore.getState().checkSession();
    initTheme();
  }, [initTheme]);


  // Event listener klik di luar untuk menutup avatar dropdown
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target)) {
        setAvatarMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Tutup modal konfirmasi logout dengan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && showLogoutModal && !isLoggingOut) {
        setShowLogoutModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showLogoutModal, isLoggingOut]);

  // Reset flag transisi logout setelah meninggalkan rute terproteksi
  useEffect(() => {
    if (normalizedPath !== "/profile" && normalizedPath !== "/reminder") {
      setAuthLoggingOut(false);
    }
  }, [normalizedPath, setAuthLoggingOut]);

  // Dengarkan pemicu modal logout dari halaman Profil di mobile (ketika avatar header disembunyikan)
  useEffect(() => {
    const handleOpenLogout = () => {
      setAvatarMenuOpen(false);
      setShowLogoutModal(true);
    };
    window.addEventListener("mojiji:open-logout-modal", handleOpenLogout);
    return () => window.removeEventListener("mojiji:open-logout-modal", handleOpenLogout);
  }, []);

  // Navbar disembunyikan di rute login/register maupun rute tidak dikenal (404)
  if (
    HIDE_NAVBAR_ROUTES.includes(normalizedPath) ||
    !KNOWN_NAVBAR_ROUTES.includes(normalizedPath)
  ) {
    return null;
  }

  // Handler toggle tema terpusat via themeStore
  const handleToggleTheme = () => {
    toggleTheme();
  };

  // Handler keluar akun (Logout) resmi setelah dikonfirmasi di modal dialog -> arahkan ke Beranda (mode belum login)
  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutApi();
    } catch { }
    if (normalizedPath === "/profile") {
      setAuthLoggingOut(true);
    }
    resetTracker();
    logout();
    setShowLogoutModal(false);
    setIsLoggingOut(false);
    router.replace("/");
  };

  // Hitung indeks navigasi aktif langsung dari rute yang sedang terbuka (slider bergerak saat halaman dituju sudah dibuka)
  const activeNavIndex = NAV_ITEMS.findIndex((item) =>
    item.aliases.includes(normalizedPath)
  );
  const hasActiveNav = activeNavIndex >= 0;
  const safeNavIndex = hasActiveNav ? activeNavIndex : 0;

  return (
    <>
      <header
      className={`w-full shrink-0 transition-[background-color,border-color,box-shadow] duration-200 ease-out z-50 ${
        isTransparentHeaderPage
          ? `fixed top-0 inset-x-0 ${
              isScrolled
                ? "border-b border-border bg-bg/90 backdrop-blur-md shadow-md"
                : "border-b border-transparent bg-transparent shadow-none"
            }`
          : "sticky top-0 border-b border-border bg-bg/95 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* ========================================================================= */}
        {/* 1. KIRI: LOGO RESMI MOJIJI & TEKS                                          */}
        {/* ========================================================================= */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Image
              src="/images/logo_mojiji.png"
              alt="Logo Mojiji"
              width={28}
              height={22}
              className="h-5 sm:h-6 w-auto drop-shadow-sm select-none"
              priority
            />
            <span className="text-lg sm:text-2xl font-black tracking-tight font-heading select-none drop-shadow-sm text-text dark:text-[#d4e4ed]">
              Mojiji
            </span>
          </Link>
        </div>

        {/* ========================================================================= */}
        {/* 2. TENGAH: SEGMENTED PILL DENGAN ANIMASI GESER (Beranda | Jelajah | Tracker) */}
        {/* ========================================================================= */}
        <nav
          aria-label="Navigasi Utama"
          className="relative hidden md:grid grid-cols-3 w-72 rounded-full border border-border bg-surface p-1 font-sans select-none"
        >
          {/* Penanda Aktif Geser Halus — mengikuti perubahan rute aktif secara sinkron */}
          <span
            aria-hidden
            className={`absolute inset-y-1 left-1 w-[calc(33.333%-2.67px)] rounded-full bg-primary transition-[transform,opacity] duration-300 ease-out pointer-events-none shadow-sm ${
              hasActiveNav ? "opacity-100" : "opacity-0"
            }`}
            style={{ transform: `translateX(${safeNavIndex * 100}%)` }}
          />

          {NAV_ITEMS.map((item, idx) => {
            const isActive = hasActiveNav && idx === safeNavIndex;
            const isHomeItem = item.href === "/";
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                scroll={!isHomeItem || normalizedPath === "/"}
                onClick={() => {
                  if (isHomeItem && normalizedPath === "/") {
                    clearHomeReturnState();
                  }
                }}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                className={`relative z-10 flex h-8 items-center justify-center rounded-full text-xs sm:text-sm font-bold tracking-tight transition-colors duration-150 cursor-pointer select-none ${
                  isActive
                    ? "text-primary-foreground hover:text-primary-foreground/80 active:scale-[0.98]"
                    : "text-text-2 hover:text-text active:scale-[0.98]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* ========================================================================= */}
        {/* 3. KANAN: TOMBOL PENCARIAN (COMPACT + /) + TOMBOL TEMA + AVATAR           */}
        {/* ========================================================================= */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Komponen Pencarian Navbar Interaktif (Autocomplete & Enter ke Explore) */}
          <NavbarSearch />

          {/* Tombol Tema (Moon / Sun) - sinkron langsung dengan class .dark/.light sejak frame pertama */}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Ganti tema"
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-border bg-surface text-text-2 hover:bg-surface-2 hover:text-text shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring transition-colors duration-150 cursor-pointer shrink-0"
          >
            <Moon size={15} className="hidden dark:block" aria-hidden="true" />
            <Sun size={15} className="block dark:hidden" aria-hidden="true" />
          </button>

          {/* Tombol Pengingat Desktop (>= md), di antara tombol Tema & Profil */}
          {displayUser && (
            <Link
              href="/reminder/"
              aria-label="Pengingat Jadwal"
              title="Pengingat Jadwal"
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-full border shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring transition-colors duration-150 cursor-pointer shrink-0 select-none ${
                normalizedPath === "/reminder"
                  ? "border-primary/60 bg-primary/15 text-primary-text"
                  : "border-border bg-surface text-text-2 hover:bg-surface-2 hover:text-text active:scale-95"
              }`}
            >
              <Bell size={15} aria-hidden="true" />
            </Link>
          )}

          {/* Autentikasi Pengguna: Avatar & Dropdown hanya di >= md (mobile sudah ada tab Profil di bawah), atau Tombol Masuk jika tamu */}
          {!mounted ? (
            <span
              aria-hidden="true"
              className="inline-flex h-10 sm:h-9 w-[76px] sm:w-[96px] rounded-md bg-surface/60 border border-border/50 shrink-0"
            />
          ) : displayUser ? (
            <div className="relative hidden md:block shrink-0" ref={avatarRef}>
              <button
                type="button"
                onClick={() => setAvatarMenuOpen((prev) => !prev)}
                aria-label="Menu profil pengguna"
                aria-expanded={avatarMenuOpen}
                className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border bg-surface shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring transition-colors duration-150 cursor-pointer select-none ${
                  avatarMenuOpen
                    ? "border-primary text-text bg-surface-2"
                    : "border-border text-text-2 hover:bg-surface-2 hover:text-text active:scale-95"
                }`}
              >
                {resolvedAvatarUrl && !avatarImgFailed ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={resolvedAvatarUrl}
                    alt={user?.displayName || user?.username || "Foto profil"}
                    width={36}
                    height={36}
                    onError={() => setAvatarImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-bold tracking-tight text-primary-text">
                    {avatarInitials}
                  </span>
                )}
              </button>

              {/* Menu Dropdown Avatar (solid surface sesuai batas dosis R-10) */}
              {avatarMenuOpen && (
                <div className="absolute right-0 top-[44px] z-50 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl origin-top-right animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200 ease-out">
                  <div className="flex items-center gap-2.5 border-b border-border px-2.5 py-2">
                    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2 flex items-center justify-center select-none">
                      {resolvedAvatarUrl && !avatarImgFailed ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={resolvedAvatarUrl}
                          alt=""
                          width={32}
                          height={32}
                          onError={() => setAvatarImgFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-primary-text">
                          {avatarInitials}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-text">
                        {user?.displayName || user?.username}
                      </p>
                      <p className="truncate text-[11px] text-text-2">
                        {user?.email}
                      </p>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile/"
                      onClick={() => setAvatarMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-text transition-colors hover:bg-surface-2"
                    >
                      <User size={14} className="text-text-2" />
                      <span>Profil Saya</span>
                    </Link>

                    <Link
                      href="/tracker/"
                      onClick={() => setAvatarMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-text transition-colors hover:bg-surface-2"
                    >
                      <BookMarked size={14} className="text-text-2" />
                      <span>Tracker Saya</span>
                    </Link>

                    <Link
                      href="/reminder/"
                      onClick={() => setAvatarMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-text transition-colors hover:bg-surface-2"
                    >
                      <Bell size={14} className="text-text-2" />
                      <span>Pengingat</span>
                    </Link>
                  </div>

                  <div className="border-t border-border pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarMenuOpen(false);
                        setShowLogoutModal(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login/"
              className="inline-flex h-10 sm:h-9 min-w-[76px] sm:min-w-[96px] items-center justify-center gap-1.5 rounded-md bg-primary hover:bg-primary-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring px-3 sm:px-4 text-xs sm:text-sm font-bold text-primary-foreground transition-colors duration-150 select-none shrink-0 cursor-pointer"
            >
              <User
                size={14}
                strokeWidth={2.35}
                className="shrink-0"
                aria-hidden="true"
              />
              <span>Masuk</span>
            </Link>
          )}
        </div>
      </div>
    </header>

    {/* ========================================================================= */}
    {/* 4. BOTTOM TAB BAR KHUSUS MOBILE (< 768px, di luar header agar fixed aman) */}
    {/* ========================================================================= */}
    <nav
      aria-label="Navigasi Mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-bg px-2 pt-1.5 grid grid-cols-4 items-center safe-area-bottom"
    >
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.aliases.includes(normalizedPath);
        const targetHref = !displayUser && item.guestHref ? item.guestHref : item.href;
        const isHomeItem = targetHref === "/";
        return (
          <Link
            key={item.href}
            href={targetHref}
            prefetch={true}
            scroll={!isHomeItem || normalizedPath === "/"}
            onClick={() => {
              if (isHomeItem && normalizedPath === "/") {
                clearHomeReturnState();
              }
            }}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 py-1 rounded-md text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring ${
              isActive ? "text-primary-text font-semibold" : "text-text-2"
            }`}
          >
            {item.href === "/profile/" && displayUser && resolvedAvatarUrl && !avatarImgFailed ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={resolvedAvatarUrl}
                alt=""
                width={20}
                height={20}
                onError={() => setAvatarImgFailed(true)}
                className={`h-5 w-5 rounded-full object-cover border ${
                  isActive ? "border-primary" : "border-border"
                }`}
              />
            ) : (
              <Icon size={18} aria-hidden="true" />
            )}
            <span className="truncate max-w-full leading-none">{item.label}</span>
          </Link>
        );
      })}
    </nav>

    {/* ========================================================================= */}
    {/* 5. MODAL KONFIRMASI LOGOUT (OPSI A - DIALOG DI TENGAH LAYAR)              */}
    {/* ========================================================================= */}
    {showLogoutModal && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      >
        <div className="relative w-full max-w-sm rounded-[4px] border border-border bg-surface p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 select-none">
          {/* Header Dialog: Judul & Info Akun */}
          <div className="space-y-1.5">
            <h3
              id="logout-modal-title"
              className="text-base sm:text-lg font-black tracking-tight text-text font-heading leading-snug"
            >
              Keluar dari Akun
            </h3>
            <p className="text-xs sm:text-sm text-text-2 leading-relaxed">
              Apakah Anda yakin ingin keluar dari akun <span className="font-bold text-text">{user?.username || "ini"}</span>?
            </p>
          </div>

          {/* Tombol Aksi: Ya, Keluar (kiri) & Batal (kanan) */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleConfirmLogout}
              disabled={isLoggingOut}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-[4px] bg-destructive hover:bg-destructive-hover px-4 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isLoggingOut ? <span>Keluar...</span> : <span>Ya, Keluar</span>}
            </button>

            <button
              type="button"
              onClick={() => setShowLogoutModal(false)}
              disabled={isLoggingOut}
              className="flex-1 rounded-[4px] border border-border bg-surface-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-text-2 hover:bg-surface hover:text-text hover:border-border-hover transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
}
