"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Check,
  Crop,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ProfileBannerArt from "@/components/profile/ProfileBannerArt";

const AvatarCropper = dynamic(
  () => import("@/components/profile/AvatarCropper"),
  { ssr: false }
);
import { extractApiErrorMessage } from "@/lib/apiError";
import {
  PROFILE_BANNER_PRESETS,
  compressImageFileToBlob,
  getUserInitials,
  isPresetBanner,
  normalizeBannerPresetId,
  resolveProfileMediaUrl,
} from "@/lib/profilePresets";
import useAuthStore from "@/store/authStore";
import { cn } from "@/lib/utils";

const MAX_NAME_LENGTH = 50;
const MAX_BIO_LENGTH = 160;

/**
 * EditProfileModal - Modal pembaruan profil terintegrasi penuh ke backend.
 * Mendukung unggah berkas gambar lokal (JPEG/PNG/WebP) langsung ke server (/api/users/me/media)
 * serta 5 preset banner grafis bergaya anime/manga tanpa menyimpan gambar di localStorage.
 */
export default function EditProfileModal({ open, onClose, user, onSaved }) {
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const uploadProfileMedia = useAuthStore((s) => s.uploadProfileMedia);

  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");

  // State foto profil (bisa dari server atau berkas lokal staged sebelum Simpan)
  const [existingAvatarUrl, setExistingAvatarUrl] = useState("");
  const [pendingAvatarBlob, setPendingAvatarBlob] = useState(null);
  const [pendingAvatarPreview, setPendingAvatarPreview] = useState("");
  const [removeAvatar, setRemoveAvatar] = useState(false);

  // State crop foto profil (aktif saat memilih berkas lokal atau menekan Atur Crop)
  const [cropSourceUrl, setCropSourceUrl] = useState("");
  const [cropSourceMime, setCropSourceMime] = useState("image/jpeg");
  const [isCroppingAvatar, setIsCroppingAvatar] = useState(false);

  // State banner profil ("preset" atau "upload")
  const [bannerMode, setBannerMode] = useState("preset");
  const [bannerPresetId, setBannerPresetId] = useState("preset:seigaiha");
  const [existingBannerUrl, setExistingBannerUrl] = useState("");
  const [pendingBannerBlob, setPendingBannerBlob] = useState(null);
  const [pendingBannerPreview, setPendingBannerPreview] = useState("");

  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Bersihkan Object URL sementara agar tidak bocor di memori browser
  useEffect(() => {
    return () => {
      if (pendingAvatarPreview) URL.revokeObjectURL(pendingAvatarPreview);
    };
  }, [pendingAvatarPreview]);

  useEffect(() => {
    return () => {
      if (pendingBannerPreview) URL.revokeObjectURL(pendingBannerPreview);
    };
  }, [pendingBannerPreview]);

  useEffect(() => {
    return () => {
      if (cropSourceUrl) URL.revokeObjectURL(cropSourceUrl);
    };
  }, [cropSourceUrl]);

  useEffect(() => {
    if (!open) return;
    setDisplayName((user?.displayName || "").slice(0, MAX_NAME_LENGTH));
    setBio((user?.bio || "").slice(0, MAX_BIO_LENGTH));

    setExistingAvatarUrl(user?.avatarUrl || "");
    setPendingAvatarBlob(null);
    setPendingAvatarPreview("");
    setRemoveAvatar(false);
    setCropSourceUrl("");
    setCropSourceMime("image/jpeg");
    setIsCroppingAvatar(false);

    const currentBanner = user?.bannerUrl || "";
    if (currentBanner && !isPresetBanner(currentBanner)) {
      setBannerMode("upload");
      setExistingBannerUrl(currentBanner);
      setBannerPresetId("preset:seigaiha");
    } else {
      setBannerMode("preset");
      setExistingBannerUrl("");
      setBannerPresetId(normalizeBannerPresetId(currentBanner));
    }
    setPendingBannerBlob(null);
    setPendingBannerPreview("");
    setErrorMsg("");
  }, [open, user]);

  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (e.key !== "Escape" || isSaving) return;
      if (isCroppingAvatar) {
        setIsCroppingAvatar(false);
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, isSaving, isCroppingAvatar, onClose]);

  const handleAvatarFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg("Format foto profil harus JPEG, PNG, atau WebP.");
      return;
    }

    setErrorMsg("");
    const rawUrl = URL.createObjectURL(file);
    setCropSourceUrl(rawUrl);
    setCropSourceMime(file.type);
    setIsCroppingAvatar(true);
  };

  const handleApplyAvatarCrop = (croppedBlob) => {
    const previewUrl = URL.createObjectURL(croppedBlob);
    setPendingAvatarBlob(croppedBlob);
    setPendingAvatarPreview(previewUrl);
    setRemoveAvatar(false);
    setIsCroppingAvatar(false);
    setErrorMsg("");
  };

  const handleBannerFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (bannerInputRef.current) bannerInputRef.current.value = "";
    if (!file) return;

    setErrorMsg("");
    setIsProcessingFile(true);
    try {
      const blob = await compressImageFileToBlob(file, {
        maxWidth: 1400,
        maxHeight: 520,
        quality: 0.84,
      });
      const previewUrl = URL.createObjectURL(blob);
      setBannerMode("upload");
      setPendingBannerBlob(blob);
      setPendingBannerPreview(previewUrl);
    } catch (err) {
      setErrorMsg(err?.message || "Gagal memproses gambar banner.");
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setErrorMsg("");
    setIsSaving(true);

    try {
      let finalAvatarUrl = removeAvatar ? null : existingAvatarUrl || null;
      let finalBannerUrl =
        bannerMode === "preset" ? bannerPresetId : existingBannerUrl || bannerPresetId;

      // 1. Unggah berkas lokal ke server terlebih dahulu jika ada yang dipilih
      if (pendingAvatarBlob) {
        const uploadedAvatar = await uploadProfileMedia(pendingAvatarBlob, "avatar");
        if (uploadedAvatar?.url) {
          finalAvatarUrl = uploadedAvatar.url;
        }
      }

      if (bannerMode === "upload" && pendingBannerBlob) {
        const uploadedBanner = await uploadProfileMedia(pendingBannerBlob, "banner");
        if (uploadedBanner?.url) {
          finalBannerUrl = uploadedBanner.url;
        }
      }

      // 2. Simpan metadata profil (nama tampilan, bio, preset/penghapusan gambar) ke PATCH /api/users/me
      const updated = await updateProfile({
        displayName: displayName.trim().slice(0, MAX_NAME_LENGTH) || null,
        bio: bio.trim().slice(0, MAX_BIO_LENGTH) || null,
        avatarUrl: finalAvatarUrl,
        bannerUrl: finalBannerUrl,
      });

      if (onSaved) onSaved(updated);
      onClose();
    } catch (err) {
      setErrorMsg(
        extractApiErrorMessage(
          err,
          "Gagal menyimpan perubahan profil. Coba lagi beberapa saat."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (!open || typeof document === "undefined") return null;

  const activeAvatarPreview = removeAvatar
    ? ""
    : pendingAvatarPreview || resolveProfileMediaUrl(existingAvatarUrl);

  const activeBannerPreview =
    bannerMode === "upload"
      ? pendingBannerPreview || resolveProfileMediaUrl(existingBannerUrl)
      : "";

  const previewInitials = getUserInitials(displayName, user?.username);
  const busy = isSaving || isProcessingFile;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-lg animate-in fade-in zoom-in-95 duration-200">
        <div className="w-full max-h-[88dvh] overflow-y-auto rounded-xl border border-border bg-surface shadow-xl">
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2
                id="edit-profile-modal-title"
                className="text-base sm:text-lg font-bold text-text font-heading tracking-tight"
              >
                Edit Profil
              </h2>
              <p className="mt-0.5 text-xs text-text-2">
                Foto dan banner tersimpan di akun Anda dan tampil di seluruh perangkat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => !busy && onClose()}
              disabled={busy}
              className="flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-2 hover:bg-surface-2-hover hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring cursor-pointer disabled:opacity-40"
              aria-label="Tutup dialog edit profil"
            >
              <X size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 sm:p-6">
            {isCroppingAvatar && cropSourceUrl ? (
              <AvatarCropper
                imageSrc={cropSourceUrl}
                sourceMime={cropSourceMime}
                onCancel={() => setIsCroppingAvatar(false)}
                onApply={handleApplyAvatarCrop}
              />
            ) : (
              <>
                {errorMsg && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/35 bg-st-drop-soft px-3 py-2.5 text-xs font-medium text-st-drop-soft-text"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                  {/* Pratinjau Banner */}
                  <div className="relative h-24 sm:h-28 w-full overflow-hidden rounded-lg border border-border bg-surface-2">
                    {activeBannerPreview ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={activeBannerPreview}
                        alt="Pratinjau banner profil"
                        width={600}
                        height={160}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ProfileBannerArt presetId={bannerPresetId} compact />
                    )}
                  </div>

                  {bannerMode === "preset" ? (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {PROFILE_BANNER_PRESETS.map((preset) => {
                        const selected = bannerPresetId === preset.id;
                        return (
                          <button
                            type="button"
                            onClick={() => setBannerMode("preset")}
                            className={cn(
                              "min-h-[40px] sm:min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring",
                              bannerMode === "preset"
                                ? "bg-primary text-primary-foreground"
                                : "text-text-2 hover:text-text"
                            )}
                          >
                            Preset Grafis
                          </button>
                          <button
                            type="button"
                            onClick={() => setBannerMode("upload")}
                            className={cn(
                              "min-h-[40px] sm:min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring",
                              bannerMode === "upload"
                                ? "bg-primary text-primary-foreground"
                                : "text-text-2 hover:text-text"
                            )}
                          >
                            Unggah Gambar
                          </button>
                        </div>
                      </div>

                      {/* Pratinjau Banner */}
                      <div className="relative h-24 sm:h-28 w-full overflow-hidden rounded-lg border border-border bg-surface-2">
                        {activeBannerPreview ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={activeBannerPreview}
                            alt="Pratinjau banner profil"
                            width={600}
                            height={160}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ProfileBannerArt presetId={bannerPresetId} compact />
                        )}
                      </div>

                      {bannerMode === "preset" ? (
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                          {PROFILE_BANNER_PRESETS.map((preset) => {
                            const selected = bannerPresetId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setBannerPresetId(preset.id)}
                                aria-pressed={selected}
                                aria-label={`Pilih preset banner ${preset.label} (${preset.subtitle})`}
                                className={cn(
                                  "group flex flex-col overflow-hidden rounded-lg border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring",
                                  selected
                                    ? "border-primary ring-2 ring-primary/45"
                                    : "border-border hover:border-border-hover"
                                )}
                                title={`${preset.label} (${preset.subtitle})`}
                              >
                                <div className="relative h-11 w-full overflow-hidden">
                                  <ProfileBannerArt presetId={preset.id} compact />
                                  {selected && (
                                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
                                      <Check size={10} strokeWidth={3} aria-hidden="true" />
                                    </span>
                                  )}
                                </div>
                                <span className="truncate bg-surface-2 px-1.5 py-1.5 text-center text-[11px] sm:text-[10px] font-semibold text-text">
                                  {preset.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => bannerInputRef.current?.click()}
                            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-lg border border-primary/25 bg-primary-soft hover:bg-primary hover:text-primary-foreground px-3.5 py-2 text-xs font-semibold text-primary-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                          >
                            <Upload size={14} aria-hidden="true" />
                            <span>
                              {pendingBannerBlob || existingBannerUrl
                                ? "Ganti File Banner"
                                : "Pilih File Banner"}
                            </span>
                          </button>
                          {(pendingBannerBlob || existingBannerUrl) && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setPendingBannerBlob(null);
                                setPendingBannerPreview("");
                                setExistingBannerUrl("");
                                setBannerMode("preset");
                              }}
                              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-destructive/30 bg-surface px-3 py-2 text-xs font-semibold text-destructive dark:text-st-drop-muted hover:bg-st-drop-soft transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              <span>Pakai Preset</span>
                            </button>
                          )}
                          <span className="text-[11px] text-text-3">
                            JPEG, PNG, WebP (maks 2 MB)
                          </span>
                          <input
                            ref={bannerInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={handleBannerFileSelect}
                          />
                        </div>
                      )}
                    </div>

                    {/* Foto Profil (Unggah File Lokal ke Server) */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-text-2">
                        Foto Profil
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-14 shrink-0 rounded-full border border-border bg-surface-2 overflow-hidden flex items-center justify-center select-none">
                          {activeAvatarPreview ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={activeAvatarPreview}
                              alt="Pratinjau foto profil"
                              width={56}
                              height={56}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-black text-primary-text font-heading">
                              {previewInitials}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => avatarInputRef.current?.click()}
                            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-soft hover:bg-primary hover:text-primary-foreground px-3.5 py-2 text-xs font-semibold text-primary-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                          >
                            <ImagePlus size={14} aria-hidden="true" />
                            <span>
                              {activeAvatarPreview ? "Ganti Foto" : "Unggah Foto"}
                            </span>
                          </button>

                          {cropSourceUrl && pendingAvatarBlob && !removeAvatar && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setIsCroppingAvatar(true)}
                              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-surface-2 hover:bg-surface-2-hover px-3 py-2 text-xs font-semibold text-text-2 hover:text-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                            >
                              <Crop size={13} aria-hidden="true" />
                              <span>Atur Crop</span>
                            </button>
                          )}

                          {activeAvatarPreview && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setPendingAvatarBlob(null);
                                setPendingAvatarPreview("");
                                setCropSourceUrl("");
                                setRemoveAvatar(true);
                              }}
                              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-destructive/30 bg-surface px-3 py-2 text-xs font-semibold text-destructive dark:text-st-drop-muted hover:bg-st-drop-soft transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>

                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={handleAvatarFileSelect}
                        />
                      </div>
                    </div>

                    {/* Nama Tampilan */}
                    <div>
                      <label
                        htmlFor="edit-profile-display-name"
                        className="block text-xs font-semibold text-text-2 mb-1.5"
                      >
                        Nama Tampilan
                      </label>
                      <input
                        id="edit-profile-display-name"
                        type="text"
                        value={displayName}
                        onChange={(e) =>
                          setDisplayName(e.target.value.slice(0, MAX_NAME_LENGTH))
                        }
                        placeholder="Nama tampilan"
                        maxLength={MAX_NAME_LENGTH}
                        className="w-full h-11 sm:h-10 rounded-lg border border-border bg-bg px-3 text-sm text-text placeholder:text-text-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary transition-colors"
                      />
                      <p
                        className={cn(
                          "mt-1 text-right text-[11px] tabular-nums",
                          displayName.length >= MAX_NAME_LENGTH
                            ? "font-semibold text-destructive dark:text-st-drop-muted"
                            : "text-text-3"
                        )}
                      >
                        {displayName.length}/{MAX_NAME_LENGTH}
                      </p>
                    </div>

                {/* Foto Profil (Unggah File Lokal ke Server) */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-text-2">
                    Foto Profil
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 rounded-full border border-border bg-surface-2 overflow-hidden flex items-center justify-center select-none">
                      {activeAvatarPreview ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={activeAvatarPreview}
                          alt="Pratinjau foto profil"
                          width={56}
                          height={56}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-black text-primary-text font-heading">
                          {previewInitials}
                        </span>
                      )}
                    </div>

                    {/* Bio */}
                    <div>
                      <label
                        htmlFor="edit-profile-bio"
                        className="block text-xs font-semibold text-text-2 mb-1.5"
                      >
                        Bio
                      </label>
                      <textarea
                        id="edit-profile-bio"
                        value={bio}
                        onChange={(e) => setBio(e.target.value.slice(0, MAX_BIO_LENGTH))}
                        placeholder="Tulis bio singkat tentang anime atau manga favorit"
                        maxLength={MAX_BIO_LENGTH}
                        rows={3}
                        className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring focus:border-primary resize-none transition-colors"
                      />
                      <p
                        className={cn(
                          "mt-1 text-right text-[11px] tabular-nums",
                          bio.length >= MAX_BIO_LENGTH
                            ? "font-semibold text-destructive dark:text-st-drop-muted"
                            : "text-text-3"
                        )}
                      >
                        {bio.length}/{MAX_BIO_LENGTH}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex gap-2.5 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="none"
                      disabled={busy}
                      onClick={onClose}
                      className="min-h-[44px] sm:min-h-[40px] px-4 text-xs font-semibold rounded-lg"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="none"
                      disabled={busy}
                      className="min-h-[44px] sm:min-h-[40px] px-5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                    >
                      {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                      <span>
                        {isProcessingFile
                          ? "Memproses gambar..."
                          : isSaving
                            ? "Menyimpan..."
                            : "Simpan Perubahan"}
                      </span>
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
