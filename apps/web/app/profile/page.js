"use client";

import { useEffect, useState, useCallback } from "react";
import AuthGuard from "@/components/AuthGuard";
import useAuthStore from "@/store/authStore";
import useTrackerStore from "@/store/trackerStore";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileTabs, { PROFILE_TABS } from "@/components/profile/ProfileTabs";
import ProfileStats from "@/components/profile/ProfileStats";
import RecentStatus from "@/components/profile/RecentStatus";
import RecentActivity from "@/components/profile/RecentActivity";
import ProfileMediaList from "@/components/profile/ProfileMediaList";
import ProfileHistory from "@/components/profile/ProfileHistory";
import ProfileComments from "@/components/profile/ProfileComments";
import EditProfileModal from "@/components/profile/EditProfileModal";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const trackerItems = useTrackerStore((s) => s.items);
  const fetchTrackerList = useTrackerStore((s) => s.fetchTrackerList);

  const [activeTab, setActiveTab] = useState("overview");
  const [slideDirection, setSlideDirection] = useState("right");
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Fetch tracker data saat halaman profil dimuat
  useEffect(() => {
    fetchTrackerList().catch(() => {});
  }, [fetchTrackerList]);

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

  return (
    <AuthGuard>
      <div className="flex-1 min-h-[calc(100dvh-4rem)] bg-bg pb-24 md:pb-20">
        {/* Header Full-Width: Banner + Avatar Overlap + Info */}
        <ProfileHeader user={user} onEditProfile={handleEditProfile} />

        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          {/* Navigasi Tab */}
          <ProfileTabs activeTab={activeTab} onChangeTab={handleChangeTab} />

          {/* Konten Tab dengan Animasi Pergeseran Halus */}
          <div className="mt-4 sm:mt-6 min-h-[360px] sm:min-h-[420px] overflow-x-hidden">
            <div
              key={activeTab}
              className={
                slideDirection === "left"
                  ? "animate-profile-slide-left"
                  : "animate-profile-slide-right"
              }
            >
              {activeTab === "overview" && (
                <div className="space-y-5">
                  {/* Statistik Ringkasan 5 Kartu */}
                  <ProfileStats trackerItems={trackerItems} />

                  {/* Mobile: Koleksi Status di atas Sedang Ditonton & Dibaca; Desktop (md+): Sedang Ditonton & Dibaca di Kiri + Koleksi Status di Kanan */}
                  <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-4 sm:gap-5 items-start">
                    <div className="order-2 md:order-1 min-w-0">
                      <RecentStatus trackerItems={trackerItems} />
                    </div>
                    <div className="order-1 md:order-2 min-w-0">
                      <RecentActivity trackerItems={trackerItems} />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "collection" && (
                <ProfileMediaList trackerItems={trackerItems} />
              )}

              {activeTab === "history" && (
                <ProfileHistory trackerItems={trackerItems} />
              )}

              {activeTab === "comments" && <ProfileComments />}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Edit Profil */}
      <EditProfileModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        user={user}
      />
    </AuthGuard>
  );
}
