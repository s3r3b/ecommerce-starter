#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
POSTGRES_USER="${POSTGRES_USER:-medusa}"
POSTGRES_DB="${POSTGRES_DB:-medusa_store}"

mkdir -p "${BACKUP_DIR}"

if docker ps --format '{{.Names}}' | grep -q "ecommerce-postgres"; then
  OUT_FILE="${BACKUP_DIR}/${POSTGRES_DB}_${TIMESTAMP}.sql.gz"
  docker exec ecommerce-postgres pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" | gzip > "${OUT_FILE}"
  echo "[OK] Backup written to ${OUT_FILE}"
else
  echo "[ERROR] Container 'ecommerce-postgres' is not running. Use pg_dump directly for local PostgreSQL."
  exit 1
fi
