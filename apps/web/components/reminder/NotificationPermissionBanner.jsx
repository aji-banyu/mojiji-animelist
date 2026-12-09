"use client";

import {
  Bell,
  BellRing,
  CheckCircle2,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Banner status dukungan & izin notifikasi Web Push pada halaman /reminder/ (MJ-133 / MJ-150).
 */
export default function NotificationPermissionBanner({
  pushState,
  isActivating,
  onActivate,
}) {
  if (!pushState.checked) return null;

  if (pushState.status === "unsupported" || pushState.status === "insecure") {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
        <Info size={16} className="shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {pushState.message ||
            "Peramban atau mode saat ini belum mendukung Web Push Notification. Anda tetap bisa mencatat jadwal pengingat di halaman ini."}
        </p>
      </div>
    );
  }

  if (pushState.permission === "denied") {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-3 text-xs sm:text-sm text-destructive"
      >
        <div className="flex items-start gap-2.5">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">Izin notifikasi diblokir oleh browser</p>
            <p className="text-[11px] sm:text-xs leading-relaxed opacity-90">
              Silakan aktifkan izin notifikasi pada setelan situs browser Anda
              (ikon gembok/info di bilah alamat), lalu tekan Muat Ulang agar
              pengingat pop-up dapat diterima.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isActivating}
          onClick={onActivate}
          className="shrink-0 text-xs border-destructive/35 text-destructive hover:bg-destructive/10"
        >
          <RotateCcw size={13} />
          <span>Cek Ulang Izin</span>
        </Button>
      </div>
    );
  }

  if (pushState.status === "subscribed") {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
        <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Notifikasi browser aktif dan perangkat Anda terdaftar untuk menerima
          pengingat jadwal tonton atau baca.
        </p>
      </div>
    );
  }

  if (pushState.permission === "granted") {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
        <div className="flex items-start gap-2.5">
          <BellRing size={16} className="shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {pushState.message ||
              "Izin notifikasi browser sudah aktif, namun pendaftaran perangkat ke server belum selesai."}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isActivating}
          onClick={onActivate}
          className="shrink-0 text-xs"
        >
          <RotateCcw size={13} />
          <span>Sinkronkan Langganan</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary-text dark:text-primary border border-primary/25 mt-0.5 sm:mt-0">
          <Bell size={15} />
        </span>
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-text">
            Aktifkan Notifikasi Pengingat Browser
          </p>
          <p className="text-[11px] sm:text-xs text-text-2 leading-relaxed">
            {pushState.message ||
              "Kami butuh izin untuk mengirim pengingat agar notifikasi muncul tepat waktu meskipun tab MOJIJI sedang ditutup."}
          </p>
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        size="sm"
        loading={isActivating}
        onClick={onActivate}
        className="shrink-0 text-xs rounded-lg"
      >
        <BellRing size={13} />
        <span>Aktifkan Notifikasi</span>
      </Button>
    </div>
  );
}
