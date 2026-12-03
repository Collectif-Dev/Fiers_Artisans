#!/usr/bin/env bash
# Réinitialise les données dynamiques d'un environnement de développement.
#
# Le mode par défaut est une simulation. Le mode destructif exige :
#   RESET_CLEAN_ENVIRONMENT_ALLOWED=true ... --execute
#   puis la saisie interactive de RESET-OK.
#
# Ce script ne touche ni au schéma, ni aux migrations, ni aux volumes Docker.
# Il ne connaît que la stack moderne PostgreSQL/Redis/MinIO.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
INFRA_DIR="$REPO_ROOT/infrastructure"
MODE="dry-run"

POSTGRES_USER="${POSTGRES_USER:-fiers_artisans}"
POSTGRES_DB="${POSTGRES_DB:-fiers_artisans}"
MINIO_CONTAINER="${MINIO_CONTAINER:-fiers-minio}"
MINIO_MC_IMAGE="${MINIO_MC_IMAGE:-minio/mc@sha256:a7fe349ef4bd8521fb8497f55c6042871b2ae640607cf99d9bede5e9bdf11727}"
MINIO_BUCKETS=(
  "${MINIO_BUCKET_PORTFOLIO:-portfolio}"
  "${MINIO_BUCKET_DOCUMENTS:-documents}"
  "${MINIO_PROFILES_BUCKET:-profiles}"
)

usage() {
  cat <<'EOF'
Usage:
  infrastructure/scripts/reset_clean_environment.sh                 # simulation
  infrastructure/scripts/reset_clean_environment.sh --dry-run
  RESET_CLEAN_ENVIRONMENT_ALLOWED=true infrastructure/scripts/reset_clean_environment.sh --execute
  infrastructure/scripts/reset_clean_environment.sh --guide

Le mode --execute demande ensuite la saisie exacte de RESET-OK.
EOF
}

guide() {
  cat <<'EOF'
Ce reset est réservé au développement.

Données PostgreSQL supprimées :
  - profils et comptes non administrateurs ;
  - favoris, avis, vérifications, notifications, journaux, portfolios et médias.

Données conservées :
  - schéma, migrations, extensions et catégories ;
  - comptes administrateurs ;
  - volumes Docker.

Redis : suppression limitée aux préfixes OTP et PIN connus.
MinIO : suppression des objets des buckets applicatifs, sauf les préfixes
admin/, admins/, system/ et config/.

Une sauvegarde vérifiée doit précéder toute exécution utile.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) MODE="dry-run" ;;
    --execute) MODE="execute" ;;
    --guide) MODE="guide" ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Option inconnue : $1" >&2; usage >&2; exit 1 ;;
  esac
  shift
done

if [[ "$MODE" == "guide" ]]; then
  guide
  exit 0
fi

if [[ "$MODE" == "dry-run" ]]; then
  cat <<'EOF'
[DRY-RUN] Aucune donnée ne sera supprimée.
[DRY-RUN] Stack ciblée : PostgreSQL, Redis et MinIO du Compose moderne.
[DRY-RUN] Les comptes administrateurs, catégories, schéma et volumes seront conservés.
[DRY-RUN] Utiliser --execute avec RESET_CLEAN_ENVIRONMENT_ALLOWED=true puis RESET-OK pour agir.
EOF
  exit 0
fi

for variable in NODE_ENV APP_ENV ENVIRONMENT STAGE; do
  value="${!variable:-}"
  case "${value,,}" in
    production|prod)
      echo "[ERROR] Reset refusé en environnement de production : $variable." >&2
      exit 1
      ;;
  esac
done

if [[ "${RESET_CLEAN_ENVIRONMENT_ALLOWED:-}" != "true" ]]; then
  echo "[ERROR] Définir RESET_CLEAN_ENVIRONMENT_ALLOWED=true pour cette exécution uniquement." >&2
  exit 1
fi

command -v docker >/dev/null 2>&1 || { echo "[ERROR] docker est requis." >&2; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "[ERROR] docker compose est requis." >&2; exit 1; }
: "${MINIO_ACCESS_KEY:?MINIO_ACCESS_KEY doit être exporté pour nettoyer MinIO}"
: "${MINIO_SECRET_KEY:?MINIO_SECRET_KEY doit être exporté pour nettoyer MinIO}"

