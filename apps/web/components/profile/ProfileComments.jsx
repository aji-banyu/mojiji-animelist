"use client";

/**
 * ProfileComments — Panel tab Komentar pada halaman Profil.
 * Saat ini belum terhubung ke API komentar sehingga menampilkan status kosong.
 */
export default function ProfileComments() {
  return (
    <div className="rounded-lg border border-border bg-surface p-8 text-center shadow-xs">
      <p className="text-sm text-text-2">Belum ada komentar.</p>
    </div>
  );
}
