#!/bin/bash
# ==============================================================================
# Mojiji AnimeList - Skrip Rollback Aplikasi Cepat (rollback.sh)
# Tiket: MJ-091, MJ-180 | PIC: Aji (DevOps)
# ==============================================================================
set -e

TARGET_ENV="${1:-staging}"

echo "=================================================="
echo " [MOJIJI] Prosedur Rollback Aplikasi Darurat ($TARGET_ENV)"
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

if [ ! -f "$TAG_FILE" ] || [ ! -s "$TAG_FILE" ]; then
  echo "⚠️ Warning: Berkas $TAG_FILE tidak ditemukan. Menggunakan tag default 'latest'."
  ROLLBACK_TAG="latest"
else
  ROLLBACK_TAG=$(cat "$TAG_FILE")
fi

echo "Memulihkan container microservices ($TARGET_ENV) ke tag stabil: $ROLLBACK_TAG..."
if grep -q '^TAG=' "$ENV_FILE"; then
  sed -i "s/^TAG=.*/TAG=${ROLLBACK_TAG}/" "$ENV_FILE"
else
  echo "TAG=${ROLLBACK_TAG}" >> "$ENV_FILE"
fi
TAG="$ROLLBACK_TAG" $COMPOSE_CMD pull $SERVICES || true
TAG="$ROLLBACK_TAG" $COMPOSE_CMD up -d --remove-orphans $UP_SERVICES

# Muat ulang konfigurasi Caddy
echo "Memuat ulang konfigurasi Caddy..."
CADDY_CONTAINER=$(docker ps --filter "name=caddy" --format "{{.Names}}" | head -n 1)
if [ -n "$CADDY_CONTAINER" ]; then
  docker exec "$CADDY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null || docker restart "$CADDY_CONTAINER" 2>/dev/null || true
fi

echo ""
echo "=================================================="
echo " Status Container Pasca-Rollback ($TARGET_ENV):"
echo "=================================================="
$COMPOSE_CMD ps

echo ""
echo "Pemeriksaan Kesehatan Service (/api/health)..."
if docker exec "$GATEWAY_CONTAINER" wget -qO- "http://127.0.0.1:${GATEWAY_PORT}/health" > /dev/null 2>&1 \
  && curl -fsS --resolve "${PUBLIC_HOST}:443:127.0.0.1" "https://${PUBLIC_HOST}/api/health" > /dev/null 2>&1; then
  echo "✅ Rollback Berhasil! Layanan $TARGET_ENV sehat dan kembali ke versi: $ROLLBACK_TAG"
else
  echo "⚠️ Layanan belum merespons /health, mohon periksa log: $COMPOSE_CMD logs --tail 50 api-gateway"
  exit 1
fi

echo "ℹ️ Catatan: Rollback ini hanya memulihkan kontainer aplikasi dan tidak menurunkan skema database."
