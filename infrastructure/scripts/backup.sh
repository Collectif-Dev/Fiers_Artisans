#!/usr/bin/env bash
# Sauvegarde des donnees persistantes de la stack moderne Fiers Artisans.
#
# Sauvegardes produites :
#   - PostgreSQL : dump SQL compresse ;
#   - MinIO : copie des buckets applicatifs ;
#   - Redis : snapshot RDB.
#
# Les variables de secret doivent deja etre presentes dans l'environnement du
# processus. Aucun secret n'est imprime.

set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/opt/fiers-artisans/backups}"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-fiers-postgres}"
REDIS_CONTAINER="${REDIS_CONTAINER:-fiers-redis}"
MINIO_CONTAINER="${MINIO_CONTAINER:-fiers-minio}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
MINIO_MC_IMAGE="${MINIO_MC_IMAGE:-minio/mc@sha256:a7fe349ef4bd8521fb8497f55c6042871b2ae640607cf99d9bede5e9bdf11727}"
MINIO_BUCKETS=(
  "${MINIO_BUCKET_PORTFOLIO:-portfolio}"
  "${MINIO_BUCKET_DOCUMENTS:-documents}"
  "${MINIO_PROFILES_BUCKET:-profiles}"
)

: "${POSTGRES_USER:?POSTGRES_USER est requis}"
: "${POSTGRES_DB:?POSTGRES_DB est requis}"
: "${REDIS_PASSWORD:?REDIS_PASSWORD est requis}"
: "${MINIO_ACCESS_KEY:?MINIO_ACCESS_KEY est requis}"
: "${MINIO_SECRET_KEY:?MINIO_SECRET_KEY est requis}"

BACKUP_DIR="${BACKUP_ROOT}/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR/minio"
chmod 700 "$BACKUP_DIR"

echo "Sauvegarde PostgreSQL..."
docker exec "$POSTGRES_CONTAINER" \
  pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$BACKUP_DIR/postgres.sql.gz"

echo "Sauvegarde MinIO..."
for bucket in "${MINIO_BUCKETS[@]}"; do
  docker run --rm \
    --network "container:${MINIO_CONTAINER}" \
    --entrypoint /bin/sh \
    -e "MC_HOST_fiers=http://${MINIO_ACCESS_KEY}:${MINIO_SECRET_KEY}@127.0.0.1:9000" \
    -e "BUCKET=${bucket}" \
    -v "${BACKUP_DIR}/minio:/backup" \
    "$MINIO_MC_IMAGE" \
    -eu -c 'mc mirror --quiet "fiers/${BUCKET}" "/backup/${BUCKET}"'
done

echo "Sauvegarde Redis..."
REDISCLI_AUTH="$REDIS_PASSWORD" docker exec -e REDISCLI_AUTH "$REDIS_CONTAINER" \
  redis-cli BGSAVE >/dev/null
sleep 2
docker cp "${REDIS_CONTAINER}:/data/dump.rdb" "$BACKUP_DIR/redis.rdb"

find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d \
  -mtime "+${BACKUP_RETENTION_DAYS}" -exec rm -rf -- {} +

echo "Sauvegarde terminee : $BACKUP_DIR"
