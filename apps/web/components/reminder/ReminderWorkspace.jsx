"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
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
  syncPushSubscription,
} from "@/lib/pushNotification";
import { getStatusLabel } from "@/components/tracker/TrackerCards";
import NotificationPermissionBanner from "@/components/reminder/NotificationPermissionBanner";
import ReminderFormCard from "@/components/reminder/ReminderFormCard";
import ReminderListCard from "@/components/reminder/ReminderListCard";
import {
  extractReminderApiError,
  findDuplicatePendingReminder,
  normalizeReminderItem,
  toLocalDateAndTimeInputs,
  validateScheduleDateTime,
} from "@/components/reminder/reminderUtils";

/**
 * Workspace utama halaman /reminder/ (MJ-132):
 * menggabungkan form jadwal pengingat dari Tracker dan daftar pengingat via API.
 */
export default function ReminderWorkspace() {
  const router = useRouter();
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
  const [formMediaFilter, setFormMediaFilter] = useState(() =>
    String(queryType || "").toLowerCase() === "manga" ? "manga" : "anime"
  );
  const [selectedKey, setSelectedKey] = useState("");
  const [dateValue, setDateValue] = useState("");
  const [timeValue, setTimeValue] = useState("");
  const [messageValue, setMessageValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [toast, setToast] = useState(null);

  // State daftar pengingat dari API
  const [statusFilter, setStatusFilter] = useState("pending");
  const [listMediaFilter, setListMediaFilter] = useState("all");
  const [reminders, setReminders] = useState([]);
  const [pendingReminders, setPendingReminders] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reloadNonce, setReloadNonce] = useState(0);

  const listSeqRef = useRef(0);
  const appliedQueryRef = useRef(false);
  const userChangedMediaFilterRef = useRef(false);

  // Inisialisasi tanggal real-time hari ini (jam dibiarkan kosong agar user isi sendiri) & sinkronkan Web Push
  useEffect(() => {
    const { date: todayDate } = toLocalDateAndTimeInputs(new Date());
    setDateValue((prev) => prev || todayDate);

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
      fetchTrackerList().catch(() => { });
    }
  }, [hasFetchedTracker, fetchTrackerList]);

  // Auto-dismiss toast pengingat setelah 4 detik (selaras halaman detail/tracker)
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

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
        status: rawStatus,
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

    return Array.from(map.values()).sort((a, b) => {
      if (a.mediaType !== b.mediaType) {
        return a.mediaType === "anime" ? -1 : 1;
      }
      return a.title.localeCompare(b.title, "id", { sensitivity: "base" });
    });
  }, [trackerItems, queryType, queryId, queryTitle]);

  useEffect(() => {
    if (userChangedMediaFilterRef.current) return;

    const qType = String(queryType || "").toLowerCase();
    if (!appliedQueryRef.current && (qType === "anime" || qType === "manga")) {
      if (formMediaFilter !== qType) {
        setFormMediaFilter(qType);
      }
      return;
    }

    if (trackerOptions.length === 0) return;

    const hasAnime = trackerOptions.some((opt) => opt.mediaType === "anime");
    const hasManga = trackerOptions.some((opt) => opt.mediaType === "manga");
    if (formMediaFilter === "anime" && !hasAnime && hasManga) {
      setFormMediaFilter("manga");
    } else if (formMediaFilter === "manga" && !hasManga && hasAnime) {
      setFormMediaFilter("anime");
    }
  }, [trackerOptions, formMediaFilter, queryType]);

  const filteredTrackerOptions = useMemo(() => {
    return trackerOptions.filter((opt) => opt.mediaType === formMediaFilter);
  }, [trackerOptions, formMediaFilter]);

  // Sinkronkan opsi terpilih default / dari query param sesuai filter media form
  useEffect(() => {
    if (filteredTrackerOptions.length === 0) {
      setSelectedKey("");
      return;
    }

    if (!appliedQueryRef.current) {
      const qType = String(queryType || "").toLowerCase();
      const qId = Number(queryId);
      if ((qType === "anime" || qType === "manga") && Number.isInteger(qId) && qId > 0) {
        if (qType !== formMediaFilter && !userChangedMediaFilterRef.current) {
          return;
        }
        const targetKey = getTrackerCompositeKey(qType, qId);
        if (filteredTrackerOptions.some((opt) => opt.key === targetKey)) {
          appliedQueryRef.current = true;
          setSelectedKey(targetKey);
          return;
        }
      }
      if (trackerItems.length > 0) {
        appliedQueryRef.current = true;
      }
    }

    setSelectedKey((prev) => {
      if (prev && filteredTrackerOptions.some((opt) => opt.key === prev)) {
        return prev;
      }
      return filteredTrackerOptions[0].key;
    });
  }, [filteredTrackerOptions, formMediaFilter, queryType, queryId, trackerItems.length]);

  const selectedItem = useMemo(
    () => filteredTrackerOptions.find((opt) => opt.key === selectedKey) || null,
    [filteredTrackerOptions, selectedKey]
  );

  const selectedPendingCount = useMemo(() => {
    if (!selectedItem) return 0;
    return pendingReminders.filter(
      (item) =>
        item.status === "pending" &&
        item.mediaType === selectedItem.mediaType &&
        Number(item.malId) === Number(selectedItem.malId)
    ).length;
  }, [pendingReminders, selectedItem]);

  const filteredReminders = useMemo(() => {
    const scoped =
      listMediaFilter === "all"
        ? reminders
        : reminders.filter((item) => item.mediaType === listMediaFilter);

    return [...scoped].sort((a, b) => {
      const timeA = new Date(a.remindAt).getTime() || 0;
      const timeB = new Date(b.remindAt).getTime() || 0;
      if (timeA !== timeB) {
        return statusFilter === "pending" ? timeA - timeB : timeB - timeA;
      }
      return a.title.localeCompare(b.title, "id", { sensitivity: "base" });
    });
  }, [reminders, listMediaFilter, statusFilter]);

  // Validasi real-time jadwal minimal +1 menit di masa depan
  const scheduleCheck = useMemo(() => {
    if (!dateValue || !timeValue) {
      return { valid: false, isoString: null, error: null };
    }
    return validateScheduleDateTime(dateValue, timeValue, nowMs);
  }, [dateValue, timeValue, nowMs]);

  const duplicatePendingReminder = useMemo(() => {
    if (!scheduleCheck.valid || !selectedItem) return null;
    return findDuplicatePendingReminder(
      pendingReminders,
      selectedItem.mediaType,
      selectedItem.malId,
      scheduleCheck.isoString
    );
  }, [pendingReminders, selectedItem, scheduleCheck.valid, scheduleCheck.isoString]);

  const effectiveValidationError =
    scheduleCheck.error ||
    (duplicatePendingReminder
      ? "Pengingat untuk judul ini pada tanggal dan jam yang sama sudah terjadwal."
      : null);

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
        const normalized = rows.map(normalizeReminderItem).filter(Boolean);
        setReminders(normalized);
        if (statusFilter === "pending" || statusFilter === "all") {
          setPendingReminders(normalized.filter((r) => r.status === "pending"));
        }
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (seq !== listSeqRef.current || isCanceledRequest(err, controller.signal)) {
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
        return;
      }

      const duplicate = findDuplicatePendingReminder(
        pendingReminders,
        selectedItem.mediaType,
        selectedItem.malId,
        freshCheck.isoString
      );
      if (duplicate) {
        setSubmitError(
          "Pengingat untuk judul ini pada tanggal dan jam yang sama sudah terjadwal."
        );
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);

      try {
        // Pastikan izin & Service Worker subscription disiapkan sebelum menyimpan jadwal (MJ-133/MJ-150)
        if (
          pushState.supported &&
          (pushState.permission === "default" ||
            (!pushState.subscribed && pushState.status !== "vapid_unavailable"))
        ) {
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

        const { date: todayDate } = toLocalDateAndTimeInputs(new Date());
        setDateValue(todayDate);
        setTimeValue("");
        setToast({
          message: `Pengingat untuk "${selectedItem.title}" berhasil dijadwalkan.`,
        });

        if (listMediaFilter !== "all" && listMediaFilter !== selectedItem.mediaType) {
          setListMediaFilter("all");
        }

        if (created && created.status === "pending") {
          setPendingReminders((prev) => [
            created,
            ...prev.filter((r) => r.id !== created.id),
          ]);
        }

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
      listMediaFilter,
      pendingReminders,
      logout,
      pushState.permission,
      pushState.status,
      pushState.subscribed,
      pushState.supported,
    ]
  );

  const handleBack = useCallback(() => {
    if (typeof window !== "undefined") {
      const historyIdx = window.history.state?.idx;
      const sameOriginReferrer = Boolean(
        document.referrer &&
          document.referrer.startsWith(window.location.origin) &&
          !document.referrer.includes("/login")
      );

      if (
        (typeof historyIdx === "number" && historyIdx > 0) ||
        (sameOriginReferrer && window.history.length > 1)
      ) {
        router.back();
        return;
      }
    }

    const qType = String(queryType || "").toLowerCase();
    const qId = Number(queryId);
    if (
      (qType === "anime" || qType === "manga") &&
      Number.isInteger(qId) &&
      qId > 0
    ) {
      router.push(`/detail/?type=${qType}&id=${qId}`);
      return;
    }

    router.push("/");
  }, [router, queryType, queryId]);

  const handleConfirmDelete = useCallback(
    async (reminderId) => {
      if (!reminderId || deletingId) return;
      setDeletingId(reminderId);
      setActionError(null);

      try {
        await deleteReminderApi(reminderId);
        setReminders((prev) => prev.filter((item) => item.id !== reminderId));
        setPendingReminders((prev) => prev.filter((item) => item.id !== reminderId));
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
    !duplicatePendingReminder &&
    !isSubmitting &&
    !isPermissionDenied;

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg px-4 py-6 sm:py-10 text-text sm:px-6 lg:px-8 pb-24 md:pb-20">
      {/* Toast Notification Floating Feedback (Selaras Halaman Tracker, Warna Aksen) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-3 rounded-[4px] border border-accent/45 bg-surface px-4 py-3 text-xs font-semibold text-text shadow-sm backdrop-blur-md transition-all sm:text-sm"
        >
          <CheckCircle2 size={16} className="text-accent-text dark:text-accent shrink-0" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded-[4px] p-1 text-text-2 hover:bg-surface-2 hover:text-text cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-7xl space-y-6 sm:space-y-7">
        {/* Header Halaman */}
        <header className="border-b border-border/70 pb-5 space-y-3 sm:space-y-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-2 hover:text-primary-text transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Kembali</span>
          </button>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight text-text font-heading">
              Pengingat Jadwal
            </h1>
            <p className="text-xs sm:text-sm text-text-2 max-w-2xl">
              Atur jadwal pengingat pribadi untuk anime dan manga agar tidak lupa
              melanjutkan episode atau chapter terbaru.
            </p>
          </div>

          {pushState.checked && (
            <div className="pt-0.5">
              <NotificationPermissionBanner
                pushState={pushState}
                isActivating={isActivatingPush}
                onActivate={handleActivatePush}
              />
            </div>
          )}
        </header>

        {/* Layout 2 Kolom Seimbang (Kiri Sedikit Lebih Ramping + Kanan Lebih Lega, Sejajar Atas-Bawah) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5.3fr)_minmax(0,6.7fr)] gap-6 lg:gap-7 lg:items-stretch">
          <div className="flex flex-col">
            <ReminderFormCard
              hasAnyTrackerItems={trackerOptions.length > 0}
              options={filteredTrackerOptions}
              mediaFilter={formMediaFilter}
              onChangeMediaFilter={(val) => {
                userChangedMediaFilterRef.current = true;
                setFormMediaFilter(val);
                setSubmitError(null);
              }}
              selectedKey={selectedKey}
              onSelectKey={(val) => {
                setSelectedKey(val);
                setSubmitError(null);
              }}
              selectedItem={selectedItem}
              selectedPendingCount={selectedPendingCount}
              isTrackerLoading={isTrackerLoading && !hasFetchedTracker}
              dateValue={dateValue}
              timeValue={timeValue}
              onDateChange={(val) => {
                setDateValue(val);
                setNowMs(Date.now());
                setSubmitError(null);
              }}
              onTimeChange={(val) => {
                setTimeValue(val);
                setNowMs(Date.now());
                setSubmitError(null);
              }}
              messageValue={messageValue}
              onMessageChange={(val) => {
                setMessageValue(val);
                setSubmitError(null);
              }}
              validationError={effectiveValidationError}
              submitError={submitError}
              isSubmitting={isSubmitting}
              canSubmit={canSubmit}
              isPermissionDenied={isPermissionDenied}
              onSubmit={handleCreateReminder}
            />
          </div>

          <div className="flex flex-col">
            <ReminderListCard
              reminders={filteredReminders}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              mediaFilter={listMediaFilter}
              onChangeMediaFilter={setListMediaFilter}
              isLoading={isLoadingList}
              fetchError={fetchError}
              actionError={actionError}
              confirmDeleteId={confirmDeleteId}
              deletingId={deletingId}
              nowMs={nowMs}
              onRetry={() => setReloadNonce((n) => n + 1)}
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
