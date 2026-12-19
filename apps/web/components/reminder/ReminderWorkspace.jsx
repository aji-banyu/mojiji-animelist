"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Film,
  Info,
  ShieldAlert,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import useAuthStore from "@/store/authStore";
import useTrackerStore, { getTrackerCompositeKey } from "@/store/trackerStore";
import {
  createReminderApi,
  deleteReminderApi,
  getRemindersApi,
} from "@/lib/api";
import { isCanceledRequest } from "@/lib/apiError";
import {
  getBrowserNotificationPermission,
  isSecurePushContext,
  isWebPushSupported,
  registerReminderServiceWorker,
  syncPushSubscription,
} from "@/lib/pushNotification";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import NotificationPermissionBanner from "@/components/reminder/NotificationPermissionBanner";
import ReminderFormCard from "@/components/reminder/ReminderFormCard";
import ReminderListCard from "@/components/reminder/ReminderListCard";
import {
  extractReminderApiError,
  formatReminderCountdown,
  formatReminderDateTime,
  normalizeReminderItem,
  toLocalDateAndTimeInputs,
  validateScheduleDateTime,
} from "@/components/reminder/reminderUtils";
import { cn } from "@/lib/utils";

function PushStatusChip({ pushState, isActivating, onActivate }) {
  if (!pushState.checked) {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-text-3">
        Memeriksa notifikasi...
      </span>
    );
  }

  if (pushState.status === "subscribed") {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 size={14} aria-hidden="true" />
        <span>Web Push Aktif</span>
      </span>
    );
  }

  if (pushState.permission === "denied") {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-destructive/30 bg-st-drop-soft px-3.5 text-xs font-semibold text-st-drop-soft-text">
        <ShieldAlert size={14} aria-hidden="true" />
        <span>Izin Diblokir</span>
      </span>
    );
  }

  if (pushState.status === "unsupported" || pushState.status === "insecure") {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
        <Info size={14} aria-hidden="true" />
        <span>Mode Catatan Saja</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={isActivating}
      onClick={onActivate}
      className="inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-2 rounded-full border border-primary/35 bg-primary-soft px-3.5 text-xs font-semibold text-primary-text hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
    >
      <BellRing size={14} aria-hidden="true" />
      <span>
        {isActivating
          ? "Menyinkronkan..."
          : pushState.permission === "granted"
            ? "Sinkronkan Push"
            : "Aktifkan Web Push"}
      </span>
    </button>
  );
}

