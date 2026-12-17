"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageSquare,
  RefreshCw,
  Trash2,
} from "lucide-react";
import ProfilePagination from "@/components/profile/ProfilePagination";
import { decodeCommentEntities } from "@/lib/profilePresets";

const ITEMS_PER_PAGE = 10;

/**
 * ProfileComments - Panel tab Komentar pada halaman Profil yang terintegrasi penuh
 * dengan GET /api/comments/me dan DELETE /api/comments/:id.
 */
export default function ProfileComments({
  comments = [],
  trackerItems = [],
  isLoading = false,
  error = null,
  onRetry,
  onDeleteComment,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);
  const [commentToDelete, setCommentToDelete] = useState(null);

  // Peta judul dari tracker milik user agar nama anime/manga tampil lebih informatif
  const titleMap = useMemo(() => {
    const map = new Map();
    for (const item of trackerItems) {
      const mType = String(item.media_type || item.mediaType || "anime").toLowerCase();
      const malId = Number(item.mal_id || item.malId);
      if (malId > 0 && item.title) {
        map.set(`${mType}:${malId}`, item.title);
      }
    }
    return map;
  }, [trackerItems]);

  useEffect(() => {
    if (!commentToDelete) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !deletingId) {
        setCommentToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [commentToDelete, deletingId]);

  const totalPages = Math.max(1, Math.ceil(comments.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedComments = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return comments.slice(start, start + ITEMS_PER_PAGE);
  }, [comments, safePage]);

  const handleConfirmDelete = async () => {
    if (!commentToDelete || !onDeleteComment) return;
    setDeletingId(commentToDelete.id);
    try {
      await onDeleteComment(commentToDelete.id);
      setCommentToDelete(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-border bg-surface divide-y divide-border animate-pulse"
      >
        <span className="sr-only">Memuat daftar komentar Anda...</span>
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-40 rounded bg-surface-2" />
              <div className="h-3 w-24 rounded bg-surface-2" />
            </div>
            <div className="h-3.5 w-full rounded bg-surface-2" />
            <div className="h-3.5 w-2/3 rounded bg-surface-2" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-destructive/35 bg-surface p-4 sm:p-5 text-xs sm:text-sm text-text"
      >
        <div className="flex items-center gap-3">
          <AlertCircle
            size={18}
            className="text-destructive dark:text-st-drop-muted shrink-0"
            aria-hidden="true"
          />
          <span className="font-medium leading-relaxed">{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive-hover px-4 py-2 text-xs font-bold text-primary-foreground transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        )}
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface px-6 py-10 text-center">
        <MessageSquare size={22} className="text-primary-text" aria-hidden="true" />
        <div className="max-w-md space-y-1">
          <h3 className="text-sm font-bold text-text">Belum ada komentar</h3>
          <p className="text-xs leading-relaxed text-text-2 sm:text-sm">
            Buka halaman detail anime atau manga untuk menulis komentar atau membalas diskusi pengguna lain.
          </p>
        </div>
        <Link
          href="/explore/"
          className="mt-1 inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center rounded-lg border border-primary/25 bg-primary-soft px-4 py-2 text-xs font-semibold text-primary-text transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
        >
          Jelajahi Katalog
        </Link>
      </div>
    );
  }

  const confirmModal =
    commentToDelete && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-profile-comment-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !deletingId) {
                setCommentToDelete(null);
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-xl space-y-4">
              <div className="space-y-1.5">
                <h3
                  id="delete-profile-comment-title"
                  className="text-base font-bold text-text font-heading"
                >
                  Hapus Komentar?
                </h3>
                <p className="text-xs sm:text-sm text-text-2 leading-relaxed">
                  Komentar akan dihapus permanen dari halaman detail dan profil Anda.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={handleConfirmDelete}
                  className="flex-1 min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-destructive hover:bg-destructive-hover px-4 text-xs sm:text-sm font-bold text-primary-foreground transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  {deletingId && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                  <span>{deletingId ? "Menghapus..." : "Ya, Hapus"}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setCommentToDelete(null)}
                  className="flex-1 min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center rounded-lg border border-border bg-surface-2 hover:bg-surface-2-hover px-4 text-xs sm:text-sm font-semibold text-text transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-2 tabular-nums">
          Total {comments.length.toLocaleString("id-ID")} komentar
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface overflow-hidden divide-y divide-border">
        {paginatedComments.map((comment) => {
          const mediaType = String(
            comment.mediaType || comment.media_type || "anime"
          ).toLowerCase();
          const isAnime = mediaType === "anime";
          const malId = Number(comment.malId || comment.mal_id);
          const resolvedTitle =
            titleMap.get(`${mediaType}:${malId}`) ||
            `${isAnime ? "Anime" : "Manga"} #${malId}`;
          const detailHref = `/detail/?type=${mediaType}&id=${malId}`;
          const decodedText = decodeCommentEntities(comment.content || "");
          const ts = comment.createdAt || comment.created_at;
          const dateLabel = ts
            ? `${new Date(ts).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })} · ${new Date(ts).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : "";

          return (
            <article key={comment.id} className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex flex-wrap items-center gap-2">
                  <span
                    className={
                      isAnime
                        ? "inline-flex items-center rounded-md border border-primary/25 bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-text"
                        : "inline-flex items-center rounded-md border border-st-hold-badge/40 bg-st-hold-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-st-hold-soft-text"
                    }
                  >
                    {mediaType}
                  </span>
                  {(comment.parentId || comment.parent_id) && (
                    <span className="inline-flex items-center rounded-md border border-secondary/30 bg-secondary-soft px-2 py-0.5 text-[10px] font-semibold text-secondary-text">
                      Balasan
                    </span>
                  )}
                  <Link
                    href={detailHref}
                    className="inline-flex items-center gap-1 min-w-0 text-xs sm:text-sm font-bold text-text hover:text-primary-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded"
                  >
                    <span className="truncate">{resolvedTitle}</span>
                    <ExternalLink size={12} className="shrink-0 text-text-3" aria-hidden="true" />
                  </Link>
                </div>

                {onDeleteComment && (
                  <button
                    type="button"
                    onClick={() => setCommentToDelete(comment)}
                    aria-label={`Hapus komentar pada ${resolvedTitle}`}
                    title="Hapus komentar"
                    className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-2 hover:border-destructive/40 hover:bg-st-drop-soft hover:text-destructive dark:hover:text-st-drop-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-sm text-text leading-relaxed whitespace-pre-wrap break-words">
                {decodedText}
              </p>

              {dateLabel && (
                <p className="text-[11px] font-medium text-text-3 tabular-nums">
                  {dateLabel}
                </p>
              )}
            </article>
          );
        })}
      </div>

      <ProfilePagination
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        ariaLabel="Navigasi halaman komentar"
        className="pt-1"
      />

      {confirmModal}
    </div>
  );
}
