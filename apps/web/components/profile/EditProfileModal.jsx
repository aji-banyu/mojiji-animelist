"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Camera, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fileToCompressedDataUrl } from "@/lib/profileImage";
import useProfileStore from "@/store/profileStore";

const MAX_NAME_LENGTH = 50;
const MAX_BIO_LENGTH = 70;

/**
 * EditProfileModal — Modal untuk mengubah banner, nama tampilan (lokal),
 * bio, serta melihat username.
 */
export default function EditProfileModal({ open, onClose, user }) {
  const displayName = useProfileStore((s) => s.displayName);
  const bio = useProfileStore((s) => s.bio);
  const bannerUrl = useProfileStore((s) => s.bannerUrl);
  const setDisplayName = useProfileStore((s) => s.setDisplayName);
  const setBio = useProfileStore((s) => s.setBio);
  const setBannerUrl = useProfileStore((s) => s.setBannerUrl);

  const bannerInputRef = useRef(null);
  const [bannerLoading, setBannerLoading] = useState(false);

  const [localDisplayName, setLocalDisplayName] = useState(() =>
    (displayName || "").slice(0, MAX_NAME_LENGTH)
  );
  const [localUsername, setLocalUsername] = useState(user?.username || "");
  const [localBio, setLocalBio] = useState(() =>
    (bio || "").slice(0, MAX_BIO_LENGTH)
  );
  const [localBannerUrl, setLocalBannerUrl] = useState(() => bannerUrl || "");

  useEffect(() => {
    if (open) {
      setLocalDisplayName((displayName || "").slice(0, MAX_NAME_LENGTH));
      setLocalUsername(user?.username || "");
      setLocalBio((bio || "").slice(0, MAX_BIO_LENGTH));
      setLocalBannerUrl(bannerUrl || "");
    }
  }, [open, user, displayName, bio, bannerUrl]);

  // Tutup saat tekan Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const handleBannerFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerLoading(true);
    try {
      const compressed = await fileToCompressedDataUrl(file, 1200);
      setLocalBannerUrl(compressed);
    } catch {
      // Abaikan jika gagal membaca gambar
    } finally {
      setBannerLoading(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  };

  const handleSave = (e) => {
    e?.preventDefault();
    setDisplayName(localDisplayName.trim().slice(0, MAX_NAME_LENGTH));
    setBio(localBio.trim().slice(0, MAX_BIO_LENGTH));
    setBannerUrl(localBannerUrl);
    // Username belum bisa diubah di backend; nama, bio, & banner disimpan di localStorage
    onClose();
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-[330px] sm:max-w-md animate-in fade-in zoom-in-95 duration-200">
        {/* Tombol close ✕ polos di luar box pop-up */}
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-9 right-0 sm:top-0 sm:-right-10 z-10 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center text-white hover:opacity-75 transition-opacity cursor-pointer"
          aria-label="Tutup"
        >
          <X size={18} strokeWidth={2.5} className="sm:h-5 sm:w-5" />
        </button>

        <div className="w-full max-h-[82vh] overflow-y-auto rounded-lg border border-border bg-surface p-4 sm:p-6 shadow-2xl">
          <div className="mb-3 sm:mb-5">
            <h2
              id="edit-profile-modal-title"
              className="text-base sm:text-lg font-bold text-text font-heading tracking-tight"
            >
              Edit Profil
            </h2>
          </div>

          <form onSubmit={handleSave}>
            <div className="space-y-3 sm:space-y-4">
              {/* Banner Profil */}
              <div>
                <span className="block text-[11px] sm:text-xs font-semibold text-text-2 mb-1 sm:mb-1.5">
                  Banner Profil
                </span>
                <div className="relative h-20 sm:h-28 w-full overflow-hidden rounded-md border border-border bg-gradient-to-br from-secondary via-accent/60 to-primary/40">
                  {localBannerUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={localBannerUrl}
                      alt="Pratinjau banner profil"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

                  <div className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bannerInputRef.current?.click()}
                      disabled={bannerLoading}
                      aria-label="Ubah banner profil"
                      title="Ubah banner profil"
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface/90 text-text shadow-sm backdrop-blur-sm hover:bg-surface-2 transition-colors cursor-pointer disabled:opacity-50 ${
                        bannerLoading ? "animate-pulse" : ""
                      }`}
                    >
                      <Camera size={13} />
                    </button>

                    {localBannerUrl && (
                      <button
                        type="button"
                        onClick={() => setLocalBannerUrl("")}
                        aria-label="Hapus banner profil"
                        title="Hapus banner profil"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface/90 text-text-2 shadow-sm backdrop-blur-sm hover:bg-surface-2 hover:text-text transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerFileChange}
                />
              </div>
              <div>
                <label
                  htmlFor="edit-profile-display-name"
                  className="block text-[11px] sm:text-xs font-semibold text-text-2 mb-1 sm:mb-1.5"
                >
                  Nama
                </label>
                <input
                  id="edit-profile-display-name"
                  type="text"
                  value={localDisplayName}
                  onChange={(e) =>
                    setLocalDisplayName(e.target.value.slice(0, MAX_NAME_LENGTH))
                  }
                  placeholder="Masukkan nama tampilan Anda..."
                  maxLength={MAX_NAME_LENGTH}
                  className="w-full h-9 sm:h-10 rounded-md border border-border bg-bg px-2.5 sm:px-3 text-xs sm:text-sm text-text placeholder:text-text-3 outline-none focus:border-primary transition-colors"
                />
                <p
                  className={`mt-0.5 text-right text-[10px] sm:text-[11px] tabular-nums ${
                    localDisplayName.length >= MAX_NAME_LENGTH
                      ? "font-medium text-destructive"
                      : "text-text-3"
                  }`}
                >
                  {localDisplayName.length}/{MAX_NAME_LENGTH}
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-profile-username"
                  className="block text-[11px] sm:text-xs font-semibold text-text-2 mb-1 sm:mb-1.5"
                >
                  Username
                </label>
                <input
                  id="edit-profile-username"
                  type="text"
                  value={localUsername}
                  disabled
                  className="w-full h-9 sm:h-10 rounded-md border border-border bg-surface-2/50 px-2.5 sm:px-3 text-xs sm:text-sm text-text-3 cursor-not-allowed"
                />
                <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-text-3">
                  Username belum dapat diubah saat ini.
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-profile-bio"
                  className="block text-[11px] sm:text-xs font-semibold text-text-2 mb-1 sm:mb-1.5"
                >
                  Bio
                </label>
                <textarea
                  id="edit-profile-bio"
                  value={localBio}
                  onChange={(e) =>
                    setLocalBio(e.target.value.slice(0, MAX_BIO_LENGTH))
                  }
                  placeholder="Tulis bio singkat tentang diri Anda..."
                  maxLength={MAX_BIO_LENGTH}
                  rows={2}
                  className="w-full sm:min-h-[76px] rounded-md border border-border bg-bg px-2.5 sm:px-3 py-2 text-xs sm:text-sm text-text placeholder:text-text-3 outline-none focus:border-primary resize-none transition-colors"
                />
                <p
                  className={`mt-0.5 text-right text-[10px] sm:text-[11px] tabular-nums ${
                    localBio.length >= MAX_BIO_LENGTH
                      ? "font-medium text-destructive"
                      : "text-text-3"
                  }`}
                >
                  {localBio.length}/{MAX_BIO_LENGTH}
                </p>
              </div>
            </div>

            <div className="mt-4 sm:mt-5 flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                size="none"
                onClick={onClose}
                className="h-8 sm:h-9 px-3 sm:px-3.5 text-[11px] sm:text-xs font-semibold rounded-md"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="none"
                className="h-8 sm:h-9 px-3.5 sm:px-4 text-[11px] sm:text-xs font-semibold rounded-md"
              >
                Simpan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}