/**
 * Dashboard utama halaman /reminder/ (MJ-132 / MJ-133):
 * memusatkan status Web Push, sorotan jadwal terdekat, komposer pengingat,
 * dan antrean pengingat dari API secara real-time.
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

  // State antrean pengingat dari API (ambil status=all agar hitungan tab & sorotan akurat)
  const [statusFilter, setStatusFilter] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [allReminders, setAllReminders] = useState([]);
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
          "Peramban atau mode saat ini belum mendukung Web Push Notification. Kamu tetap bisa mencatat jadwal pengingat di daftar ini.",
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
            supported:
              result.status !== "unsupported" && result.status !== "insecure",
            permission: result.permission,
            status: result.status,
            subscribed: result.subscribed,
            message: result.message,
          });
        }
      );
    } else if (initialPermission === "default") {
      // Daftarkan /sw.js di latar belakang tanpa memicu popup izin agar kesiapan SW di HTTPS tetap terverifikasi
      registerReminderServiceWorker().catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [logout]);

  // Muat daftar tracker agar dropdown judul & poster selalu siap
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

  // Bangun opsi pilihan judul dari koleksi Tracker (+ fallback dari query ?type=&id=&title=)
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
        title:
          item?.title || `${mediaType === "manga" ? "Manga" : "Anime"} #${malId}`,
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

  // Peta poster cepat untuk memperkaya baris antrean & kartu sorotan
  const mediaImageMap = useMemo(() => {
    const map = new Map();
    for (const opt of trackerOptions) {
      if (opt.imageUrl) {
        map.set(`${opt.mediaType}:${opt.malId}`, opt.imageUrl);
      }
    }
    return map;
  }, [trackerOptions]);

  // Sinkronkan opsi terpilih default / dari query param
  useEffect(() => {
    if (trackerOptions.length === 0) {
      setSelectedKey("");
      return;
    }

    const qType = String(queryType || "").toLowerCase();
    const qId = Number(queryId);
    if (
      (qType === "anime" || qType === "manga") &&
      Number.isInteger(qId) &&
      qId > 0
    ) {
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

  // Ambil seluruh pengingat milik user sekali & saat muat ulang agar tab dan ringkasan konsisten
  useEffect(() => {
    const seq = ++listSeqRef.current;
    const controller = new AbortController();

    setIsLoadingList(true);
    setFetchError(null);
    setActionError(null);
    setConfirmDeleteId(null);

    getRemindersApi("all", controller.signal)
      .then((res) => {
        if (controller.signal.aborted || seq !== listSeqRef.current) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setAllReminders(rows.map(normalizeReminderItem).filter(Boolean));
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (
          seq !== listSeqRef.current ||
          isCanceledRequest(err, controller.signal)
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
  }, [reloadNonce, logout]);

  // Hitungan status nyata & sorotan jadwal terdekat
  const statusCounts = useMemo(() => {
    let pending = 0;
    let sent = 0;
    let failed = 0;
    for (const item of allReminders) {
      if (item.status === "pending") pending += 1;
      else if (item.status === "sent") sent += 1;
      else if (item.status === "failed") failed += 1;
    }
    return {
      pending,
      sent,
      failed,
      all: allReminders.length,
    };
  }, [allReminders]);

  const nextPendingReminder = useMemo(() => {
    const pendingList = allReminders
      .filter((item) => item.status === "pending")
      .sort(
        (a, b) =>
          new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()
      );
    return pendingList[0] || null;
  }, [allReminders]);

  const filteredReminders = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return allReminders.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!normalizedQuery) return true;
      const titleMatch = item.title.toLowerCase().includes(normalizedQuery);
      const noteMatch = (item.message || "")
        .toLowerCase()
        .includes(normalizedQuery);
      return titleMatch || noteMatch;
    });
  }, [allReminders, statusFilter, searchQuery]);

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
    } catch (err) {
      setPushState((prev) => ({
        ...prev,
        checked: true,
        status: "error",
        subscribed: false,
        message:
          err?.message || "Gagal memeriksa atau menyinkronkan notifikasi peramban.",
      }));
      return null;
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
          "Izin notifikasi diblokir oleh peramban. Silakan aktifkan izin notifikasi di setelan situs peramban Anda."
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
        let pushNote = "";

        // Pastikan izin & Service Worker subscription disiapkan sebelum menyimpan jadwal (MJ-133/MJ-150)
        const shouldSyncPush =
          pushState.supported &&
          pushState.status !== "vapid_unavailable" &&
          pushState.status !== "permission_timeout" &&
          pushState.status !== "sw_error" &&
          (pushState.permission === "default" || !pushState.subscribed);

        if (shouldSyncPush) {
          const pushResult = await syncPushSubscription({
            requestPermissionIfDefault: pushState.permission === "default",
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
          if (pushResult.permission === "denied") {
            setSubmitError(
              pushResult.message ||
                "Aktifkan izin notifikasi peramban terlebih dahulu untuk menyimpan pengingat."
            );
            return;
          }
          if (pushResult.permission !== "granted") {
            if (pushResult.status === "permission_timeout") {
              pushNote =
                " (Dialog izin notifikasi browser tidak merespons; aktifkan lewat browser reguler agar pop-up push terkirim.)";
            } else {
              setSubmitError(
                pushResult.message ||
                  "Aktifkan izin notifikasi peramban terlebih dahulu untuk menyimpan pengingat."
              );
              return;
            }
          } else if (!pushResult.subscribed) {
            pushNote =
              " (Perangkat belum tersinkron ke push server; jadwal tetap tercatat di daftar.)";
          }
        } else if (
          pushState.supported &&
          pushState.permission !== "granted" &&
          (pushState.status === "permission_timeout" ||
            pushState.status === "sw_error")
        ) {
          pushNote =
            " (Notifikasi push belum aktif pada peramban/mode ini; jadwal tetap tersimpan.)";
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
          `Pengingat untuk "${selectedItem.title}" berhasil dijadwalkan.${pushNote}`
        );

        if (created) {
          setAllReminders((prev) => {
            const merged = [created, ...prev.filter((r) => r.id !== created.id)];
            return merged.sort(
              (a, b) =>
                new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()
            );
          });
        } else {
          setReloadNonce((n) => n + 1);
        }

        if (statusFilter !== "pending" && statusFilter !== "all") {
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
      pushState.status,
      pushState.subscribed,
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
        setAllReminders((prev) => prev.filter((item) => item.id !== reminderId));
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

  const nextPosterUrl = nextPendingReminder
    ? mediaImageMap.get(
        `${nextPendingReminder.mediaType}:${nextPendingReminder.malId}`
      ) || null
    : null;

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 py-6 sm:px-6 sm:py-9 lg:px-8 pb-24 md:pb-20 text-text">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header Dashboard */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-5">
          <div className="space-y-1.5">
            <Link
              href="/tracker/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-2 hover:text-primary-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded-xs"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>Kembali ke Tracker</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text font-heading">
              Pengingat Jadwal
            </h1>
            <p className="text-xs sm:text-sm text-text-2 max-w-2xl">
              Atur jadwal notifikasi pribadi untuk anime dan manga di koleksimu agar episode dan chapter terbaru tidak terlewat.
            </p>
          </div>

          <div className="shrink-0">
            <PushStatusChip
              pushState={pushState}
              isActivating={isActivatingPush}
              onActivate={handleActivatePush}
            />
          </div>
        </header>

        {/* Banner Tindakan Izin Notifikasi (muncul hanya saat butuh tindakan) */}
        <NotificationPermissionBanner
          pushState={pushState}
          isActivating={isActivatingPush}
          onActivate={handleActivatePush}
        />

        {/* Ringkasan Jadwal Nyata (Sorotan Jadwal Terdekat + Metrik Interaktif) */}
        <section
          aria-label="Ringkasan jadwal pengingat"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          {/* Sorotan Jadwal Terdekat */}
          <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-4 sm:p-5 flex items-center gap-4">
            {isLoadingList ? (
              <div className="flex w-full items-center gap-4 animate-pulse">
                <div className="h-[68px] w-12 shrink-0 rounded-md bg-surface-2" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-28 rounded bg-surface-2" />
                  <div className="h-5 w-2/3 rounded bg-surface-2" />
                  <div className="h-3.5 w-1/2 rounded bg-surface-2" />
                </div>
              </div>
            ) : nextPendingReminder ? (
              <>
                <Link
                  href={`/detail/?type=${encodeURIComponent(nextPendingReminder.mediaType)}&id=${encodeURIComponent(nextPendingReminder.malId)}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="shrink-0 overflow-hidden rounded-md bg-surface-2"
                >
                  {nextPosterUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={nextPosterUrl}
                      alt=""
                      width={48}
                      height={68}
                      className="h-[68px] w-12 object-cover"
                    />
                  ) : (
                    <span className="flex h-[68px] w-12 items-center justify-center text-text-3">
                      {nextPendingReminder.mediaType === "manga" ? (
                        <BookOpen size={18} />
                      ) : (
                        <Film size={18} />
                      )}
                    </span>
                  )}
                </Link>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-text-3">
                      Jadwal Terdekat
                    </span>
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-text tabular-nums">
                      {formatReminderCountdown(
                        nextPendingReminder.remindAt,
                        nextPendingReminder.status,
                        nowMs
                      )}
                    </span>
                  </div>
                  <Link
                    href={`/detail/?type=${encodeURIComponent(nextPendingReminder.mediaType)}&id=${encodeURIComponent(nextPendingReminder.malId)}`}
                    className="block truncate text-sm sm:text-base font-bold text-text hover:text-primary-text transition-colors"
                  >
                    {nextPendingReminder.title}
                  </Link>
                  <p className="inline-flex items-center gap-1.5 text-xs text-text-2 tabular-nums">
                    <CalendarClock size={13} className="shrink-0 text-text-3" aria-hidden="true" />
                    <span>{formatReminderDateTime(nextPendingReminder.remindAt)}</span>
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3.5 py-1">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-text-3">
                  <CalendarClock size={19} aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-text-3">
                    Jadwal Terdekat
                  </p>
                  <p className="text-sm font-semibold text-text">
                    Belum ada jadwal menunggu
                  </p>
                  <p className="text-xs text-text-2">
                    Buat pengingat baru di formulir bawah untuk mulai menjadwalkan tontonan atau bacaan.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Ringkasan Hitungan Status Nyata (Klik langsung memfilter antrean) */}
          <div className="lg:col-span-5 rounded-2xl border border-border bg-surface grid grid-cols-3 divide-x divide-border overflow-hidden">
            {[
              {
                key: "pending",
                label: "Menunggu",
                value: statusCounts.pending,
                accent: "text-primary-text",
              },
              {
                key: "sent",
                label: "Terkirim",
                value: statusCounts.sent,
                accent: "text-emerald-600 dark:text-emerald-400",
              },
              {
                key: "failed",
                label: "Gagal",
                value: statusCounts.failed,
                accent: "text-st-drop-soft-text",
              },
            ].map((stat) => {
              const isSelected = statusFilter === stat.key;
              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => setStatusFilter(stat.key)}
                  className={cn(
                    "flex flex-col justify-center px-3 py-4 sm:px-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ring",
                    isSelected ? "bg-surface-2/70" : "hover:bg-surface-2/40"
                  )}
                >
                  <span className="text-[11px] font-medium text-text-2">
                    {stat.label}
                  </span>
                  <span
                    className={cn(
                      "mt-1 text-2xl sm:text-[26px] font-bold font-heading tabular-nums leading-none",
                      isLoadingList
                        ? "text-text-3"
                        : stat.value > 0
                          ? stat.accent
                          : "text-text"
                    )}
                  >
                    {isLoadingList ? "-" : stat.value}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Workspace 2 Kolom (Komposer Kiri + Antrean Kanan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
              reminders={filteredReminders}
              totalCount={allReminders.length}
              statusCounts={statusCounts}
              mediaImageMap={mediaImageMap}
              statusFilter={statusFilter}
              onChangeStatusFilter={(nextFilter) => {
                setStatusFilter(nextFilter);
                setConfirmDeleteId(null);
              }}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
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