COMPOSE_ARGS=()
[[ -f "$REPO_ROOT/.env" ]] && COMPOSE_ARGS+=(--env-file "$REPO_ROOT/.env")
COMPOSE_ARGS+=(-f "$INFRA_DIR/docker-compose.yml" -f "$INFRA_DIR/docker-compose.dev.yml")

docker_compose() {
  (cd "$REPO_ROOT" && docker compose "${COMPOSE_ARGS[@]}" "$@")
}

docker_compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -c 'SELECT 1' >/dev/null
docker_compose exec -T redis sh -c 'redis-cli -a "$REDIS_PASSWORD" ping' >/dev/null
docker_compose exec -T minio wget -qO- http://localhost:9000/minio/health/live >/dev/null

echo "[SAFEGUARD] Les données dynamiques de développement vont être supprimées."
echo "[SAFEGUARD] Typez exactement RESET-OK pour continuer :"
read -r confirmation
[[ "$confirmation" == "RESET-OK" ]] || { echo "[ABORT] Confirmation invalide."; exit 1; }

echo "[1/3] Nettoyage PostgreSQL..."
docker_compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.favorite_artisans') IS NOT NULL THEN
    DELETE FROM public.favorite_artisans;
  END IF;
  IF to_regclass('public.reviews') IS NOT NULL THEN
    DELETE FROM public.reviews;
  END IF;
  IF to_regclass('public.verification_document_pages') IS NOT NULL THEN
    DELETE FROM public.verification_document_pages;
  END IF;
  IF to_regclass('public.verification_documents') IS NOT NULL THEN
    DELETE FROM public.verification_documents
    WHERE user_id IN (SELECT id FROM public.users WHERE role <> 'ADMIN');
  END IF;
  IF to_regclass('public.notifications') IS NOT NULL THEN
    DELETE FROM public.notifications
    WHERE user_id IN (SELECT id FROM public.users WHERE role <> 'ADMIN');
  END IF;
  IF to_regclass('public.activity_logs') IS NOT NULL THEN
    DELETE FROM public.activity_logs;
  END IF;
  IF to_regclass('public.portfolio_items') IS NOT NULL THEN
    DELETE FROM public.portfolio_items;
  END IF;
  IF to_regclass('public.media_files') IS NOT NULL THEN
    DELETE FROM public.media_files
    WHERE user_id IN (SELECT id FROM public.users WHERE role <> 'ADMIN');
  END IF;
  IF to_regclass('public.artisan_profiles') IS NOT NULL THEN
    DELETE FROM public.artisan_profiles
    WHERE user_id IN (SELECT id FROM public.users WHERE role <> 'ADMIN');
  END IF;
  IF to_regclass('public.client_profiles') IS NOT NULL THEN
    DELETE FROM public.client_profiles
    WHERE user_id IN (SELECT id FROM public.users WHERE role <> 'ADMIN');
  END IF;
END $$;

DELETE FROM public.users WHERE role <> 'ADMIN';
COMMIT;
SQL

echo "[2/3] Nettoyage Redis..."
for pattern in 'otp:*' 'auth:pin:*'; do
  docker_compose exec -T redis sh -c \
    'redis-cli -a "$REDIS_PASSWORD" --scan --pattern "$1" | while IFS= read -r key; do [ -z "$key" ] || redis-cli -a "$REDIS_PASSWORD" DEL "$key" >/dev/null; done' \
    sh "$pattern"
done

echo "[3/3] Nettoyage MinIO..."
for bucket in "${MINIO_BUCKETS[@]}"; do
  docker run --rm \
    --network "container:${MINIO_CONTAINER}" \
    --entrypoint /bin/sh \
    -e "MC_HOST_fiers=http://${MINIO_ACCESS_KEY}:${MINIO_SECRET_KEY}@127.0.0.1:9000" \
    -e "BUCKET=${bucket}" \
    "$MINIO_MC_IMAGE" \
    -eu -c '
      mc find "fiers/${BUCKET}" | while IFS= read -r object; do
        key="${object#fiers/${BUCKET}/}"
        case "$key" in
          admin/*|admins/*|system/*|config/*) continue ;;
        esac
        mc rm --force "$object" >/dev/null
      done
    '
done

docker_compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "SELECT role, COUNT(*) FROM users GROUP BY role ORDER BY role;"
echo "[DONE] Reset de développement terminé. Aucun schéma ni volume n'a été supprimé."
