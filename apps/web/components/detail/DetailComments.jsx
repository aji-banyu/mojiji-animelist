"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Send,
  User,
  ChevronDown,
  ChevronUp,
  Check,
  ArrowUpDown,
  Trash2,
  AlertCircle,
  RotateCcw,
  Loader2,
  Reply,
  X,
} from "lucide-react";
import useAuthStore from "@/store/authStore";
import { Button } from "@/components/ui/button";
import {
  getCommentsApi,
  getCommentStreamUrl,
  createCommentApi,
  deleteCommentApi,
} from "@/lib/api";
import {
  extractApiErrorMessage,
  isCanceledRequest,
} from "@/lib/apiError";
import {
  getUserInitials,
  resolveProfileMediaUrl,
} from "@/lib/profilePresets";
import { cn } from "@/lib/utils";

const MAX_COMMENT_LENGTH = 500;
const WARN_COMMENT_LENGTH = 450;
const COMMENTS_PAGE_LIMIT = 20;

const INPUT_BOX_CLASS =
  "flex-1 min-w-0 overflow-hidden rounded-xl sm:rounded-2xl border border-border";

const TEXTAREA_BASE_CLASS =
  "w-full resize-none border-0 bg-transparent text-xs sm:text-sm leading-[18px] sm:leading-[22px] text-text placeholder:text-text-3 outline-none focus:outline-none focus:ring-0 custom-scrollbar";

const COMMENT_SORT_OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "oldest", label: "Terlama" },
];

/* ─── Helpers ─────────────────────────────────────────────── */
function decodeCommentEntities(text) {
  if (typeof text !== "string" || !text) return "";
  // Decode HTML entities dari sanitizeContent backend dengan aman;
  // &amp; didecode paling akhir agar tidak terjadi double-unescape.
  return text
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function normalizeComment(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = raw.id ?? raw._id;
  if (!id) return null;

  const rawReplies = Array.isArray(raw.replies) ? raw.replies : [];

  return {
    id: String(id),
    userId: raw.userId ?? raw.user_id ?? null,
    username: raw.username || "Pengguna",
    displayName: raw.displayName ?? raw.display_name ?? null,
    avatarUrl: raw.avatarUrl ?? raw.avatar_url ?? null,
    mediaType: raw.mediaType ?? raw.media_type ?? "",
    malId: Number(raw.malId ?? raw.mal_id) || null,
    parentId: raw.parentId ?? raw.parent_id ?? null,
    content: decodeCommentEntities(raw.content ?? ""),
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.updated_at ?? raw.createdAt ?? raw.created_at ?? "",
    replies: rawReplies.map(normalizeComment).filter(Boolean),
  };
}

function extractErrorMessage(err, fallback) {
  return extractApiErrorMessage(err, fallback, {
    rateLimitFallback:
      "Terlalu banyak komentar dalam waktu singkat. Silakan tunggu 1 menit.",
  });
}

function formatRelativeTime(isoString, nowMs) {
  const createdMs = new Date(isoString).getTime();
  if (Number.isNaN(createdMs)) return "";
  const diff = Math.max(0, nowMs - createdMs);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(createdMs));
}

function formatExactTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function autoResizeTextarea(el, maxHeight) {
  if (!el) return;
  el.style.height = "auto";
  const nextHeight = Math.min(el.scrollHeight, maxHeight);
  el.style.height = `${nextHeight}px`;
  el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
}

/* ─── Avatar (Foto Profil User atau Inisial/Ikon Ringkas) ─── */
function Avatar({ size = "md", avatarUrl = "", label = "", className = "" }) {
  const isSmall = size === "sm";
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedUrl = resolveProfileMediaUrl(avatarUrl);
  const initials = label ? getUserInitials(label, label) : "";

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  return (
    <span
      aria-hidden="true"
      className={`${isSmall ? "h-5 w-5 sm:h-7 sm:w-7" : "h-6 w-6 sm:h-8 sm:w-8"
        } shrink-0 overflow-hidden rounded-full bg-surface-2 border border-border text-text-2 flex items-center justify-center select-none ${className}`}
    >
      {resolvedUrl && !imgFailed ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={resolvedUrl}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span className={isSmall ? "text-[9px] sm:text-[10px] font-bold" : "text-[10px] sm:text-xs font-bold"}>
          {initials}
        </span>
      ) : (
        <User
          size={isSmall ? 11 : 12}
          className={isSmall ? "sm:h-[13px] sm:w-[13px]" : "sm:h-[15px] sm:w-[15px]"}
        />
      )}
    </span>
  );
}

