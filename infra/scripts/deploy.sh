#!/bin/bash
# ==============================================================================
# Mojiji AnimeList - Skrip Otomatisasi Deploy & Auto-Rollback (deploy.sh)
# Tiket: MJ-073, MJ-091, MJ-101, MJ-174, MJ-180 | PIC: Aji (DevOps)
# ==============================================================================
set -e

TARGET_ENV="${1:-staging}"
APP_TAG="${2:-latest}"

echo "=================================================="
echo " [MOJIJI DEPLOY] Target: $TARGET_ENV | Tag: $APP_TAG"
echo "=================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$BASE_DIR"

ENV_FILE=".env"
TAG_FILE=".last_good_tag"
SERVICES="api-gateway user-service catalog-service tracker-service interaction-service notification-service"

if [ "$TARGET_ENV" = "staging" ]; then
  COMPOSE_FILE="infra/compose/docker-compose.server.yml"
  COMPOSE_CMD="docker compose --env-file $ENV_FILE -f $COMPOSE_FILE"
  UP_SERVICES="caddy $SERVICES"
  GATEWAY_CONTAINER="mojiji_gateway_server_staging"
  GATEWAY_PORT="4000"
  PUBLIC_HOST="staging.mojiji.web.id"
elif [ "$TARGET_ENV" = "production" ]; then
  docker network create compose_default 2>/dev/null || true
  docker network create mojiji_prod_internal 2>/dev/null || true
  COMPOSE_FILE="infra/compose/docker-compose.prod.yml"
  COMPOSE_CMD="docker compose -p mojiji-prod --env-file $ENV_FILE -f $COMPOSE_FILE"
  UP_SERVICES="$SERVICES"
  GATEWAY_CONTAINER="mojiji_gateway_server_production"
  GATEWAY_PORT="5000"
  PUBLIC_HOST="mojiji.web.id"
else
  echo "❌ Error: Target lingkungan tidak valid. Gunakan 'staging' atau 'production'."
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "❌ Error: Berkas $ENV_FILE tidak ditemukan di $BASE_DIR."
  exit 1
fi

# 1. Catat tag stabil sebelumnya untuk penanganan darurat
if [ -f "$TAG_FILE" ] && [ -s "$TAG_FILE" ]; then
  PREV_TAG=$(cat "$TAG_FILE")
elif grep -q '^TAG=' "$ENV_FILE"; then
  PREV_TAG=$(grep '^TAG=' "$ENV_FILE" | head -n 1 | cut -d= -f2- | tr -d '"')
else
  PREV_TAG="latest"
fi
echo "Tag stabil aktif saat ini: $PREV_TAG"

# 2. Unduh image aplikasi yang sudah dibangun oleh GitHub Actions (Zero-Build VPS)
echo "Mengunduh image aplikasi terbaru ($APP_TAG)..."
TAG="$APP_TAG" $COMPOSE_CMD pull $SERVICES

# 3. Jalankan backup otomatis pg_dump jika target adalah production (sebelum migrasi)
if [ "$TARGET_ENV" = "production" ]; then
  echo "Membuat backup otomatis database production..."
  BACKUP_DIR="$BASE_DIR/backups"
  mkdir -p "$BACKUP_DIR"
  BACKUP_FILE="$BACKUP_DIR/mojiji_prod_backup_$(date +%Y%m%d_%H%M%S).sql"

  docker run --rm -v "$BASE_DIR/.env:/tmp/.env:ro" postgres:17-alpine sh -c 'set -a && . /tmp/.env && set +a && pg_dump "$DATABASE_URL"' > "$BACKUP_FILE"
  if [ ! -s "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup database gagal atau file kosong! Membatalkan deployment demi keamanan data."
    exit 1
  fi
  echo "✅ Backup berhasil disimpan di: $BACKUP_FILE ($(wc -c < "$BACKUP_FILE") bytes)"
fi

# 4. Jalankan migrasi database
echo "Menjalankan migrasi database via container migrate..."
if ! $COMPOSE_CMD run --rm migrate --migrations-dir /db/migrations --no-dump-schema up; then
  echo "❌ ERROR: Migrasi database gagal! Membatalkan pengaktifan versi baru."
  exit 1
fi

# 5. Aktifkan container aplikasi versi baru
echo "Mengaktifkan container aplikasi versi $APP_TAG..."
if grep -q '^TAG=' "$ENV_FILE"; then
  sed -i "s/^TAG=.*/TAG=${APP_TAG}/" "$ENV_FILE"
else
  echo "TAG=${APP_TAG}" >> "$ENV_FILE"
fi
TAG="$APP_TAG" $COMPOSE_CMD up -d --remove-orphans $UP_SERVICES

# 6. Muat ulang konfigurasi Caddy secara otomatis (zero-downtime)
echo "Memuat ulang konfigurasi Caddy..."
CADDY_CONTAINER=$(docker ps --filter "name=caddy" --format "{{.Names}}" | head -n 1)
if [ -n "$CADDY_CONTAINER" ]; then
  docker exec "$CADDY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || docker restart "$CADDY_CONTAINER" 2>/dev/null || true
fi

# 7. Verifikasi Kesehatan Layanan (Healthcheck maks. 60 detik)
echo "Memverifikasi kesehatan seluruh layanan ($GATEWAY_CONTAINER:$GATEWAY_PORT)..."
HEALTH_OK=false
for i in $(seq 1 12); do
  if docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/health" > /dev/null 2>&1 \
    && docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/api/auth/health" > /dev/null 2>&1 \
    && docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/api/catalog/health" > /dev/null 2>&1 \
    && docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/api/comments/health" > /dev/null 2>&1 \
    && docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/api/notifications/health" > /dev/null 2>&1 \
    && curl -fsS --resolve "${PUBLIC_HOST}:443:127.0.0.1" "https://${PUBLIC_HOST}/api/health" > /dev/null 2>&1; then
    HEALTH_OK=true
    break
  fi
  echo "Menunggu endpoint sehat... ($i/12)"
  sleep 5
done

if [ "$HEALTH_OK" = true ]; then
  echo "=================================================="
  echo "✅ [DEPLOY SUCCESS] Layanan sehat dan siap melayani!"
  echo "=================================================="
  echo "$APP_TAG" > "$TAG_FILE"
  docker image prune -f >/dev/null 2>&1 || true
else
  echo "=================================================="
  echo "⚠️ [DEPLOY FAILED] Layanan tidak sehat! Memulai Auto-Rollback ke $PREV_TAG..."
  echo "=================================================="
  sed -i "s/^TAG=.*/TAG=${PREV_TAG}/" "$ENV_FILE"
  TAG="$PREV_TAG" $COMPOSE_CMD pull $SERVICES || true
  TAG="$PREV_TAG" $COMPOSE_CMD up -d --remove-orphans $UP_SERVICES
  if [ -n "$CADDY_CONTAINER" ]; then
    docker exec "$CADDY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || true
  fi
  echo "Rollback aplikasi selesai. Versi dikembalikan ke tag stabil: $PREV_TAG."
  echo "Catatan: Skema database tidak di-rollback otomatis untuk melindungi data pengguna."
  exit 1
fi

# 8. Laporan metrik sistem
echo ""
echo "=== Statistik Resource Container ==="
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"
echo ""
echo "=== Kapasitas Memori Server ==="
free -m
