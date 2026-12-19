"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { AlertCircle, CheckCircle2, RefreshCw, X } from "lucide-react";
import AuthGuard from "@/components/AuthGuard";
import useAuthStore from "@/store/authStore";
import useTrackerStore from "@/store/trackerStore";
import {
  clearTrackerActivitiesApi,
  deleteCommentApi,
  getMyCommentsApi,
  getTrackerActivitiesApi,
} from "@/lib/api";
import { extractApiErrorMessage, isCanceledRequest } from "@/lib/apiError";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileTabs, { PROFILE_TABS } from "@/components/profile/ProfileTabs";
import ProfileStats from "@/components/profile/ProfileStats";
import RecentStatus from "@/components/profile/RecentStatus";
import RecentActivity from "@/components/profile/RecentActivity";
import ProfileHistory from "@/components/profile/ProfileHistory";
import ProfileComments from "@/components/profile/ProfileComments";

const EditProfileModal = dynamic(
  () => import("@/components/profile/EditProfileModal"),
  { ssr: false }
);

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const checkSession = useAuthStore((s) => s.checkSession);

  const trackerItems = useTrackerStore((s) => s.items);
  const trackerHasFetched = useTrackerStore((s) => s.hasFetched);
  const trackerIsLoading = useTrackerStore((s) => s.isLoading);
  const trackerError = useTrackerStore((s) => s.error);
  const fetchTrackerList = useTrackerStore((s) => s.fetchTrackerList);

  const [activeTab, setActiveTab] = useState("overview");
  const [slideDirection, setSlideDirection] = useState("right");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState(null);

  const [trackerActivities, setTrackerActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState(null);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sinkronkan profil akun lengkap (displayName, bio, avatarUrl, bannerUrl, createdAt) dari backend
  useEffect(() => {
    if (!user?.id) return;
    checkSession({ force: true }).catch(() => { });
  }, [user?.id, checkSession]);

  // Ambil koleksi tracker dari backend
  useEffect(() => {
    if (!user?.id) return;
    fetchTrackerList().catch(() => { });
  }, [user?.id, fetchTrackerList]);

  const loadMyComments = useCallback(async (signal = null) => {
    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const res = await getMyCommentsApi({ page: 1, limit: 50 }, signal);
      const list = Array.isArray(res?.data?.comments) ? res.data.comments : [];
      setComments(list);
    } catch (err) {
      if (isCanceledRequest(err)) return;
      setCommentsError(
        extractApiErrorMessage(err, "Gagal memuat riwayat komentar Anda.")
      );
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  const loadTrackerActivities = useCallback(async (signal = null) => {
    setActivitiesLoading(true);
    setActivitiesError(null);
    try {
      const res = await getTrackerActivitiesApi(
        { page: 1, limit: 100, order: "desc" },
        signal
      );
      const list = Array.isArray(res?.data?.activities)
        ? res.data.activities
        : [];
      setTrackerActivities(list);
    } catch (err) {
      if (isCanceledRequest(err)) return;
      setActivitiesError(
        extractApiErrorMessage(err, "Gagal memuat log aktivitas tracking.")
      );
    } finally {
      setActivitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return undefined;
    const controller = new AbortController();
    loadMyComments(controller.signal);
    loadTrackerActivities(controller.signal);
    return () => controller.abort();
  }, [user?.id, loadMyComments, loadTrackerActivities]);

  const handleRetryTracker = useCallback(() => {
    fetchTrackerList({ force: true }).catch(() => { });
  }, [fetchTrackerList]);

  const handleRetryActivity = useCallback(() => {
    loadTrackerActivities();
    loadMyComments();
  }, [loadTrackerActivities, loadMyComments]);

  const handleDeleteComment = useCallback(async (commentId) => {
    try {
      await deleteCommentApi(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setToast({
        type: "success",
        message: "Komentar berhasil dihapus.",
      });
    } catch (err) {
      setToast({
        type: "error",
        message: extractApiErrorMessage(err, "Gagal menghapus komentar."),
      });
      throw err;
    }
  }, []);

  const handleClearTrackingActivities = useCallback(async () => {
    try {
      await clearTrackerActivitiesApi();
      setTrackerActivities([]);
      setToast({
        type: "success",
        message: "Log aktivitas tracking berhasil dibersihkan.",
      });
    } catch (err) {
      setToast({
        type: "error",
        message: extractApiErrorMessage(
          err,
          "Gagal membersihkan log aktivitas tracking."
        ),
      });
      throw err;
    }
  }, []);

  const handleProfileSaved = useCallback(() => {
    setToast({
      type: "success",
      message: "Profil berhasil diperbarui.",
    });
  }, []);

  const handleEditProfile = useCallback(() => {
    setEditModalOpen(true);
  }, []);

  const handleChangeTab = useCallback(
    (nextTab) => {
      if (nextTab === activeTab) return;
      const prevIdx = PROFILE_TABS.findIndex((t) => t.id === activeTab);
      const nextIdx = PROFILE_TABS.findIndex((t) => t.id === nextTab);
      setSlideDirection(nextIdx >= prevIdx ? "right" : "left");
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  const showTrackerLoading =
    trackerIsLoading || (!trackerHasFetched && !trackerError);

  const tabCounts = useMemo(
    () => ({
      history:
        (trackerActivities.length > 0
          ? trackerActivities.length
          : trackerItems.length) + comments.length,
      comments: comments.length,
    }),
    [trackerItems.length, trackerActivities.length, comments.length]
  );

  return (
    <AuthGuard>
      <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg pb-24 md:pb-20">
        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-2.5 rounded-xl border bg-surface pl-4 pr-2 py-2 text-xs font-semibold text-text shadow-md sm:text-sm ${toast.type === "success"
              ? "border-success-border"
              : "border-destructive/40"
              }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={16} className="text-success shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle
                size={16}
                className="text-destructive dark:text-st-drop-muted shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-0.5 flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg text-text-2 hover:bg-surface-2 hover:text-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              aria-label="Tutup notifikasi"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Header Full-Width: Banner + Avatar Overlap + Info */}
        <ProfileHeader user={user} onEditProfile={handleEditProfile} />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Navigasi Tab */}
          <ProfileTabs
            activeTab={activeTab}
            onChangeTab={handleChangeTab}
            counts={tabCounts}
          />

          {/* Banner Error Tracker jika gagal mengambil koleksi */}
          {trackerError && activeTab === "overview" && (
            <div
              role="alert"
              className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-surface p-4 text-xs sm:text-sm text-text"
            >
              <div className="flex items-center gap-3">
                <AlertCircle
                  size={18}
                  className="text-destructive dark:text-st-drop-muted shrink-0"
                  aria-hidden="true"
                />
                <span className="font-medium leading-relaxed">{trackerError}</span>
              </div>
              <button
                type="button"
                onClick={handleRetryTracker}
                className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive-hover px-4 py-2 text-xs font-bold text-primary-foreground transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {/* Konten Tab */}
          <div className="mt-4 sm:mt-6 min-h-[360px] sm:min-h-[420px] overflow-x-hidden">
            <div
              key={activeTab}
              id={`profile-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`profile-tab-${activeTab}`}
              className={
                slideDirection === "left"
                  ? "animate-profile-slide-left"
                  : "animate-profile-slide-right"
              }
            >
              {activeTab === "overview" && (
                <div className="space-y-5">
                  <ProfileStats
                    trackerItems={trackerItems}
                    isLoading={showTrackerLoading}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px] gap-4 sm:gap-5 items-start">
                    <div className="order-2 md:order-1 min-w-0">
                      <RecentStatus
                        trackerItems={trackerItems}
                        isLoading={showTrackerLoading}
                      />
                    </div>
                    <div className="order-1 md:order-2 min-w-0">
                      <RecentActivity
                        trackerItems={trackerItems}
                        isLoading={showTrackerLoading}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "history" && (
                <ProfileHistory
                  trackerItems={trackerItems}
                  trackerActivities={trackerActivities}
                  comments={comments}
                  isLoading={
                    (activitiesLoading && trackerActivities.length === 0) ||
                    (commentsLoading && comments.length === 0)
                  }
                  error={
                    trackerActivities.length === 0 && comments.length === 0
                      ? activitiesError || commentsError
                      : null
                  }
                  onRetry={handleRetryActivity}
                  onClearTrackingActivities={handleClearTrackingActivities}
                />
              )}

              {activeTab === "comments" && (
                <ProfileComments
                  comments={comments}
                  trackerItems={trackerItems}
                  isLoading={commentsLoading && comments.length === 0}
                  error={comments.length === 0 ? commentsError : null}
                  onRetry={() => loadMyComments()}
                  onDeleteComment={handleDeleteComment}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Edit Profil (Dimuat hanya saat dibuka) */}
      {editModalOpen && (
        <EditProfileModal
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          user={user}
          onSaved={handleProfileSaved}
        />
      )}
    </AuthGuard>
  );
}
