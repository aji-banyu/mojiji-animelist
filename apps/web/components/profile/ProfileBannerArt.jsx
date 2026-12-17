"use client";

import { useId } from "react";
import { normalizeBannerPresetId } from "@/lib/profilePresets";

/**
 * ProfileBannerArt - Motif grafis vektor editorial bergaya anime/manga untuk preset banner profil.
 * Menggantikan gradasi datar generik dengan pola Jepang, screentone manga, dan frame sinema 35mm.
 */
export default function ProfileBannerArt({ presetId, compact = false, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const normalized = normalizeBannerPresetId(presetId);

  if (normalized === "preset:halftone") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMid slice"
        className={`h-full w-full ${className}`}
      >
        <defs>
          <pattern
            id={`ht-dots-${uid}`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(24)"
          >
            <circle cx="4" cy="4" r="2.2" fill="#f4f1ea" fillOpacity="0.16" />
          </pattern>
          <pattern
            id={`ht-fine-${uid}`}
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(24)"
          >
            <circle cx="3" cy="3" r="1.15" fill="#e11d48" fillOpacity="0.28" />
          </pattern>
        </defs>
        <rect width="1200" height="320" fill="#17161a" />
        {/* Panel diagonal bergaya halaman komik manga */}
        <polygon points="0,0 760,0 640,320 0,320" fill={`url(#ht-dots-${uid})`} />
        <polygon points="780,0 1200,0 1200,320 660,320" fill="#231f26" />
        <polygon points="780,0 1200,0 1200,320 660,320" fill={`url(#ht-fine-${uid})`} />
        {/* Garis pemisah panel tegas + aksen merah vermilion */}
        <line x1="768" y1="0" x2="648" y2="320" stroke="#f4f1ea" strokeWidth="4" strokeOpacity="0.7" />
        <line x1="784" y1="0" x2="664" y2="320" stroke="#e11d48" strokeWidth="6" />
        {/* Garis aksi cepat (speedlines) editorial di kanan atas */}
        <g stroke="#f4f1ea" strokeOpacity="0.2" strokeWidth="1.5">
          <line x1="870" y1="0" x2="1200" y2="95" />
          <line x1="940" y1="0" x2="1200" y2="55" />
          <line x1="820" y1="26" x2="1200" y2="145" />
          <line x1="900" y1="220" x2="1200" y2="295" />
        </g>
        {!compact && (
          <g opacity="0.55">
            <rect x="48" y="34" width="68" height="22" fill="none" stroke="#f4f1ea" strokeWidth="1.2" />
            <text
              x="82"
              y="49"
              textAnchor="middle"
              fill="#f4f1ea"
              fontSize="10"
              fontWeight="700"
              letterSpacing="2"
              fontFamily="monospace"
            >
              VOL.01
            </text>
          </g>
        )}
      </svg>
    );
  }

  if (normalized === "preset:asanoha") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMid slice"
        className={`h-full w-full ${className}`}
      >
        <defs>
          <pattern
            id={`asa-${uid}`}
            width="60"
            height="52"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M30 0 L60 26 L30 52 L0 26 Z M30 0 L30 52 M0 26 L60 26 M15 13 L45 39 M45 13 L15 39"
              fill="none"
              stroke="#5eead4"
              strokeWidth="0.9"
              strokeOpacity="0.24"
            />
            <circle cx="30" cy="26" r="1.6" fill="#f59e0b" fillOpacity="0.45" />
          </pattern>
        </defs>
        <rect width="1200" height="320" fill="#0d2624" />
        <rect width="1200" height="320" fill={`url(#asa-${uid})`} />
        {/* Bingkai editorial emas hangat tipis */}
        <line x1="0" y1="28" x2="1200" y2="28" stroke="#f59e0b" strokeOpacity="0.28" strokeWidth="1" />
        <line x1="0" y1="288" x2="1200" y2="288" stroke="#5eead4" strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="1040" cy="140" r="88" fill="none" stroke="#f59e0b" strokeOpacity="0.32" strokeWidth="1.5" />
        <circle cx="1040" cy="140" r="64" fill="none" stroke="#5eead4" strokeOpacity="0.26" strokeWidth="1" strokeDasharray="4 6" />
      </svg>
    );
  }

  if (normalized === "preset:cinema") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMid slice"
        className={`h-full w-full ${className}`}
      >
        <defs>
          <pattern
            id={`sprocket-${uid}`}
            width="44"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <rect x="12" y="7" width="20" height="13" rx="2.5" fill="#090d16" stroke="#38bdf8" strokeOpacity="0.32" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="320" fill="#111827" />
        {/* Strip perforasi film 35mm atas & bawah */}
        <rect x="0" y="0" width="1200" height="32" fill="#0b101b" />
        <rect x="0" y="2" width="1200" height="28" fill={`url(#sprocket-${uid})`} />
        <rect x="0" y="288" width="1200" height="32" fill="#0b101b" />
        <rect x="0" y="290" width="1200" height="28" fill={`url(#sprocket-${uid})`} />
        {/* Garis frame layar lebar + tanda bidik kamera anime cel */}
        <line x1="0" y1="32" x2="1200" y2="32" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1" />
        <line x1="0" y1="288" x2="1200" y2="288" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="1" />
        <rect x="64" y="54" width="1072" height="212" fill="none" stroke="#94a3b8" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="8 6" />
        {/* Siku viewfinder */}
        <g stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="2" fill="none">
          <path d="M84 96 L84 70 L110 70" />
          <path d="M1090 70 L1116 70 L1116 96" />
          <path d="M84 224 L84 250 L110 250" />
          <path d="M1090 250 L1116 250 L1116 224" />
        </g>
        {/* Crosshair tengah tipis */}
        <g stroke="#e2e8f0" strokeOpacity="0.22" strokeWidth="1">
          <line x1="584" y1="160" x2="616" y2="160" />
          <line x1="600" y1="144" x2="600" y2="176" />
          <circle cx="600" cy="160" r="24" fill="none" />
        </g>
        {!compact && (
          <text
            x="1096"
            y="242"
            textAnchor="end"
            fill="#94a3b8"
            fillOpacity="0.7"
            fontSize="11"
            fontWeight="600"
            letterSpacing="2.5"
            fontFamily="monospace"
          >
            35MM · 24FPS
          </text>
        )}
      </svg>
    );
  }

  if (normalized === "preset:sakura-ink") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMid slice"
        className={`h-full w-full ${className}`}
      >
        <rect width="1200" height="320" fill="#1c1918" />
        {/* Kontur topografi garis tinta sumi-e */}
        <g fill="none" stroke="#e7e5e4" strokeOpacity="0.14" strokeWidth="1.3">
          <path d="M-40 240 C 180 180, 320 270, 560 190 C 780 120, 960 210, 1240 130" />
          <path d="M-40 270 C 200 210, 350 295, 590 220 C 810 155, 980 245, 1240 165" />
          <path d="M-40 205 C 160 150, 310 235, 535 160 C 755 85, 950 175, 1240 95" />
          <path d="M-40 165 C 150 115, 300 195, 515 125 C 735 55, 945 140, 1240 60" />
        </g>
        {/* Matahari / bulan tinta merah hangat + bingkai cap hanko */}
        <circle cx="960" cy="135" r="72" fill="#dc2626" fillOpacity="0.18" />
        <circle cx="960" cy="135" r="72" fill="none" stroke="#dc2626" strokeOpacity="0.55" strokeWidth="1.5" />
        <g transform="translate(1058, 44)">
          <rect width="46" height="46" rx="4" fill="#b91c1c" fillOpacity="0.88" stroke="#fca5a5" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="5" y="5" width="36" height="36" rx="2" fill="none" stroke="#fef2f2" strokeOpacity="0.7" strokeWidth="1" />
          <line x1="23" y1="12" x2="23" y2="34" stroke="#fef2f2" strokeWidth="2.2" />
          <line x1="13" y1="23" x2="33" y2="23" stroke="#fef2f2" strokeWidth="2.2" />
        </g>
      </svg>
    );
  }

  // Default: preset:seigaiha (Gelombang konsentris Jepang klasik)
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMid slice"
      className={`h-full w-full ${className}`}
    >
      <defs>
        <pattern
          id={`seigaiha-${uid}`}
          width="80"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <g fill="none" stroke="#38bdf8" strokeWidth="1.1" strokeOpacity="0.26">
            <path d="M0 40 A40 40 0 0 1 80 40" />
            <path d="M10 40 A30 30 0 0 1 70 40" />
            <path d="M20 40 A20 20 0 0 1 60 40" />
            <path d="M30 40 A10 10 0 0 1 50 40" />
            <path d="M-40 20 A40 40 0 0 1 40 20" />
            <path d="M-30 20 A30 30 0 0 1 30 20" />
            <path d="M-20 20 A20 20 0 0 1 20 20" />
            <path d="M40 20 A40 40 0 0 1 120 20" />
            <path d="M50 20 A30 30 0 0 1 110 20" />
            <path d="M60 20 A20 20 0 0 1 100 20" />
          </g>
        </pattern>
      </defs>
      <rect width="1200" height="320" fill="#0d2130" />
      <rect width="1200" height="320" fill={`url(#seigaiha-${uid})`} />
      {/* Garis horizon arsitektural bersih */}
      <line x1="0" y1="252" x2="1200" y2="252" stroke="#38bdf8" strokeOpacity="0.28" strokeWidth="1.2" />
      <circle cx="1010" cy="112" r="54" fill="#f8fafc" fillOpacity="0.08" stroke="#7dd3fc" strokeOpacity="0.4" strokeWidth="1.4" />
    </svg>
  );
}
