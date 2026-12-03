# Staging jetable de migration

`docker-compose.migration.staging.yml` fournit deux bases isolées pour une
restauration contrôlée : PostgreSQL/PostGIS et MongoDB. Les deux services
utilisent `tmpfs`, n'ont aucun volume persistant et n'exposent leurs ports que
sur `127.0.0.1`. Ils ne doivent jamais recevoir les identifiants ni les
volumes de production.

## Préparer l'environnement

Créer un fichier local ignoré par Git, par exemple `.env.migration.staging`,
avec des valeurs générées uniquement pour cette session :

```text
STAGING_POSTGRES_DB=fiers_migration_staging
STAGING_POSTGRES_USER=fiers_migration
STAGING_POSTGRES_PASSWORD=valeur-aleatoire-temporaire
STAGING_MONGO_DB=fiers_migration_staging
STAGING_MONGO_USER=fiers_migration
STAGING_MONGO_PASSWORD=valeur-aleatoire-temporaire
```

Vérifier la composition sans démarrer les services :

```bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  config --quiet
```

Démarrer le staging uniquement après avoir vérifié que les fichiers de backup
ne contiennent pas de données d'un autre projet :

```bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  up -d
```

## Restaurer les copies

Les chemins de backup doivent être fournis explicitement. Les commandes
ci-dessous supposent que `mongodb.gz` est une archive `mongodump --archive`
compressée et que `postgres.sql.gz` est une sortie `pg_dump` compressée :

```bash
gunzip -c "$POSTGRES_BACKUP" | docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  exec -T postgres psql -U "$STAGING_POSTGRES_USER" -d "$STAGING_POSTGRES_DB"

gunzip -c "$MONGO_BACKUP" | docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  exec -T mongodb mongorestore --archive --gzip --drop \
  --username "$STAGING_MONGO_USER" \
  --password "$STAGING_MONGO_PASSWORD" \
  --authenticationDatabase admin
```

Avant la migration, créer les tables PostgreSQL du modèle TypeORM et vérifier
que les tables `users` et `artisan_profiles` restaurées contiennent les UUID
référencés par MongoDB. Ensuite, exécuter le script uniquement avec une
validation humaine explicite :

```bash
MIGRATION_CONFIRM=YES \
DATABASE_MONGO_URL="mongodb://${STAGING_MONGO_USER}:${STAGING_MONGO_PASSWORD}@127.0.0.1:57017/${STAGING_MONGO_DB}?authSource=admin" \
POSTGRES_HOST=127.0.0.1 \
POSTGRES_PORT=55432 \
POSTGRES_USER="$STAGING_POSTGRES_USER" \
POSTGRES_PASSWORD="$STAGING_POSTGRES_PASSWORD" \
POSTGRES_DB="$STAGING_POSTGRES_DB" \
mise exec -- node services/api/scripts/migrer-mongo-vers-postgres.cjs
```

La sortie doit comparer `source`, `inserted` et `target` pour les quatre
tables. Une seconde exécution doit afficher `inserted: 0` et conserver les
mêmes comptes cibles. Après les contrôles API, mobile et administration,
arrêter le staging :

```bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  down --remove-orphans
```

Une migration réelle n'est pas considérée comme validée tant que la sauvegarde,
la restauration, la comparaison des identifiants et le retour arrière n'ont pas
été observés dans ce staging ou dans un environnement équivalent approuvé.
