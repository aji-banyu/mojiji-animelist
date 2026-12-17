"use client";

import {
  Bell,
  BellRing,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Banner status dukungan & izin notifikasi Web Push pada halaman /reminder/ (MJ-133 / MJ-150).
 * Hanya tampil saat perangkat memerlukan tindakan atau peringatan; saat sudah aktif,
 * status ditampilkan ringkas pada bilah header dashboard agar layar tetap lega.
 */
export default function NotificationPermissionBanner({
  pushState,
  isActivating,
  onActivate,
}) {
  if (!pushState.checked || pushState.status === "subscribed") return null;

  if (pushState.status === "unsupported" || pushState.status === "insecure") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
        <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          {pushState.message ||
            "Peramban atau mode saat ini belum mendukung Web Push Notification. Kamu tetap bisa mencatat jadwal pengingat di halaman ini."}
        </p>
      </div>
    );
  }

  if (pushState.permission === "denied") {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-destructive/35 bg-st-drop-soft px-4 py-3.5 text-xs sm:text-sm text-st-drop-soft-text"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert size={17} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-text">
              Izin notifikasi diblokir oleh peramban
            </p>
            <p className="text-xs leading-relaxed text-text-2">
              Aktifkan izin notifikasi di setelan situs peramban (ikon gembok/info di bilah alamat), lalu tekan Cek Ulang Izin agar pengingat pop-up dapat diterima.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="none"
          loading={isActivating}
          onClick={onActivate}
          className="min-h-[44px] sm:min-h-[38px] shrink-0 rounded-lg border-destructive/35 bg-surface px-3.5 text-xs font-semibold text-st-drop-soft-text hover:bg-surface-2 inline-flex items-center gap-1.5"
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Cek Ulang Izin</span>
        </Button>
      </div>
    );
  }

  if (pushState.permission === "granted") {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
        <div className="flex items-start gap-3">
          <BellRing size={17} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {pushState.message ||
              "Izin notifikasi peramban sudah aktif, tetapi perangkat belum tersinkron ke server pengingat."}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="none"
          loading={isActivating}
          onClick={onActivate}
          className="min-h-[44px] sm:min-h-[38px] shrink-0 rounded-lg bg-surface px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>Sinkronkan Perangkat</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5">
      <div className="flex items-start gap-3">
        <Bell
          size={17}
          className="shrink-0 mt-0.5 text-primary-text"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-semibold text-text">
            Aktifkan notifikasi peramban untuk perangkat ini
          </p>
          <p className="text-xs text-text-2 leading-relaxed">
            {pushState.message ||
              "Izin notifikasi diperlukan agar pengingat muncul tepat waktu meskipun tab Mojiji sedang ditutup."}
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        size="none"
        loading={isActivating}
        onClick={onActivate}
        className="min-h-[44px] sm:min-h-[38px] shrink-0 rounded-lg px-4 text-xs font-semibold inline-flex items-center gap-1.5"
      >
        <BellRing size={14} aria-hidden="true" />
        <span>Aktifkan Notifikasi</span>
      </Button>
    </div>
  );
}
