"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellRing,
  CheckCircle2,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import useAuthStore from "@/store/authStore";
import useTrackerStore, { getTrackerCompositeKey } from "@/store/trackerStore";
import { Button } from "@/components/ui/button";
import {
  createReminderApi,
  deleteReminderApi,
  getRemindersApi,
} from "@/lib/api";
import {
  getBrowserNotificationPermission,
  isSecurePushContext,
  isWebPushSupported,
  syncPushSubscription,
} from "@/lib/pushNotification";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import ReminderFormCard from "@/components/reminder/ReminderFormCard";
import ReminderListCard from "@/components/reminder/ReminderListCard";
import {
  extractReminderApiError,
  normalizeReminderItem,
  toLocalDateAndTimeInputs,
  validateScheduleDateTime,
} from "@/components/reminder/reminderUtils";

function NotificationPermissionBanner({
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

/**
 * Workspace utama halaman /reminder/ (MJ-132):
 * menggabungkan form jadwal pengingat dari Tracker dan daftar pengingat via API.
 */
export default function ReminderWorkspace() {
  const searchParams = useSearchParams();
  const queryType = searchParams.get("type");
  const queryId = searchParams.get("id");
  const queryTitle = searchParams.get("title");

  const logout = useAuthStore((s) => s.logout);
  const trackerItems = useTrackerStore((s) => s.items);
  const hasFetchedTracker = useTrackerStore((s) => s.hasFetched);
  const isTrackerLoading = useTrackerStore((s) => s.isLoading);
  const fetchTrackerList = useTrackerStore((s) => s.fetchTrackerList);

  // Status dukungan, izin notifikasi browser, Service Worker & PushSubscription (MJ-133)
  const [pushState, setPushState] = useState({
    checked: false,
    supported: true,
    permission: "default",
    status: "default",
    subscribed: false,
    message: null,
  });
  const [isActivatingPush, setIsActivatingPush] = useState(false);

  // State form pengingat
  const [selectedKey, setSelectedKey] = useState("");
  const [dateValue, setDateValue] = useState("");
  const [timeValue, setTimeValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  // State daftar pengingat dari API
  const [statusFilter, setStatusFilter] = useState("pending");
  const [reminders, setReminders] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reloadNonce, setReloadNonce] = useState(0);

  const listSeqRef = useRef(0);

  // Inisialisasi tanggal/jam default (+15 menit) dan sinkronkan status Service Worker / Web Push
  useEffect(() => {
    const defaultTarget = new Date(Date.now() + 15 * 60 * 1000);
    const { date, time } = toLocalDateAndTimeInputs(defaultTarget);
    setDateValue((prev) => prev || date);
    setTimeValue((prev) => prev || time);

    let active = true;
    const supported = isWebPushSupported();
    const secure = isSecurePushContext();
    const initialPermission = getBrowserNotificationPermission();

    if (!supported) {
      setPushState({
        checked: true,
        supported: false,
        permission: "unsupported",
        status: "unsupported",
        subscribed: false,
        message:
          "Peramban atau mode saat ini belum mendukung Web Push Notification. Anda tetap bisa mencatat jadwal pengingat di daftar ini.",
      });
      return () => {
        active = false;
      };
    }

    if (!secure) {
      setPushState({
        checked: true,
        supported: false,
        permission: initialPermission,
        status: "insecure",
        subscribed: false,
        message:
          "Notifikasi push hanya berjalan pada koneksi HTTPS atau localhost.",
      });
      return () => {
        active = false;
      };
    }

    setPushState({
      checked: true,
      supported: true,
      permission: initialPermission,
      status: initialPermission,
      subscribed: false,
      message: null,
    });

    if (initialPermission === "granted") {
      syncPushSubscription({ requestPermissionIfDefault: false }).then(
        (result) => {
          if (!active) return;
          if (result.authExpired) {
            logout();
          }
          setPushState({
            checked: true,
            supported: result.status !== "unsupported" && result.status !== "insecure",
            permission: result.permission,
            status: result.status,
            subscribed: result.subscribed,
            message: result.message,
          });
        }
      );
    }

    return () => {
      active = false;
    };
  }, [logout]);

  // Muat daftar tracker agar dropdown judul selalu siap
  useEffect(() => {
    if (!hasFetchedTracker) {
      fetchTrackerList().catch(() => {});
    }
  }, [hasFetchedTracker, fetchTrackerList]);

  // Tick 30 detik agar countdown jadwal tetap segar
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Bangun opsi pilihan judul dari koleksi Tracker (+ fallback jika datang dari query ?type=&id=&title=)
  const trackerOptions = useMemo(() => {
    const map = new Map();

    for (const item of trackerItems) {
      const mediaType =
        String(item?.mediaType || item?.media_type || "anime").toLowerCase() ===
        "manga"
          ? "manga"
          : "anime";
      const malId = Number(item?.malId ?? item?.mal_id);
      if (!Number.isInteger(malId) || malId <= 0) continue;

      const key = getTrackerCompositeKey(mediaType, malId);
      if (map.has(key)) continue;

      const rawStatus = item?.status ? String(item.status).toLowerCase() : "";
      map.set(key, {
        key,
        mediaType,
        malId,
        title: item?.title || `${mediaType === "manga" ? "Manga" : "Anime"} #${malId}`,
        imageUrl: item?.imageUrl || item?.image_url || item?.poster || null,
        statusLabel: rawStatus ? getStatusLabel(rawStatus, mediaType) : "",
      });
    }

    const qType =
      String(queryType || "").toLowerCase() === "manga"
        ? "manga"
        : String(queryType || "").toLowerCase() === "anime"
          ? "anime"
          : null;
    const qId = Number(queryId);
    if (qType && Number.isInteger(qId) && qId > 0) {
      const qKey = getTrackerCompositeKey(qType, qId);
      if (!map.has(qKey) && queryTitle && queryTitle.trim()) {
        map.set(qKey, {
          key: qKey,
          mediaType: qType,
          malId: qId,
          title: queryTitle.trim(),
          imageUrl: null,
          statusLabel: "Dari halaman detail",
        });
      }
    }

    return Array.from(map.values());
  }, [trackerItems, queryType, queryId, queryTitle]);

  // Sinkronkan opsi terpilih default / dari query param
  useEffect(() => {
    if (trackerOptions.length === 0) {
      setSelectedKey("");
      return;
    }

    const qType = String(queryType || "").toLowerCase();
    const qId = Number(queryId);
    if ((qType === "anime" || qType === "manga") && Number.isInteger(qId) && qId > 0) {
      const targetKey = getTrackerCompositeKey(qType, qId);
      if (trackerOptions.some((opt) => opt.key === targetKey)) {
        setSelectedKey(targetKey);
        return;
      }
    }

    setSelectedKey((prev) => {
      if (prev && trackerOptions.some((opt) => opt.key === prev)) {
        return prev;
      }
      return trackerOptions[0].key;
    });
  }, [trackerOptions, queryType, queryId]);

  const selectedItem = useMemo(
    () => trackerOptions.find((opt) => opt.key === selectedKey) || null,
    [trackerOptions, selectedKey]
  );

  // Validasi real-time jadwal minimal +1 menit di masa depan
  const scheduleCheck = useMemo(() => {
    if (!dateValue || !timeValue) {
      return { valid: false, isoString: null, error: null };
    }
    return validateScheduleDateTime(dateValue, timeValue, nowMs);
  }, [dateValue, timeValue, nowMs]);

  // Ambil daftar pengingat dari API sesuai filter status
  useEffect(() => {
    const seq = ++listSeqRef.current;
    const controller = new AbortController();

    setIsLoadingList(true);
    setFetchError(null);
    setActionError(null);
    setConfirmDeleteId(null);

    getRemindersApi(statusFilter, controller.signal)
      .then((res) => {
        if (controller.signal.aborted || seq !== listSeqRef.current) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setReminders(rows.map(normalizeReminderItem).filter(Boolean));
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          seq !== listSeqRef.current ||
          err?.isCanceled ||
          err?.name === "AbortError" ||
          err?.code === "ERR_CANCELED"
        ) {
          return;
        }
        if (err?.status === 401) {
          logout();
        }
        setFetchError(
          extractReminderApiError(
            err,
            "Gagal memuat daftar pengingat. Silakan coba lagi."
          )
        );
      })
      .finally(() => {
        if (!controller.signal.aborted && seq === listSeqRef.current) {
          setIsLoadingList(false);
          setIsRefreshing(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [statusFilter, reloadNonce, logout]);

  const handleActivatePush = useCallback(async () => {
    if (isActivatingPush) return null;
    setIsActivatingPush(true);
    setSubmitError(null);

    try {
      const result = await syncPushSubscription({
        requestPermissionIfDefault: true,
      });
      if (result.authExpired) {
        logout();
      }
      setPushState({
        checked: true,
        supported:
          result.status !== "unsupported" && result.status !== "insecure",
        permission: result.permission,
        status: result.status,
        subscribed: result.subscribed,
        message: result.message,
      });
      return result;
    } finally {
      setIsActivatingPush(false);
    }
  }, [isActivatingPush, logout]);

  const handleRefreshList = useCallback(() => {
    setIsRefreshing(true);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleCreateReminder = useCallback(
    async (e) => {
      e.preventDefault();
      if (!selectedItem || isSubmitting) return;

      if (pushState.permission === "denied") {
        setSubmitError(
          "Izin notifikasi diblokir oleh browser. Silakan aktifkan izin notifikasi di setelan situs browser Anda."
        );
        return;
      }

      const freshCheck = validateScheduleDateTime(
        dateValue,
        timeValue,
        Date.now()
      );
      setNowMs(Date.now());
      if (!freshCheck.valid) {
        setSubmitError(freshCheck.error);
        setSubmitSuccess(null);
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);
      setSubmitSuccess(null);

      try {
        // Pastikan izin & Service Worker subscription disiapkan sebelum menyimpan jadwal (MJ-133/MJ-150)
        if (pushState.supported && pushState.permission === "default") {
          const pushResult = await syncPushSubscription({
            requestPermissionIfDefault: true,
          });
          setPushState({
            checked: true,
            supported:
              pushResult.status !== "unsupported" &&
              pushResult.status !== "insecure",
            permission: pushResult.permission,
            status: pushResult.status,
            subscribed: pushResult.subscribed,
            message: pushResult.message,
          });

          if (pushResult.authExpired) {
            logout();
            setSubmitError(pushResult.message);
            return;
          }
          if (pushResult.permission !== "granted") {
            setSubmitError(
              pushResult.message ||
                "Aktifkan izin notifikasi browser terlebih dahulu untuk menyimpan pengingat."
            );
            return;
          }
        }

        const res = await createReminderApi({
          mediaType: selectedItem.mediaType,
          malId: selectedItem.malId,
          title: selectedItem.title,
          remindAt: freshCheck.isoString,
          message: messageValue,
        });

        const created = normalizeReminderItem(res?.data || res);
        setMessageValue("");

        const nextDefault = new Date(Date.now() + 15 * 60 * 1000);
        const { date, time } = toLocalDateAndTimeInputs(nextDefault);
        setDateValue(date);
        setTimeValue(time);
        setSubmitSuccess(
          `Pengingat untuk "${selectedItem.title}" berhasil dijadwalkan.`
        );

        // Bila filter aktif menampilkan pengingat pending/all, sisipkan langsung; jika tidak, pindah ke pending
        if (statusFilter === "pending" || statusFilter === "all") {
          if (created) {
            setReminders((prev) => {
              const merged = [created, ...prev.filter((r) => r.id !== created.id)];
              return merged.sort(
                (a, b) =>
                  new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()
              );
            });
          } else {
            setReloadNonce((n) => n + 1);
          }
        } else {
          setStatusFilter("pending");
        }
      } catch (err) {
        if (err?.status === 401) {
          logout();
        }
        setSubmitError(
          extractReminderApiError(
            err,
            "Gagal menyimpan pengingat. Periksa koneksi Anda lalu coba lagi."
          )
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      selectedItem,
      isSubmitting,
      dateValue,
      timeValue,
      messageValue,
      statusFilter,
      logout,
      pushState.permission,
      pushState.supported,
    ]
  );

  const handleConfirmDelete = useCallback(
    async (reminderId) => {
      if (!reminderId || deletingId) return;
      setDeletingId(reminderId);
      setActionError(null);

      try {
        await deleteReminderApi(reminderId);
        setReminders((prev) => prev.filter((item) => item.id !== reminderId));
        setConfirmDeleteId(null);
      } catch (err) {
        if (err?.status === 401) {
          logout();
        }
        setActionError(
          extractReminderApiError(
            err,
            "Gagal menghapus pengingat. Silakan coba lagi."
          )
        );
      } finally {
        setDeletingId(null);
      }
    },
    [deletingId, logout]
  );

  const isPermissionDenied = pushState.permission === "denied";

  const canSubmit =
    Boolean(selectedItem) &&
    Boolean(dateValue) &&
    Boolean(timeValue) &&
    scheduleCheck.valid &&
    !isSubmitting &&
    !isPermissionDenied;

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-3 py-6 sm:py-10 text-text sm:px-6 lg:px-8 pb-24 md:pb-20">
      <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
        {/* Header Halaman */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border/70 pb-4">
          <div className="space-y-1.5">
            <Link
              href="/tracker/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-2 hover:text-primary-text transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Kembali ke Tracker</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text font-heading">
              Pengingat Jadwal
            </h1>
            <p className="text-xs sm:text-sm text-text-2 max-w-2xl">
              Atur jadwal pengingat pribadi untuk anime dan manga agar tidak lupa
              melanjutkan episode atau chapter terbaru.
            </p>
          </div>
        </header>

        {/* Status Dukungan & Izin Notifikasi Browser (MJ-133) */}
        <NotificationPermissionBanner
          pushState={pushState}
          isActivating={isActivatingPush}
          onActivate={handleActivatePush}
        />

        {/* Layout 2 Kolom (Form Kiri + Daftar Kanan di Desktop, Tumpuk Rapi di Mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <div className="lg:col-span-5">
            <ReminderFormCard
              options={trackerOptions}
              selectedKey={selectedKey}
              onSelectKey={(val) => {
                setSelectedKey(val);
                setSubmitError(null);
                setSubmitSuccess(null);
              }}
              selectedItem={selectedItem}
              isTrackerLoading={isTrackerLoading && !hasFetchedTracker}
              dateValue={dateValue}
              timeValue={timeValue}
              onDateChange={(val) => {
                setDateValue(val);
                setNowMs(Date.now());
                setSubmitError(null);
                setSubmitSuccess(null);
              }}
              onTimeChange={(val) => {
                setTimeValue(val);
                setNowMs(Date.now());
                setSubmitError(null);
                setSubmitSuccess(null);
              }}
              messageValue={messageValue}
              onMessageChange={(val) => {
                setMessageValue(val);
                setSubmitError(null);
              }}
              validationError={scheduleCheck.error}
              submitError={submitError}
              submitSuccess={submitSuccess}
              isSubmitting={isSubmitting}
              canSubmit={canSubmit}
              isPermissionDenied={isPermissionDenied}
              onSubmit={handleCreateReminder}
            />
          </div>

          <div className="lg:col-span-7">
            <ReminderListCard
              reminders={reminders}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              isLoading={isLoadingList}
              isRefreshing={isRefreshing}
              fetchError={fetchError}
              actionError={actionError}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              nowMs={nowMs}
              onRetry={() => setReloadNonce((n) => n + 1)}
              onRefresh={handleRefreshList}
              onRequestDelete={(id) => {
                setActionError(null);
                setConfirmDeleteId(id);
              }}
              onCancelDelete={() => setConfirmDeleteId(null)}
              onConfirmDelete={handleConfirmDelete}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
