"use client";

import { useCallback, useRef, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import useDismissibleLayer from "@/hooks/useDismissibleLayer";

const PILL_BASE_CLASS =
  "inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] sm:text-xs font-medium shadow-xs transition-colors max-w-full";

/**
 * Memetakan state Web Push non-aktif ke konfigurasi chip header yang ringkas dan tenang.
 */
function resolveDetailPillConfig(pushState) {
  if (pushState.status === "insecure") {
    return {
      toneClass: "border-border bg-surface text-text-2 hover:border-border-hover",
      Icon: Info,
      iconClass: "text-text-3",
      label: "Butuh HTTPS untuk push",
      detailMessage:
        pushState.message ||
        "Notifikasi push hanya berjalan pada koneksi HTTPS atau localhost.",
      actionLabel: null,
    };
  }

  if (pushState.status === "unsupported") {
    return {
      toneClass: "border-border bg-surface text-text-2 hover:border-border-hover",
      Icon: Info,
      iconClass: "text-text-3",
      label: "Push tidak didukung",
      detailMessage:
        pushState.message ||
        "Peramban atau mode saat ini belum mendukung Web Push Notification. Anda tetap bisa mencatat jadwal pengingat di halaman ini.",
      actionLabel: null,
    };
  }

  if (pushState.permission === "denied") {
    return {
      toneClass:
        "border-destructive/30 bg-destructive/10 text-destructive hover:border-destructive/45",
      Icon: ShieldAlert,
      iconClass: "text-destructive",
      label: "Notifikasi diblokir",
      detailMessage:
        pushState.message ||
        "Aktifkan izin notifikasi pada setelan situs browser Anda (ikon gembok/info di bilah alamat), lalu tekan Cek Ulang.",
      actionLabel: "Cek Ulang",
    };
  }

  return {
    toneClass: "border-border bg-surface text-text-2 hover:border-border-hover",
    Icon: BellRing,
    iconClass: "text-amber-500 dark:text-amber-400",
    label:
      pushState.status === "vapid_unavailable"
        ? "Layanan push belum siap"
        : "Sinkronisasi tertunda",
    detailMessage:
      pushState.message ||
      "Izin notifikasi browser sudah aktif, namun pendaftaran perangkat ke server belum selesai.",
    actionLabel: "Sinkronkan",
  };
}

/**
 * Chip status dukungan & izin notifikasi Web Push pada header halaman /reminder/ (MJ-133 / MJ-150).
 */
export default function NotificationPermissionBanner({
  pushState,
  isActivating,
  onActivate,
}) {
  const [showDetail, setShowDetail] = useState(false);
  const containerRef = useRef(null);
  const closeDetail = useCallback(() => setShowDetail(false), []);

  useDismissibleLayer(containerRef, showDetail, closeDetail);

  if (!pushState.checked) return null;

  if (pushState.status === "subscribed") {
    return (
      <div
        title="Notifikasi browser aktif dan perangkat Anda terdaftar untuk menerima pengingat jadwal tonton atau baca."
        className={`${PILL_BASE_CLASS} border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 select-none`}
      >
        <CheckCircle2 size={13} className="shrink-0" />
        <span>Notifikasi aktif</span>
      </div>
    );
  }

  if (
    pushState.permission === "default" &&
    pushState.status !== "unsupported" &&
    pushState.status !== "insecure"
  ) {
    return (
      <button
        type="button"
        disabled={isActivating}
        onClick={onActivate}
        title={
          pushState.message ||
          "Aktifkan izin notifikasi agar pengingat muncul tepat waktu meskipun tab MOJIJI sedang ditutup."
        }
        className={`${PILL_BASE_CLASS} border-primary/35 bg-primary/10 text-primary-text dark:text-primary hover:bg-primary/15 cursor-pointer disabled:opacity-60 disabled:cursor-wait`}
      >
        {isActivating ? (
          <Loader2 size={13} className="shrink-0 animate-spin" />
        ) : (
          <BellRing size={13} className="shrink-0" />
        )}
        <span>Aktifkan Notifikasi</span>
      </button>
    );
  }

  const config = resolveDetailPillConfig(pushState);
  const StatusIcon = config.Icon;

  return (
    <div ref={containerRef} className="relative inline-flex max-w-full">
      <div
        className={`${PILL_BASE_CLASS} ${config.toneClass} ${
          config.actionLabel ? "pr-1.5" : ""
        }`}
      >
        <button
          type="button"
          onClick={() => setShowDetail((prev) => !prev)}
          aria-expanded={showDetail}
          title={config.detailMessage}
          className="inline-flex items-center gap-1.5 cursor-pointer outline-none min-w-0"
        >
          <StatusIcon size={13} className={`shrink-0 ${config.iconClass}`} />
          <span className="truncate">{config.label}</span>
          <ChevronDown
            size={12}
            className={`shrink-0 opacity-70 transition-transform ${
              showDetail ? "rotate-180" : ""
            }`}
          />
        </button>

        {config.actionLabel && (
          <button
            type="button"
            disabled={isActivating}
            onClick={onActivate}
            className="ml-0.5 inline-flex shrink-0 items-center gap-1 rounded border border-border/80 bg-surface-2 hover:bg-bg px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-text transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <RotateCcw
              size={11}
              className={`shrink-0 ${isActivating ? "animate-spin" : ""}`}
            />
            <span>{config.actionLabel}</span>
          </button>
        )}
      </div>

      {showDetail && (
        <div
          role={pushState.permission === "denied" ? "alert" : "status"}
          className="absolute left-0 top-full mt-2 z-30 w-72 max-w-[calc(100vw-3rem)] sm:w-80 rounded-[4px] border border-border bg-surface p-3 text-xs leading-relaxed text-text-2 shadow-lg"
        >
          {config.detailMessage}
        </div>
      )}
    </div>
  );
}
