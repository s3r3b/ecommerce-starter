#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
POSTGRES_USER="${POSTGRES_USER:-medusa}"
POSTGRES_DB="${POSTGRES_DB:-medusa_store}"

mkdir -p "${BACKUP_DIR}"

if [ -n "$(docker compose ps -q postgres 2>/dev/null || true)" ]; then
  OUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz"
  docker compose exec -T postgres pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" | gzip > "${OUT_FILE}"
  chmod 600 "${OUT_FILE}" || true
  echo "[OK] Backup written to ${OUT_FILE}"
else
  echo "[ERROR] Compose service 'postgres' is not running. Start stack or use pg_dump directly for local PostgreSQL."
  exit 1
fi
