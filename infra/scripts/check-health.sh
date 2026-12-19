#!/bin/bash
# ==============================================================================
# Mojiji AnimeList - Skrip Pemantauan Kesehatan & Resource (check-health.sh)
# Tiket: MJ-181 | PIC: Aji (DevOps)
# ==============================================================================
set -u

TARGET_ENV="${1:-all}"
TIMEOUT_SEC="${HEALTH_TIMEOUT_SEC:-10}"
ALLOW_STAGING_DOWN="${ALLOW_STAGING_DOWN:-false}"
CHECK_LOCAL_HOST="${CHECK_LOCAL_HOST:-true}"

PROD_URL="${PROD_URL:-https://mojiji.web.id}"
STAGING_URL="${STAGING_URL:-https://staging.mojiji.web.id}"

ENDPOINTS=(
  "/api/health"
  "/api/auth/health"
  "/api/catalog/health"
  "/api/comments/health"
  "/api/notifications/health"
)

FAIL_COUNT=0
WARN_COUNT=0

if [ "$TARGET_ENV" != "all" ] && [ "$TARGET_ENV" != "production" ] && [ "$TARGET_ENV" != "staging" ]; then
  echo "❌ Error: Argumen tidak valid ('$TARGET_ENV'). Gunakan: all | production | staging"
  exit 1
fi

echo "=================================================="
echo " [MOJIJI HEALTH MONITOR] Target: $TARGET_ENV"
echo " Waktu (UTC): $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "=================================================="

check_env_endpoints() {
  local label="$1"
  local base_url="$2"
  local optional_env="${3:-false}"
  local env_fails=0

  echo ""
  echo "--- Pemeriksaan Endpoint $label ($base_url) ---"
  for ep in "${ENDPOINTS[@]}"; do
    local url="${base_url}${ep}"
    local code
    code=$(curl -sS -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT_SEC" "$url" 2>/dev/null || echo "000")
    if [ "$code" = "200" ]; then
      echo "  [OK]   $ep -> HTTP $code"
    else
      echo "  [FAIL] $ep -> HTTP $code"
      env_fails=$((env_fails + 1))
    fi
  done

  # Probe ringan ke DB Supabase (read-only komentar publik) sekaligus mencegah auto-pause 7 hari
  local db_url="${base_url}/api/interaction/comments?mediaType=anime&malId=20&limit=1"
  local db_code
  db_code=$(curl -sS -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT_SEC" "$db_url" 2>/dev/null || echo "000")
  if [ "$db_code" = "200" ]; then
    echo "  [OK]   DB Read Probe (/api/interaction/comments) -> HTTP $db_code"
  else
    echo "  [FAIL] DB Read Probe (/api/interaction/comments) -> HTTP $db_code"
    env_fails=$((env_fails + 1))
  fi

  if [ "$env_fails" -gt 0 ]; then
    if [ "$optional_env" = "true" ]; then
      echo "  [WARN] $label gagal pada $env_fails endpoint (ALLOW_STAGING_DOWN=true)"
      WARN_COUNT=$((WARN_COUNT + 1))
    else
      FAIL_COUNT=$((FAIL_COUNT + env_fails))
    fi
  fi
}

if [ "$TARGET_ENV" = "all" ] || [ "$TARGET_ENV" = "production" ]; then
  check_env_endpoints "Production" "$PROD_URL" "false"
fi

if [ "$TARGET_ENV" = "all" ] || [ "$TARGET_ENV" = "staging" ]; then
  check_env_endpoints "Staging" "$STAGING_URL" "$ALLOW_STAGING_DOWN"
fi

# Pemeriksaan metrik lokal host bila skrip dijalankan langsung di VPS
if [ "$CHECK_LOCAL_HOST" = "true" ]; then
  if command -v free >/dev/null 2>&1; then
    echo ""
    echo "--- Pemeriksaan Memori & Disk Host ---"
    free -m
    MEM_TOTAL=$(free -m | awk '/^Mem:/ {print $2}')
    MEM_USED=$(free -m | awk '/^Mem:/ {print $3}')
    if [ -n "$MEM_TOTAL" ] && [ "$MEM_TOTAL" -gt 0 ]; then
      MEM_PCT=$((MEM_USED * 100 / MEM_TOTAL))
      echo "Utilisasi RAM Host: ${MEM_USED} MB / ${MEM_TOTAL} MB (${MEM_PCT}%)"
      if [ "$MEM_PCT" -ge 75 ]; then
        echo "[WARN] Penggunaan RAM host melewati ambang 75% PRD! Pertimbangkan Mode B (staging-down.sh)."
        WARN_COUNT=$((WARN_COUNT + 1))
      fi
    fi
  fi

  if command -v df >/dev/null 2>&1; then
    df -h /
    DISK_PCT=$(df -P / | awk 'NR==2 {gsub("%",""); print $5}')
    if [ -n "$DISK_PCT" ] && [ "$DISK_PCT" -ge 75 ]; then
      echo "[WARN] Penggunaan disk root mencapai ${DISK_PCT}% (>= 75%). Jalankan 'docker image prune -f'."
      WARN_COUNT=$((WARN_COUNT + 1))
    fi
  fi

  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    echo ""
    echo "--- Status Kontainer Docker (mojiji_*) ---"
    docker ps -a --filter "name=mojiji_" --format "table {{.Names}}\t{{.Status}}"
    UNHEALTHY=$(docker ps --filter "name=mojiji_" --filter "health=unhealthy" --format "{{.Names}}" || true)
    if [ -n "$UNHEALTHY" ]; then
      echo "[FAIL] Kontainer berstatus unhealthy: $UNHEALTHY"
      FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
  fi
fi

echo ""
echo "=================================================="
if [ "$FAIL_COUNT" -eq 0 ]; then
  echo "✅ [HEALTHY] Semua pemeriksaan lulus (Peringatan: $WARN_COUNT)"
  echo "=================================================="
  exit 0
else
  echo "❌ [UNHEALTHY] Ditemukan $FAIL_COUNT kegagalan (Peringatan: $WARN_COUNT)"
  echo "Tindakan: periksa log kontainer terkait dan restart service bermasalah bila perlu."
  echo "=================================================="
  exit 1
fi