/* ─── Character Counter ──────────────────────────────────── */
function CharacterCounter({ length, max = MAX_COMMENT_LENGTH }) {
  const isAtLimit = length >= max;
  const isNearLimit = !isAtLimit && length >= WARN_COMMENT_LENGTH;

  return (
    <span
      aria-live="polite"
      className={cn(
        "text-[10px] sm:text-[11px] font-mono tabular-nums select-none transition-colors",
        isAtLimit
          ? "text-destructive font-semibold"
          : isNearLimit
            ? "text-amber-600 dark:text-amber-400 font-medium"
            : "text-text-3"
      )}
    >
      {length}/{max}
    </span>
  );
}

/* ─── Loading Skeleton ────────────────────────────────────── */
function CommentSkeletonList() {
  return (
    <div className="p-3 sm:p-6 divide-y divide-border/60" aria-busy="true" aria-label="Memuat komentar">
      {[0, 1, 2].map((idx) => (
        <div key={idx} className="py-3 sm:py-5 first:pt-0 last:pb-0 flex gap-2 sm:gap-3 animate-pulse">
          <div className="h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-full bg-surface-2 border border-border" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-3 sm:h-3.5 w-24 rounded bg-surface-2" />
              <div className="h-2.5 w-16 rounded bg-surface-2" />
            </div>
            <div className="h-3 sm:h-3.5 w-full rounded bg-surface-2" />
            <div className="h-3 sm:h-3.5 w-3/4 rounded bg-surface-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Single Comment Item (Mendukung Balas & Hapus Pemilik) ── */
function CommentItem({
  comment,
  avatarUrl = "",
  displayLabel = "",
  nowMs,
  isOwner,
  isReply = false,
  isAuthenticated,
  redirectPath,
  isConfirmingDelete,
  isDeleting,
  onStartReply,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const authorName = displayLabel || comment.displayName || comment.username;
  return (
    <div className="flex gap-2 sm:gap-3 group">
      <Avatar
        size={isReply ? "sm" : "md"}
        avatarUrl={avatarUrl}
        label={authorName}
        className="mt-0.5 sm:mt-0"
      />

      <div className="flex-1 min-w-0">
        {/* Meta & Aksi Hapus Khusus Pemilik */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-xs sm:text-sm font-bold text-text leading-none">
              {authorName}
            </span>
            <time
              dateTime={comment.createdAt}
              title={formatExactTime(comment.createdAt)}
              className="text-[10px] sm:text-[11px] text-text-3"
            >
              {formatRelativeTime(comment.createdAt, nowMs)}
            </time>
          </div>

          {isOwner && (
            <div className="shrink-0 flex items-center gap-1.5">
              {isConfirmingDelete ? (
                <div className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-0.5">
                  <span className="text-[10px] sm:text-[11px] text-text-2 font-medium px-0.5">
                    Hapus?
                  </span>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onConfirmDelete(comment.id)}
                    className="rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold bg-destructive text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                  >
                    {isDeleting && <Loader2 size={10} className="animate-spin" aria-hidden="true" />}
                    <span>Ya</span>
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={onCancelDelete}
                    className="rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-text-2 hover:text-text hover:bg-surface transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestDelete(comment.id)}
                  aria-label="Hapus komentar"
                  title="Hapus komentar"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-text-3 hover:text-destructive hover:bg-surface-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                >
                  <Trash2 size={12} className="sm:h-[13px] sm:w-[13px]" aria-hidden="true" />
                  <span className="hidden sm:inline text-[11px] font-medium">Hapus</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <p className="mt-1 text-xs sm:text-sm text-text leading-snug sm:leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
          {comment.content}
        </p>

        {/* Baris Aksi Balas */}
        <div className="mt-1.5 flex items-center gap-3">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => onStartReply(comment)}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md px-1.5 py-0.5 -ml-1.5 text-[11px] font-semibold text-text-3 hover:text-primary-text hover:bg-surface-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              <Reply size={12} aria-hidden="true" />
              <span>Balas</span>
            </button>
          ) : (
            <Link
              href={redirectPath}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md px-1.5 py-0.5 -ml-1.5 text-[11px] font-semibold text-text-3 hover:text-primary-text hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
            >
              <Reply size={12} aria-hidden="true" />
              <span>Balas</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────── */
export default function DetailComments({ type, malId }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [comments, setComments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: COMMENTS_PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const [inputValue, setInputValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  // State untuk fitur Balas Komentar
  const [replyTarget, setReplyTarget] = useState(null); // { rootId, targetUsername }
  const [replyValue, setReplyValue] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState(null);
  const [expandedThreads, setExpandedThreads] = useState({});

  const [sortBy, setSortBy] = useState("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reloadNonce, setReloadNonce] = useState(0);

  const textareaRef = useRef(null);
  const replyTextareaRef = useRef(null);
  const sortRef = useRef(null);
  const fetchSeqRef = useRef(0);
  const loadedPageRef = useRef(1);
  const isSyncingRef = useRef(false);

  const normalizedType = String(type || "").trim().toLowerCase();
  const numericMalId = Number(malId);
  const hasValidTarget =
    (normalizedType === "anime" || normalizedType === "manga") &&
    Number.isInteger(numericMalId) &&
    numericMalId > 0;

  /* ── Realtime clock tick for relative timestamps ── */
  useEffect(() => {
    if (comments.length === 0) return undefined;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, [comments.length]);

  /* ── Close sort dropdown on outside click or Escape ── */
  useEffect(() => {
    if (!sortOpen) return undefined;
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [sortOpen]);

  /* ── Fetch komentar halaman pertama dari API ── */
  useEffect(() => {
    if (!hasValidTarget) {
      setComments([]);
      setPagination({
        page: 1,
        limit: COMMENTS_PAGE_LIMIT,
        total: 0,
        totalPages: 0,
      });
      setIsLoading(false);
      setFetchError(null);
      return undefined;
    }

    const seq = ++fetchSeqRef.current;
    const controller = new AbortController();

    setIsLoading(true);
    setFetchError(null);
    setActionError(null);
    setConfirmDeleteId(null);

    getCommentsApi(
      {
        type: normalizedType,
        malId: numericMalId,
        page: 1,
        limit: COMMENTS_PAGE_LIMIT,
      },
      controller.signal
    )
      .then((res) => {
        if (controller.signal.aborted || seq !== fetchSeqRef.current) return;
        const payload = res?.data || res || {};
        const rawList = Array.isArray(payload.comments) ? payload.comments : [];
        const normalized = rawList.map(normalizeComment).filter(Boolean);
        const pag = payload.pagination || {};

        setComments(normalized);
        loadedPageRef.current = Number(pag.page) || 1;
        setPagination({
          page: Number(pag.page) || 1,
          limit: Number(pag.limit) || COMMENTS_PAGE_LIMIT,
          total:
            typeof pag.total === "number" ? pag.total : normalized.length,
          totalPages:
            typeof pag.totalPages === "number"
              ? pag.totalPages
              : normalized.length > 0
                ? 1
                : 0,
        });
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          seq !== fetchSeqRef.current ||
          isCanceledRequest(err)
        ) {
          return;
        }
        setFetchError(
          extractErrorMessage(
            err,
            "Gagal memuat komentar. Silakan coba lagi beberapa saat."
          )
        );
      })
      .finally(() => {
        if (!controller.signal.aborted && seq === fetchSeqRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [hasValidTarget, normalizedType, numericMalId, reloadNonce]);

  /* ── Sinkronisasi senyap komentar & balasan (dipakai SSE, tab fokus, & fallback interval) ── */
  const syncLatestComments = useCallback(async () => {
    if (!hasValidTarget || isSyncingRef.current) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;

    isSyncingRef.current = true;
    try {
      const fetchLimit = Math.min(
        50,
        Math.max(COMMENTS_PAGE_LIMIT, loadedPageRef.current * COMMENTS_PAGE_LIMIT)
      );
      const res = await getCommentsApi({
        type: normalizedType,
        malId: numericMalId,
        page: 1,
        limit: fetchLimit,
      });
      const payload = res?.data || res || {};
      const rawList = Array.isArray(payload.comments) ? payload.comments : [];
      const freshTop = rawList.map(normalizeComment).filter(Boolean);
      const pag = payload.pagination || {};

      setComments((prev) => {
        if (loadedPageRef.current <= 1) {
          return freshTop;
        }
        const freshMap = new Map(freshTop.map((item) => [item.id, item]));
        const extraOlder = prev.filter((item) => !freshMap.has(item.id));
        return [...freshTop, ...extraOlder];
      });

      setPagination((prev) => ({
        ...prev,
        total: typeof pag.total === "number" ? pag.total : prev.total,
        totalPages:
          typeof pag.totalPages === "number"
            ? Math.max(pag.totalPages, loadedPageRef.current)
            : prev.totalPages,
      }));
      setNowMs(Date.now());
    } catch {
      // Abaikan kegagalan sinkronisasi latar belakang agar UX tetap tenang
    } finally {
      isSyncingRef.current = false;
    }
  }, [hasValidTarget, normalizedType, numericMalId]);

  /* ── Realtime SSE Stream + Focus Sync + Fallback Polling ── */
  useEffect(() => {
    if (!hasValidTarget || typeof window === "undefined") return undefined;

    let eventSource = null;
    let sseOpen = false;
    let closed = false;

    if (typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource(getCommentStreamUrl(normalizedType, numericMalId));
        eventSource.addEventListener("connected", () => {
          sseOpen = true;
        });
        eventSource.addEventListener("comment_update", () => {
          if (!closed) syncLatestComments();
        });
        eventSource.onerror = () => {
          sseOpen = false;
        };
      } catch {
        sseOpen = false;
      }
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        syncLatestComments();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    const fallbackInterval = setInterval(() => {
      if (!sseOpen && document.visibilityState === "visible") {
        syncLatestComments();
      }
    }, 8000);

    return () => {
      closed = true;
      clearInterval(fallbackInterval);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [hasValidTarget, normalizedType, numericMalId, syncLatestComments]);

  /* ── Muat halaman berikutnya ── */
  const handleLoadMore = useCallback(async () => {
    if (!hasValidTarget || isLoadingMore) return;
    if (pagination.page >= pagination.totalPages) return;

    const nextPage = pagination.page + 1;
    setIsLoadingMore(true);
    setActionError(null);

    try {
      const res = await getCommentsApi({
        type: normalizedType,
        malId: numericMalId,
        page: nextPage,
        limit: pagination.limit || COMMENTS_PAGE_LIMIT,
      });
      const payload = res?.data || res || {};
      const rawList = Array.isArray(payload.comments) ? payload.comments : [];
      const incoming = rawList.map(normalizeComment).filter(Boolean);
      const pag = payload.pagination || {};

      setComments((prev) => {
        const seenIds = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of incoming) {
          if (!seenIds.has(item.id)) {
            seenIds.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
      loadedPageRef.current = Number(pag.page) || nextPage;
      setPagination((prev) => ({
        page: Number(pag.page) || nextPage,
        limit: Number(pag.limit) || prev.limit,
        total: typeof pag.total === "number" ? pag.total : prev.total,
        totalPages:
          typeof pag.totalPages === "number" ? pag.totalPages : prev.totalPages,
      }));
      setNowMs(Date.now());
    } catch (err) {
      if (!isCanceledRequest(err)) {
        setActionError(
          extractErrorMessage(err, "Gagal memuat komentar tambahan.")
        );
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasValidTarget, isLoadingMore, normalizedType, numericMalId, pagination]);

  /* ── Redirect path for guest ── */
  const redirectPath =
    typeof window !== "undefined"
      ? `/login/?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
      : "/login/";

  /* ── Total count ── */
  const totalCount = Math.max(pagination.total, comments.length);
  const hasMorePages =
    pagination.totalPages > 0 && pagination.page < pagination.totalPages;

  /* ── Sorted comments (hanya Terbaru / Terlama) ── */
  const sortedComments = useMemo(() => {
    const list = [...comments];
    if (sortBy === "oldest") {
      return list.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [comments, sortBy]);

  const activeSortLabel =
    COMMENT_SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || "Terbaru";

  /* ── Kirim komentar baru ke API ── */
  const handleSubmit = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || !user || !hasValidTarget || isSubmitting) return;
    const content = trimmed.slice(0, MAX_COMMENT_LENGTH);

    setIsSubmitting(true);
    setSubmitError(null);
    setActionError(null);

    try {
      const res = await createCommentApi({
        type: normalizedType,
        malId: numericMalId,
        content,
      });

      const rawCreated = res?.data?.comment || res?.data || res;
      const createdComment = normalizeComment(rawCreated) || {
        id: `temp_${Date.now()}`,
        userId: user.id,
        username: user.username,
        mediaType: normalizedType,
        malId: numericMalId,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setNowMs(Date.now());
      setComments((prev) => {
        if (prev.some((c) => c.id === createdComment.id)) return prev;
        return [createdComment, ...prev];
      });
      setPagination((prev) => ({
        ...prev,
        total: Math.max(prev.total, comments.length) + 1,
      }));
      setInputValue("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.overflowY = "hidden";
      }
    } catch (err) {
      if (err?.status === 401) {
        logout();
      }
      setSubmitError(
        extractErrorMessage(
          err,
          "Gagal mengirim komentar. Silakan coba lagi."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    comments.length,
    hasValidTarget,
    inputValue,
    isSubmitting,
    logout,
    normalizedType,
    numericMalId,
    user,
  ]);

  const handleKeyDown = useCallback(
    (e) => {
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        inputValue.trim() &&
        !isSubmitting
      ) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit, inputValue, isSubmitting]
  );

  /* ── Fokus otomatis pada kotak balasan saat dibuka ── */
  useEffect(() => {
    if (replyTarget && replyTextareaRef.current) {
      replyTextareaRef.current.focus();
      const len = replyTextareaRef.current.value.length;
      replyTextareaRef.current.setSelectionRange(len, len);
    }
  }, [replyTarget]);

  const handleStartReply = useCallback((rootComment, clickedComment) => {
    const isNestedReply = clickedComment.id !== rootComment.id;
    setReplyError(null);
    setActionError(null);
    setReplyTarget({
      rootId: rootComment.id,
      targetUsername: clickedComment.username,
    });
    setReplyValue(isNestedReply ? `@${clickedComment.username} ` : "");
    setExpandedThreads((prev) => ({ ...prev, [rootComment.id]: true }));
  }, []);

  const handleCancelReply = useCallback(() => {
    setReplyTarget(null);
    setReplyValue("");
    setReplyError(null);
  }, []);

  /* ── Kirim balasan komentar ke API (dengan parentId) ── */
  const handleSubmitReply = useCallback(async () => {
    const trimmed = replyValue.trim();
    if (!trimmed || !user || !hasValidTarget || !replyTarget?.rootId || isSubmittingReply) {
      return;
    }

    const content = trimmed.slice(0, MAX_COMMENT_LENGTH);
    const parentId = replyTarget.rootId;

    setIsSubmittingReply(true);
    setReplyError(null);

    try {
      const res = await createCommentApi({
        type: normalizedType,
        malId: numericMalId,
        content,
        parentId,
      });

      const rawCreated = res?.data?.comment || res?.data || res;
      const createdReply = normalizeComment(rawCreated) || {
        id: `temp_reply_${Date.now()}`,
        userId: user.id,
        username: user.username,
        mediaType: normalizedType,
        malId: numericMalId,
        parentId,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        replies: [],
      };

      setNowMs(Date.now());
      setComments((prev) =>
        prev.map((item) => {
          if (item.id !== parentId) return item;
          const existingReplies = Array.isArray(item.replies) ? item.replies : [];
          if (existingReplies.some((r) => r.id === createdReply.id)) return item;
          return {
            ...item,
            replies: [...existingReplies, createdReply],
          };
        })
      );
      setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
      setPagination((prev) => ({
        ...prev,
        total: prev.total + 1,
      }));
      setReplyTarget(null);
      setReplyValue("");
    } catch (err) {
      if (err?.status === 401) {
        logout();
      }
      setReplyError(
        extractErrorMessage(
          err,
          "Gagal mengirim balasan komentar. Silakan coba lagi."
        )
      );
    } finally {
      setIsSubmittingReply(false);
    }
  }, [
    hasValidTarget,
    isSubmittingReply,
    logout,
    normalizedType,
    numericMalId,
    replyTarget,
    replyValue,
    user,
  ]);

  /* ── Hapus komentar atau balasan milik sendiri ── */
  const handleConfirmDelete = useCallback(
    async (commentId) => {
      if (!commentId || deletingId) return;
      setDeletingId(commentId);
      setActionError(null);

      try {
        await deleteCommentApi(commentId);
        let removedCount = 1;
        setComments((prev) => {
          const targetParent = prev.find((item) => item.id === commentId);
          if (targetParent) {
            removedCount = 1 + (Array.isArray(targetParent.replies) ? targetParent.replies.length : 0);
            return prev.filter((item) => item.id !== commentId);
          }
          return prev.map((item) => {
            const replies = Array.isArray(item.replies) ? item.replies : [];
            if (!replies.some((r) => r.id === commentId)) return item;
            return {
              ...item,
              replies: replies.filter((r) => r.id !== commentId),
            };
          });
        });
        if (replyTarget?.rootId === commentId) {
          setReplyTarget(null);
          setReplyValue("");
        }
        setPagination((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - removedCount),
        }));
        setConfirmDeleteId(null);
      } catch (err) {
        if (err?.status === 401) {
          logout();
        }
        setActionError(
          extractErrorMessage(
            err,
            "Gagal menghapus komentar. Silakan coba lagi."
          )
        );
      } finally {
        setDeletingId(null);
      }
    },
    [deletingId, logout, replyTarget?.rootId]
  );

  const canSubmit = Boolean(inputValue.trim()) && !isSubmitting && hasValidTarget;

  /* ───────────────────────── RENDER ───────────────────────── */
  return (
    <section className="pt-6 border-t border-border space-y-4 sm:space-y-5">
      {/* ── Header Komentar + Sortiran Sejajar ── */}
      <div className="flex max-w-4xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base sm:text-xl font-black tracking-tight text-text font-heading">
            Komentar
          </h2>
          <span className="text-xs sm:text-base font-bold text-text-2 tabular-nums">
            {totalCount}
          </span>
        </div>

        {/* Sort Dropdown Sejajar Pojok Kanan Header */}
        <div className="relative shrink-0" ref={sortRef}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortOpen((prev) => !prev)}
            aria-expanded={sortOpen}
            aria-haspopup="listbox"
            className="h-8 sm:h-9 rounded-md px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold gap-1 sm:gap-1.5"
          >
            <ArrowUpDown size={12} className="sm:h-[13px] sm:w-[13px] text-text-2" />
            <span>{activeSortLabel}</span>
            <ChevronDown
              size={13}
              className={cn(
                "sm:h-3.5 sm:w-3.5 text-text-2 transition-transform duration-150",
                sortOpen && "rotate-180"
              )}
            />
          </Button>

          {sortOpen && (
            <div
              role="listbox"
              aria-label="Urutkan komentar berdasarkan"
              className="absolute right-0 top-full mt-1.5 sm:mt-2 z-30 w-36 sm:w-40 overflow-hidden rounded-md border border-border bg-surface shadow-lg animate-in fade-in zoom-in-95 duration-150"
            >
              {COMMENT_SORT_OPTIONS.map((opt) => {
                const isSelected = sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSortBy(opt.value);
                      setSortOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm transition-colors cursor-pointer",
                      isSelected
                        ? "bg-accent-soft text-accent-text dark:text-accent font-bold"
                        : "font-medium text-text-2 hover:text-text hover:bg-surface-2"
                    )}
                  >
                    <span>{opt.label}</span>
                    {isSelected && (
                      <Check size={14} className="text-accent-text dark:text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Form Tulis Komentar / Ajakan Masuk (Sejajar Lebar Box Komentar) ── */}
      <div className="w-full max-w-4xl space-y-2">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs sm:text-sm text-destructive"
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {user ? (
          <div className="flex gap-2 sm:gap-3 items-start">
            <Avatar
              avatarUrl={user?.avatarUrl}
              label={user?.displayName || user?.username}
              className="mt-0.5 sm:mt-1"
            />
            <div
              onClick={() => {
                if (!isSubmitting) textareaRef.current?.focus();
              }}
              className={cn(
                INPUT_BOX_CLASS,
                "bg-surface",
                isSubmitting ? "opacity-75 cursor-wait" : "cursor-text"
              )}
            >
              <div className="px-2.5 pt-2 pb-0.5 sm:px-3.5 sm:pt-2.5 sm:pb-2">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  disabled={isSubmitting}
                  maxLength={MAX_COMMENT_LENGTH}
                  onChange={(e) => {
                    if (submitError) setSubmitError(null);
                    setInputValue(e.target.value.slice(0, MAX_COMMENT_LENGTH));
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Tulis komentar..."
                  rows={1}
                  className={`${TEXTAREA_BASE_CLASS} min-h-[24px] sm:min-h-[44px] disabled:cursor-wait`}
                  style={{ maxHeight: "160px", overflowY: "hidden" }}
                  onInput={(e) => autoResizeTextarea(e.target, 160)}
                />
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 cursor-default"
              >
                <CharacterCounter length={inputValue.length} />

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className="inline-flex items-center gap-1 sm:gap-1.5 rounded-lg bg-primary hover:bg-primary-hover px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-primary-foreground shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
                  aria-label="Kirim komentar"
                >
                  {isSubmitting ? (
                    <Loader2 size={11} className="sm:h-[13px] sm:w-[13px] animate-spin" />
                  ) : (
                    <Send size={11} className="sm:h-[13px] sm:w-[13px]" />
                  )}
                  <span>{isSubmitting ? "Mengirim..." : "Kirim"}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Guest: ajakan "Masuk untuk berkomentar" sebagai pengganti kotak tulis */
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border border-border bg-surface px-3 sm:px-4 py-2 sm:py-3 min-h-[42px] sm:min-h-[46px]">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-full bg-surface-2 border border-border flex items-center justify-center">
                <User size={12} className="sm:h-[15px] sm:w-[15px] text-text-3" />
              </div>
              <span className="text-xs sm:text-sm font-medium text-text-2">
                Masuk untuk berkomentar
              </span>
            </div>

            <Link
              href={redirectPath}
              className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg bg-primary hover:bg-primary-hover px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold text-primary-foreground shadow-xs transition-colors"
            >
              <User size={12} strokeWidth={2.35} className="sm:h-[13px] sm:w-[13px]" />
              <span>Masuk</span>
            </Link>
          </div>
        )}
      </div>

      {/* ── Error Aksi Tambahan (Hapus / Muat Lagi) ── */}
      {actionError && (
        <div
          role="alert"
          className="w-full max-w-4xl flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs sm:text-sm text-destructive"
        >
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* ── Box Isi Komentar (Terpisah dari Input Bar, Kotak Tajam) ── */}
      <div className="w-full max-w-4xl rounded-none border border-border bg-surface shadow-sm">
        {isLoading ? (
          <CommentSkeletonList />
        ) : fetchError ? (
          <div className="flex w-full flex-col items-center justify-center gap-3 px-4 py-8 sm:py-12 text-center">
            <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
              <AlertCircle size={18} />
            </div>
            <p className="text-xs sm:text-sm font-medium text-text-2 max-w-md">
              {fetchError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="gap-1.5 text-xs"
            >
              <RotateCcw size={13} />
              <span>Coba Lagi</span>
            </Button>
          </div>
        ) : sortedComments.length === 0 ? (
          <div className="flex w-full flex-col items-center justify-center gap-2.5 sm:gap-3 px-4 py-7 sm:py-12 text-center">
            <div className="flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-border bg-surface-2 text-text-3">
              <MessageCircle size={16} strokeWidth={1.6} className="sm:h-5 sm:w-5" />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-text-2">
              Belum ada komentar
            </p>
          </div>
        ) : (
          <>
            <div className="p-3 sm:p-6 divide-y divide-border/60">
              {sortedComments.map((comment) => {
                const isOwner = Boolean(
                  user?.id &&
                  comment.userId &&
                  String(user.id) === String(comment.userId)
                );
                const replies = Array.isArray(comment.replies) ? comment.replies : [];
                const isThreadExpanded = Boolean(expandedThreads[comment.id]);
                const visibleReplies =
                  replies.length > 2 && !isThreadExpanded
                    ? replies.slice(0, 2)
                    : replies;
                const hiddenReplyCount = Math.max(0, replies.length - visibleReplies.length);
                const isReplyingHere = replyTarget?.rootId === comment.id;

                return (
                  <div key={comment.id} className="py-3.5 sm:py-5 first:pt-0 last:pb-0">
                    <CommentItem
                      comment={comment}
                      avatarUrl={
                        isOwner
                          ? user?.avatarUrl || comment.avatarUrl || ""
                          : comment.avatarUrl || ""
                      }
                      displayLabel={
                        isOwner
                          ? user?.displayName || comment.displayName || comment.username
                          : comment.displayName || comment.username
                      }
                      nowMs={nowMs}
                      isOwner={isOwner}
                      isAuthenticated={Boolean(user)}
                      redirectPath={redirectPath}
                      isConfirmingDelete={confirmDeleteId === comment.id}
                      isDeleting={deletingId === comment.id}
                      onStartReply={(clicked) => handleStartReply(comment, clicked)}
                      onRequestDelete={(id) => {
                        setActionError(null);
                        setConfirmDeleteId(id);
                      }}
                      onCancelDelete={() => setConfirmDeleteId(null)}
                      onConfirmDelete={handleConfirmDelete}
                    />

                    {/* Daftar Balasan Bertingkat (1 Level) */}
                    {replies.length > 0 && (
                      <div className="ml-6 sm:ml-10 mt-3 border-l-2 border-border/80 pl-3 sm:pl-4 space-y-3">
                        {visibleReplies.map((reply) => {
                          const isReplyOwner = Boolean(
                            user?.id &&
                            reply.userId &&
                            String(user.id) === String(reply.userId)
                          );
                          return (
                            <CommentItem
                              key={reply.id}
                              comment={reply}
                              avatarUrl={
                                isReplyOwner
                                  ? user?.avatarUrl || reply.avatarUrl || ""
                                  : reply.avatarUrl || ""
                              }
                              displayLabel={
                                isReplyOwner
                                  ? user?.displayName || reply.displayName || reply.username
                                  : reply.displayName || reply.username
                              }
                              nowMs={nowMs}
                              isOwner={isReplyOwner}
                              isReply
                              isAuthenticated={Boolean(user)}
                              redirectPath={redirectPath}
                              isConfirmingDelete={confirmDeleteId === reply.id}
                              isDeleting={deletingId === reply.id}
                              onStartReply={(clicked) => handleStartReply(comment, clicked)}
                              onRequestDelete={(id) => {
                                setActionError(null);
                                setConfirmDeleteId(id);
                              }}
                              onCancelDelete={() => setConfirmDeleteId(null)}
                              onConfirmDelete={handleConfirmDelete}
                            />
                          );
                        })}

                        {replies.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedThreads((prev) => ({
                                ...prev,
                                [comment.id]: !isThreadExpanded,
                              }))
                            }
                            className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-primary-text hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring rounded"
                          >
                            {isThreadExpanded ? (
                              <>
                                <ChevronUp size={13} aria-hidden="true" />
                                <span>Sembunyikan balasan</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown size={13} aria-hidden="true" />
                                <span>Lihat {hiddenReplyCount} balasan lainnya</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Kotak Tulis Balasan Inline */}
                    {isReplyingHere && user && (
                      <div className="ml-6 sm:ml-10 mt-3 space-y-2 rounded-lg border border-border bg-bg p-2.5 sm:p-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-text-2">
                          <span>
                            Membalas{" "}
                            <strong className="font-semibold text-text">
                              @{replyTarget.targetUsername}
                            </strong>
                          </span>
                          <button
                            type="button"
                            disabled={isSubmittingReply}
                            onClick={handleCancelReply}
                            aria-label="Batalkan balasan"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-3 hover:bg-surface-2 hover:text-text transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        </div>

                        {replyError && (
                          <div
                            role="alert"
                            className="flex items-start gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] text-destructive"
                          >
                            <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{replyError}</span>
                          </div>
                        )}

                        <textarea
                          ref={replyTextareaRef}
                          value={replyValue}
                          disabled={isSubmittingReply}
                          maxLength={MAX_COMMENT_LENGTH}
                          onChange={(e) => {
                            if (replyError) setReplyError(null);
                            setReplyValue(e.target.value.slice(0, MAX_COMMENT_LENGTH));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Escape" && !isSubmittingReply) {
                              handleCancelReply();
                            } else if (
                              e.key === "Enter" &&
                              !e.shiftKey &&
                              replyValue.trim() &&
                              !isSubmittingReply
                            ) {
                              e.preventDefault();
                              handleSubmitReply();
                            }
                          }}
                          placeholder={`Tulis balasan untuk @${replyTarget.targetUsername}...`}
                          rows={2}
                          className="w-full resize-none rounded-md border border-border bg-surface px-2.5 py-2 text-xs sm:text-sm text-text placeholder:text-text-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                        />

                        <div className="flex items-center justify-between gap-2">
                          <CharacterCounter length={replyValue.length} />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isSubmittingReply}
                              onClick={handleCancelReply}
                              className="inline-flex min-h-[34px] items-center rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-text-2 hover:text-text hover:bg-surface-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={!replyValue.trim() || isSubmittingReply}
                              onClick={handleSubmitReply}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-primary hover:bg-primary-hover px-3 py-1 text-[11px] font-bold text-primary-foreground shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ring"
                            >
                              {isSubmittingReply ? (
                                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                              ) : (
                                <Send size={12} aria-hidden="true" />
                              )}
                              <span>{isSubmittingReply ? "Mengirim..." : "Kirim Balasan"}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {hasMorePages && (
              <div className="border-t border-border px-3 py-3 sm:px-6 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoadingMore}
                  onClick={handleLoadMore}
                  className="text-xs font-semibold gap-1.5"
                >
                  {isLoadingMore && <Loader2 size={13} className="animate-spin" />}
                  <span>
                    {isLoadingMore ? "Memuat..." : "Muat lebih banyak"}
                  </span>
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
