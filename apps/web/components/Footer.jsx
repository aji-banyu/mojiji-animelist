"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import useAuthStore from "@/store/authStore";

// Rute halaman utama yang menampilkan Footer global
const FOOTER_ROUTES = ["/", "/explore", "/tracker", "/profile", "/reminder"];

const CATALOG_LEFT_LINKS = [
  { label: "Anime Populer", href: "/explore/?type=anime&sort=popularity" },
  { label: "Serial TV Anime", href: "/explore/?type=anime&format=TV&sort=trending" },
  { label: "Movie Anime", href: "/explore/?type=anime&format=Movie&sort=popularity" },
  { label: "Anime Terbaik", href: "/explore/?type=anime&sort=best" },
  { label: "Sedang Tren", href: "/explore/?sort=trending" },
];

const CATALOG_RIGHT_LINKS = [
  { label: "Manga Populer", href: "/explore/?type=manga&sort=popularity" },
  { label: "Manga Terbaik", href: "/explore/?type=manga&sort=best" },
  { label: "Manhwa", href: "/explore/?type=manga&format=Manhwa&sort=popularity" },
  { label: "Light Novel", href: "/explore/?type=manga&format=Light%20Novel&sort=popularity" },
  { label: "Baru Diperbarui", href: "/explore/?sort=newest" },
];

const GENRE_LINKS = [
  { label: "Action", href: "/explore/?genre=Action" },
  { label: "Adventure", href: "/explore/?genre=Adventure" },
  { label: "Fantasy", href: "/explore/?genre=Fantasy" },
  { label: "Romance", href: "/explore/?genre=Romance" },
  { label: "Comedy", href: "/explore/?genre=Comedy" },
];

/**
 * Footer global Mojiji untuk halaman Beranda, Jelajah, Tracker, dan Profile.
 */
export default function Footer() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isAuthLoading = useAuthStore((s) => s.isLoading);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const normalizedPath = (pathname || "").replace(/\/+$/, "") || "/";

  if (!FOOTER_ROUTES.includes(normalizedPath)) {
    return null;
  }

  // Hindari kilasan footer di rute /profile sebelum AuthGuard memastikan sesi login
  if (normalizedPath === "/profile" && (!mounted || isAuthLoading || !user)) {
    return null;
  }

  const displayUser = mounted ? user : null;

  const navigationLinks = [
    { id: "home", label: "Beranda", href: "/" },
    { id: "explore", label: "Jelajah", href: "/explore/" },
    {
      id: "tracker",
      label: "Tracker",
      href: displayUser ? "/tracker/" : "/login/?redirect=/tracker/",
    },
    {
      id: "reminder",
      label: "Pengingat",
      href: displayUser ? "/reminder/" : "/login/?redirect=/reminder/",
    },
    {
      id: "profile",
      label: "Profil",
      href: displayUser ? "/profile/" : "/login/?redirect=/profile/",
    },
  ];

  return (
    <footer
      aria-label="Footer Mojiji"
      className="hidden md:block relative z-10 mt-auto w-full shrink-0 border-t border-border bg-surface text-text select-none"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-5 pb-4">
        <div className="grid grid-cols-1 gap-5 md:gap-6 lg:grid-cols-12 lg:gap-8 items-start">
          {/* Identitas Brand (Kiri) */}
          <div className="lg:col-span-4 space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Image
                src="/images/logo_mojiji.png"
                alt="Logo Mojiji"
                width={26}
                height={20}
                className="h-5 w-auto select-none brightness-0 dark:invert"
              />
              <span className="text-lg font-black tracking-tight text-text font-heading leading-none">
                Mojiji
              </span>
            </Link>

            <p className="max-w-xs text-xs leading-relaxed text-text-2">
              Tracker dan katalog anime serta manga. Catat progres menonton atau membaca dengan cepat dan temukan judul pilihan setiap hari.
            </p>
          </div>

          {/* Kolom Tautan: Navigasi, Genre Populer, & Katalog (2 sub-kolom seimbang) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-12 gap-5 sm:gap-6 lg:pt-0.5">
            <div className="sm:col-span-3 space-y-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-text font-heading">
                Navigasi
              </h3>
              <ul className="space-y-1">
                {navigationLinks.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="inline-block text-xs leading-5 font-medium text-text-2 hover:text-primary-text transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-text font-heading">
                Genre Populer
              </h3>
              <ul className="space-y-1">
                {GENRE_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-block text-xs leading-5 font-medium text-text-2 hover:text-primary-text transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-6 space-y-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-text font-heading">
                Katalog
              </h3>
              <div className="grid grid-cols-2 gap-x-5 gap-y-1">
                <ul className="space-y-1">
                  {CATALOG_LEFT_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-block text-xs leading-5 font-medium text-text-2 hover:text-primary-text transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="space-y-1">
                  {CATALOG_RIGHT_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="inline-block text-xs leading-5 font-medium text-text-2 hover:text-primary-text transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Baris Bawah: Hak Cipta & Kredit Sumber Data */}
        <div className="mt-4 pt-3 border-t border-border/70 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-[11px] text-text-2">
          <p className="text-left">
            &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
            <span className="font-semibold text-text">Mojiji</span>. Tracker &amp; Katalog Anime &amp; Manga.
          </p>
          <p className="text-left sm:text-right">
            Sumber data katalog:{" "}
            <a
              href="https://tenrai.org"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-text hover:text-primary-text transition-colors underline decoration-border underline-offset-2"
            >
              Tenrai API
            </a>{" "}
            &amp;{" "}
            <a
              href="https://myanimelist.net"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-text hover:text-primary-text transition-colors underline decoration-border underline-offset-2"
            >
              MyAnimeList
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
