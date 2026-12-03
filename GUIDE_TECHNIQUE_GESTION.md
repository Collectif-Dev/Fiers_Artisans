# Guide technique de gestion — Fiers Artisans

Version de référence : 3 décembre 2026

Ce fichier est le guide opérationnel unique pour installer, démarrer, vérifier,
maintenir et publier le monorepo Fiers Artisans. Il décrit les commandes
réellement présentes dans le dépôt au moment de sa rédaction. Il ne remplace
pas les règles d'architecture ou de sécurité :

- AGENTS.md reste le protocole obligatoire de rénovation et de collaboration ;
- SECURITY_ARCHITECTURE.md reste la référence des invariants techniques et de
  sécurité ;
- Git_Team.md contient des conventions historiques et détaillées sur le flux
  d'équipe ; avant de l'appliquer, vérifier le remote réellement configuré avec
  git remote -v ;
- infrastructure/FORMATION_DOCKER_POUR_EQUIPE.md et
  infrastructure/MIGRATION_STAGING.md détaillent certains parcours
  d'infrastructure.

Ce guide ne crée aucune fonctionnalité. Il explique comment utiliser celles qui
existent et signale explicitement les opérations risquées, les prérequis et les
limites connues.

## 1. Règles non négociables

Avant toute commande qui modifie des données, une image Docker, une branche
partagée ou un environnement :

1. vérifier le chemin courant ;
2. vérifier l'état Git ;
3. vérifier l'environnement ciblé ;
4. sauvegarder les données utiles ;
5. lire le script ou la configuration concernée ;
6. prévoir une vérification et un retour arrière ;
7. demander une validation humaine pour une suppression, une migration
   irréversible, une production ou une modification de contrat.

Ne jamais :

- copier un vrai secret dans le dépôt, un ticket, un journal ou une réponse ;
- utiliser un volume de production dans le staging de migration ;
- exécuter le reset de développement sur la production ;
- exécuter une commande de suppression sans vérifier sa cible ;
- utiliser git push --force ; après un rebase, utiliser
  git push --force-with-lease ;
- annoncer qu'un test, un build ou une restauration est valide sans l'avoir
  réellement exécuté ;
- utiliser les valeurs change_me_* en production ;
- activer OTP_DEV_INSPECTOR en production ;
- publier directement sur develop, main, merge ou vers_production.

Les commandes ci-dessous sont données depuis la racine du dépôt, sauf mention
contraire.

~~~bash
cd /chemin/vers/fiers_artisans
git status --short --branch
git remote -v
~~~

## 2. Architecture à connaître

Le dépôt est un monorepo composé de trois applications ou services principaux :

| Chemin | Rôle | Technologie |
| --- | --- | --- |
| services/api | API REST, authentification, données, vérification, notifications, médias et temps réel | NestJS, TypeScript, TypeORM |
| applications/administration | Interface web de gestion | Next.js, React, TypeScript |
| applications/mobile | Application clients et artisans | Flutter, Dart |
| infrastructure | Compose, Nginx, scripts, migrations SQL et sauvegardes | Docker, Bash, PostgreSQL |

### Propriété des données

| Composant | Usage autorisé | Persistance |
| --- | --- | --- |
| PostgreSQL/PostGIS | Source de vérité des utilisateurs, profils, avis, vérifications, portfolios, notifications et journaux | Volume postgres_data |
| Redis | OTP, PIN, limites de débit, verrous et données éphémères | Volume redis_data |
| MinIO | Objets binaires, portfolios, profils et documents | Volume minio_data |
| MongoDB | Ancienne source uniquement pour une migration staging contrôlée | tmpfs jetable dans le Compose de migration |

MongoDB ne fait pas partie de la stack applicative moderne. Le script
services/api/scripts/migrer-mongo-vers-postgres.cjs est un outil de migration
additif et isolé ; il ne doit pas être utilisé comme stockage courant.

### Services Docker

La stack principale contient :

- api : API NestJS sur le port interne 3000 ;
- admin-web : administration Next.js sur le port interne 3002 ;
- postgres : PostgreSQL 16 avec PostGIS ;
- redis : Redis 7 ;
- minio : stockage compatible S3 ;
- nginx : reverse proxy et terminaison HTTPS, utilisé dans le profil de
  production.

Le fichier infrastructure/docker-compose.dev.yml expose les services pour le
développement local :

| Service | URL ou port local | Fonction |
| --- | --- | --- |
| API | http://localhost:3000/api/v1 | API REST |
| Santé API | http://localhost:3000/api/v1/health | Contrôle de disponibilité |
| Swagger | http://localhost:3000/api/docs | Documentation API hors production |
| Administration | http://localhost:3002 | Interface Next.js |
| PostgreSQL | localhost:5434 | Connexion locale uniquement |
| Redis | localhost:6380 | Connexion locale uniquement |
| MinIO API | http://localhost:9002 | API S3 locale |
| MinIO Console | http://localhost:9003 | Interface de gestion des objets |
| Portainer optionnel | https://localhost:9443 | Gestion Docker |

En production, PostgreSQL, Redis et MinIO ne publient pas directement de port.
Le reverse proxy partagé est le seul point d'entrée HTTP(S).

## 3. Prérequis

### Outils généraux

Les versions attendues dans les fichiers actuels sont :

- Node.js : >= 22 et < 23 ;
- npm : >= 10 ;
- Docker Engine avec le plugin Docker Compose ;
- Git ;
- Flutter et Dart pour l'application mobile ;
- Java 17 pour la chaîne Android mobile ;
- ripgrep, jq, curl, make, Python 3 et les outils de compilation pour le
  script d'installation système.

La configuration Android actuelle utilise notamment Gradle 9.5.0, Android
Gradle Plugin 9.3.1 et Kotlin 2.4.20. Utiliser la version Flutter validée par
l'équipe ; le suivi de rénovation mentionne Flutter 3.50.1.

### Installer les outils avec le script fourni

Le script installe soit les outils système, soit les outils du compte courant.
Les deux modes sont séparés volontairement.

Installation système, avec privilèges administrateur :

~~~bash
sudo infrastructure/scripts/installer-environnement-dev.sh --system
~~~

Cette commande installe Docker Engine, Compose, Git, curl, jq, ripgrep,
Python et les bibliothèques de compilation. Elle ajoute l'utilisateur normal
au groupe docker. Ouvrir ensuite une nouvelle session et vérifier :

~~~bash
docker --version
docker compose version
docker run --rm hello-world
~~~

Installation dans le compte utilisateur :

~~~bash
infrastructure/scripts/installer-environnement-dev.sh --user
~~~

Cette commande installe nvm, Node LTS, pnpm, yarn, uv, Python 3.11 à 3.13 et
des outils Python. Ouvrir une nouvelle session puis vérifier :

~~~bash
node -v
npm -v
pnpm -v
yarn -v
uv --version
python3.12 --version
~~~

Le script télécharge des composants depuis Internet. Vérifier les URLs et la
politique de l'environnement avant une exécution sur un serveur sensible.

## 4. Première configuration locale

### Variables backend et Docker

Créer le fichier local ignoré par Git :

~~~bash
cp .env.example .env
~~~

Modifier au minimum :

- POSTGRES_PASSWORD ;
- REDIS_PASSWORD ;
- MINIO_ACCESS_KEY ;
- MINIO_SECRET_KEY ;
- JWT_SECRET ;
- JWT_REFRESH_SECRET ;
- ADMIN_PHONE ;
- ADMIN_PIN ;
- PORTAINER_ADMIN_PASSWORD si Portainer est utilisé.

En développement, les valeurs change_me_* permettent le démarrage avec
avertissement. Elles sont refusées pour les secrets obligatoires en production.
Ne jamais commiter .env.

Les ports locaux sont ceux de la machine hôte :

- PostgreSQL : POSTGRES_HOST=localhost et POSTGRES_PORT=5434 ;
- Redis : REDIS_HOST=localhost et REDIS_PORT=6380 ;
- MinIO : MINIO_ENDPOINT=localhost et MINIO_PORT=9002.

Dans un conteneur, les services se joignent par leur nom et leur port interne :
postgres:5432, redis:6379 et minio:9000. Le Compose applique ces
remplacements pour l'API.

### Variables Flutter

Créer la configuration mobile :

~~~bash
cp applications/mobile/.env.example applications/mobile/.env
~~~

Renseigner API_HOST_MOBILE avec l'adresse LAN du poste lorsque l'application
tourne sur un téléphone physique. Pour un navigateur local, API_HOST_WEB peut
rester vide afin d'utiliser automatiquement l'hôte courant.

Ne jamais mettre une adresse de production, un jeton ou une clé privée dans un
fichier de configuration mobile commité.

### Installer les dépendances

Backend :

~~~bash
cd services/api
npm ci
cd ../..
~~~

Administration :

~~~bash
cd applications/administration
npm ci
cd ../..
~~~

Mobile :

~~~bash
cd applications/mobile
flutter pub get
cd ../..
~~~

Utiliser npm ci après un changement de package-lock.json. Ne pas remplacer
npm ci par npm install dans une validation reproductible sans raison
documentée.

### Secret Firebase local

Le Compose de développement monte le fichier local suivant en lecture seule :

~~~text
.secrets/firebase/fiers-artisant-firebase-adminsdk.json
~~~

Ce fichier doit être fourni localement, ignoré par Git et ne doit jamais être
copié dans la documentation. Son absence peut empêcher le fonctionnement des
notifications FCM selon la configuration utilisée.

## 5. Démarrer et arrêter l'environnement

### Vérifier la configuration sans démarrer

Commande recommandée depuis la racine :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  config --quiet
~~~

La commande résout les variables et vérifie que le YAML Compose est valide.
Elle ne démarre aucun service.

Pour inclure la configuration Portainer :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  -f infrastructure/docker-compose.portainer.yml \
  config --quiet
~~~

### Construire et démarrer la stack de développement

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  up -d --build
~~~

Cette commande construit les images applicatives et démarre les services. Le
profil prod-only de Nginx reste désactivé par l'override de développement.

Pour démarrer Portainer en plus :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  -f infrastructure/docker-compose.portainer.yml \
  up -d --build
~~~

### Observer l'état et les journaux

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  ps

docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  logs -f api admin-web
~~~

ps affiche l'état, le statut de santé et les ports. logs -f suit les journaux
en temps réel. Pour limiter la sortie :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  logs --tail=200 api
~~~

### Redémarrer ou reconstruire un service

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  restart api

docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  up -d --build api admin-web
~~~

Après une modification backend, le Compose de développement exécute un build
puis start:prod dans le conteneur API. Un redémarrage explicite est utile après
un lot de code ou une modification de configuration.

### Arrêter sans supprimer les données

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  down --remove-orphans
~~~

Cette commande arrête et retire les conteneurs et réseaux du projet, mais
préserve les volumes nommés.

Ne pas utiliser docker compose down -v sauf si la suppression des volumes est
explicitement validée. Les volumes contiennent PostgreSQL, Redis et MinIO.

## 6. Commandes de développement par application

### Backend NestJS

Depuis services/api :

~~~bash
npm run start
npm run start:dev
npm run start:debug
npm run start:prod
npm run build
npm run test
npm run test:watch
npm run test:cov
npm run test:e2e
~~~

Fonction de chaque commande :

| Commande | Fonction |
| --- | --- |
| npm run start | Démarre NestJS sans mode watch |
| npm run start:dev | Redémarre l'API après modification du code |
| npm run start:debug | Mode watch avec débogueur Node |
| npm run start:prod | Exécute dist/main après build |
| npm run build | Compile TypeScript dans dist |
| npm run test | Lance les tests Jest |
| npm run test:watch | Relance Jest après les modifications |
| npm run test:cov | Produit un rapport de couverture |
| npm run test:e2e | Lance la configuration Jest e2e |

Attention : npm run lint exécute ESLint avec --fix et peut modifier le code.
Pour un contrôle non mutatif, exécuter :

~~~bash
cd services/api
npx eslint "{src,apps,libs,test}/**/*.ts"
~~~

Le formatage automatique existant est :

~~~bash
npm run format
~~~

Il réécrit les fichiers TypeScript concernés. Vérifier ensuite git diff.

L'API expose le préfixe /api/v1. En développement, Swagger est disponible sur
/api/docs et le contrôle de santé sur /api/v1/health. Swagger n'est pas monté
en production.

### Administration Next.js

Depuis applications/administration :

~~~bash
npm run dev
npm run lint
npm run build
npm run start
~~~

| Commande | Fonction |
| --- | --- |
| npm run dev | Démarre Next.js en développement sur le port 3002 |
| npm run lint | Vérifie le code avec ESLint |
| npm run build | Produit le build Next.js de production |
| npm run start | Sert le build sur le port 3002 |

Le Compose utilise par défaut un mode stable qui construit puis démarre
l'administration. Pour travailler activement sur les pages avec next dev,
définir ADMIN_WEB_STABLE_MODE=false dans .env avant de recréer le service.

### Application Flutter

Depuis applications/mobile :

~~~bash
flutter pub get
flutter analyze
flutter test
flutter run
flutter build apk --debug
flutter build apk --release
~~~

Fonction de chaque commande :

- flutter pub get installe les dépendances du pubspec.lock ;
- flutter analyze effectue l'analyse statique ;
- flutter test lance les tests Dart et Flutter ;
- flutter run démarre l'application sur un appareil ou navigateur disponible ;
- flutter build apk --debug produit un APK de validation ;
- flutter build apk --release produit un APK de distribution et nécessite la
  configuration de signature attendue par l'équipe.

Vérifier API_HOST_MOBILE sur un téléphone réel. Le téléphone doit pouvoir
joindre le port 3000 du poste de développement sur le réseau local.

## 7. Validation avant une PR

### Validation complète fournie

Depuis la racine :

~~~bash
infrastructure/scripts/validate-mr.sh
~~~

Le script :

1. exécute check-contracts-sync.sh ;
2. lance les tests unitaires backend en mode séquentiel ;
3. construit le backend ;
4. lance le lint et le build de l'administration si node_modules existe ;
5. lance flutter analyze et flutter test si Flutter est disponible.

Le script n'installe rien automatiquement. Une dépendance manquante est
signalée comme un échec. Il ne lance pas automatiquement les tests e2e, le
build APK, la restauration d'une sauvegarde ou une validation de production.
Ces contrôles doivent être lancés séparément quand ils sont concernés.

### Vérifier les contrats entre les applications

~~~bash
infrastructure/scripts/check-contracts-sync.sh
~~~

Ce script compare de manière pragmatique :

- les modules backend ;
- les modèles et repositories Flutter ;
- les types et le client API de l'administration ;
- les routes REST consommées ;
- les statuts et enums connus ;
- le WebSocket de visibilité cartographique ;
- le flux SSE de l'administration.

Une modification d'endpoint, de payload, de statut ou de nom de champ doit être
vérifiée dans les trois couches avant la PR.

### Contrôles manuels additionnels

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  config --quiet

curl --fail http://localhost:3000/api/v1/health
curl --fail http://localhost:3002
~~~

Exécuter aussi le test ou le build réellement concerné. Une documentation
technique ne transforme pas un contrôle non exécuté en contrôle réussi.

## 8. PostgreSQL, migrations et schéma

### Règles de propriété

PostgreSQL est la source de vérité. Redis ne doit pas devenir une base métier.
MinIO conserve les fichiers, tandis que PostgreSQL conserve les références et
les métadonnées.

En développement, TypeORM utilise synchronize lorsque NODE_ENV n'est pas
production. En production, synchronize doit rester désactivé. Les migrations
TypeORM sont activées uniquement lorsque RUN_DB_MIGRATIONS=true.

Ne jamais activer synchronize en production pour corriger un schéma. Préparer
une migration additive, la tester en staging, vérifier les consommateurs puis
la déployer selon la procédure approuvée.

### Exécuter une migration TypeORM en environnement contrôlé

La configuration de l'API charge les fichiers de services/api/src/database/migrations.
Pour demander à l'API de les exécuter au démarrage dans un environnement
contrôlé :

~~~bash
RUN_DB_MIGRATIONS=true \
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  up -d --build api
~~~

Avant cette commande, vérifier l'environnement, le backup et le plan de retour
arrière. Ne pas l'utiliser comme raccourci pour supprimer une colonne ou une
table.

### Exécuter un fichier SQL versionné

Les fichiers infrastructure/postgres/migrations sont des migrations SQL
distinctes. Dans la stack locale :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  exec -T postgres \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < infrastructure/postgres/migrations/20260628_search_perf_hardening.sql
~~~

Lire le fichier avant exécution. Une migration SQL ne doit pas être exécutée
deux fois si elle n'est pas idempotente. Vérifier le résultat avec une requête
de lecture et conserver la sortie utile.

### Staging jetable MongoDB vers PostgreSQL

Ce parcours est réservé à une migration historique. Il exige un fichier
.env.migration.staging local et temporaire, avec des identifiants fictifs.

Vérifier la configuration :

~~~bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  config --quiet
~~~

Démarrer les bases temporaires :

~~~bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  up -d
~~~

Restaurer uniquement des copies validées :

~~~bash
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
~~~

Lancer ensuite la copie additive uniquement après validation humaine :

~~~bash
MIGRATION_CONFIRM=YES \
DATABASE_MONGO_URL="mongodb://$STAGING_MONGO_USER:$STAGING_MONGO_PASSWORD@127.0.0.1:57017/$STAGING_MONGO_DB?authSource=admin" \
POSTGRES_HOST=127.0.0.1 \
POSTGRES_PORT=55432 \
POSTGRES_USER="$STAGING_POSTGRES_USER" \
POSTGRES_PASSWORD="$STAGING_POSTGRES_PASSWORD" \
POSTGRES_DB="$STAGING_POSTGRES_DB" \
node services/api/scripts/migrer-mongo-vers-postgres.cjs
~~~

Le script lit notifications, activity_logs, portfolio_items et media_files.
Il vérifie les UUID, écrit dans une transaction PostgreSQL, utilise
ON CONFLICT DO NOTHING et affiche source, inserted et target. Une seconde
exécution doit être idempotente avec inserted à zéro.

Arrêter le staging après les vérifications :

~~~bash
docker compose \
  --env-file .env.migration.staging \
  -f infrastructure/docker-compose.migration.staging.yml \
  down --remove-orphans
~~~

Ce script ne supprime pas MongoDB. La suppression de la source est une décision
distincte qui exige sauvegarde, comparaison des identifiants, test des
consommateurs et validation humaine.

## 9. Sauvegardes et restauration

### Sauvegarde de la stack moderne

Le script infrastructure/scripts/backup.sh sauvegarde :

- PostgreSQL avec pg_dump compressé ;
- les buckets MinIO portfolio, documents et profiles ;
- Redis avec un snapshot RDB.

Exécuter avec les secrets déjà exportés, sans les afficher :

~~~bash
export POSTGRES_USER=fiers_artisans
export POSTGRES_DB=fiers_artisans
export REDIS_PASSWORD='valeur-locale'
export MINIO_ACCESS_KEY='valeur-locale'
export MINIO_SECRET_KEY='valeur-locale'
infrastructure/scripts/backup.sh
~~~

Le répertoire par défaut est /opt/fiers-artisans/backups. Il peut être changé
avec BACKUP_ROOT. La rétention par défaut est de 7 jours et peut être changée
avec BACKUP_RETENTION_DAYS.

Le script imprime le chemin de sortie mais pas les secrets. Vérifier que le
répertoire est protégé, chiffré selon la politique d'exploitation et
effectivement restaurable. Une sauvegarde jamais restaurée n'est pas une preuve
de restauration.

### Vérifier les sauvegardes

Pour PostgreSQL, inspecter une copie sans la restaurer en production :

~~~bash
gunzip -c /chemin/postgres.sql.gz | head -n 40
~~~

Pour une preuve réelle, restaurer dans le staging jetable prévu et vérifier les
comptes, les tables et les identifiants. Pour MinIO, vérifier les objets dans
une instance séparée. Pour Redis, vérifier que le fichier dump.rdb est lisible
par une instance temporaire.

### Restaurer

La restauration est une opération à risque. Avant de l'exécuter :

1. arrêter les écritures ou définir une fenêtre de maintenance ;
2. produire une sauvegarde de l'état courant ;
3. identifier précisément la cible ;
4. tester la commande dans un environnement jetable ;
5. obtenir la validation humaine ;
6. vérifier l'application et les contrats après restauration.

Ne jamais restaurer une archive dans un volume de production sans plan de
retour arrière approuvé.

## 10. Scripts d'infrastructure

### installer-environnement-dev.sh

Rôle : installer les prérequis système ou utilisateur.

~~~bash
sudo infrastructure/scripts/installer-environnement-dev.sh --system
infrastructure/scripts/installer-environnement-dev.sh --user
infrastructure/scripts/installer-environnement-dev.sh --help
~~~

Ne pas lancer le mode système sans vérifier la distribution, l'utilisateur
cible et la possibilité d'ajouter l'utilisateur au groupe docker.

### validate-mr.sh

Rôle : exécuter la validation locale multi-couches avant une PR.

~~~bash
infrastructure/scripts/validate-mr.sh
~~~

Code de sortie non nul : au moins un contrôle a échoué ou un prérequis manque.
Lire toute la sortie et distinguer une dépendance absente d'une vraie régression.

### check-contracts-sync.sh

Rôle : repérer les désynchronisations backend, Flutter et administration.

~~~bash
infrastructure/scripts/check-contracts-sync.sh
~~~

Le script repose sur des références textuelles et structurelles pragmatiques.
Un résultat positif ne remplace pas un test d'intégration du parcours modifié.

### backup.sh

Rôle : produire une sauvegarde PostgreSQL, Redis et MinIO.

~~~bash
infrastructure/scripts/backup.sh
BACKUP_ROOT=/chemin/prive infrastructure/scripts/backup.sh
~~~

Les variables de connexion et les secrets doivent être présentes dans
l'environnement du processus. Ne pas les mettre dans la commande visible si le
terminal ou l'historique est partagé.

### reset_clean_environment.sh

Rôle : nettoyer les données dynamiques d'un environnement de développement.

Simulation sans suppression :

~~~bash
infrastructure/scripts/reset_clean_environment.sh
infrastructure/scripts/reset_clean_environment.sh --dry-run
infrastructure/scripts/reset_clean_environment.sh --guide
~~~

Exécution destructive, uniquement après sauvegarde et validation :

~~~bash
RESET_CLEAN_ENVIRONMENT_ALLOWED=true \
infrastructure/scripts/reset_clean_environment.sh --execute
~~~

Le script demande ensuite la saisie exacte RESET-OK. Il refuse les
environnements dont NODE_ENV, APP_ENV, ENVIRONMENT ou STAGE valent production
ou prod. Il supprime les données dynamiques non administrateur dans PostgreSQL,
les clés OTP et PIN connues dans Redis et les objets MinIO hors préfixes
administratifs, mais conserve le schéma, les migrations, les catégories, les
comptes administrateurs et les volumes Docker.

### clean-docker.sh

Rôle : nettoyer les conteneurs arrêtés, les images inutilisées, les réseaux
orphelins, le cache de build et les volumes anonymes orphelins.

Nettoyage standard :

~~~bash
infrastructure/scripts/clean-docker.sh
~~~

Nettoyage agressif des images inutilisées :

~~~bash
infrastructure/scripts/clean-docker.sh --all
~~~

Le script ne supprime jamais les volumes nommés postgres_data, redis_data,
minio_data et portainer_data. Il peut toutefois arrêter la stack après une
confirmation interactive et supprimer des ressources Docker inutilisées. Lire
la liste affichée avant de confirmer.

### generate-portainer-stack.sh

Rôle : générer une stack Compose aplatie pour Portainer.

~~~bash
infrastructure/scripts/generate-portainer-stack.sh
~~~

Le script exige .env, résout la configuration et produit
infrastructure/stack.portainer-managed.yml. Le fichier généré peut contenir des
valeurs issues de .env : il est ignoré par Git et ne doit pas être commité,
copié dans un rapport ou envoyé à un tiers.

### deploy.sh

Rôle : effectuer un déploiement Compose prod-like sur une machine configurée.

Variables importantes :

~~~bash
DEPLOY_DIR=/opt/fiers-artisans
ENV_FILE=.env
COMPOSE_FILE=infrastructure/docker-compose.yml
ADMIN_PUBLIC_URL=https://admin.example.com/
API_HEALTH_URL=https://api.example.com/health
~~~

Exécution :

~~~bash
DEPLOY_DIR=/opt/fiers-artisans \
ENV_FILE=.env \
COMPOSE_FILE=infrastructure/docker-compose.yml \
infrastructure/scripts/deploy.sh
~~~

Le script vérifie .env, tire les images, construit api et admin-web, redémarre
les services applicatifs, redémarre Nginx, supprime les images dangling et
affiche l'état Compose. Il ne remplace pas une procédure de release, une
validation de migration, un backup ou une approbation de production.

Ne pas lancer deploy.sh sur une machine de production sans validation humaine,
fenêtre de changement, backup et procédure de retour arrière.

## 11. Portainer et MinIO

### Portainer

Démarrer Portainer avec la stack dédiée :

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  -f infrastructure/docker-compose.portainer.yml \
  up -d portainer
~~~

Ouvrir https://localhost:9443 et créer le compte administrateur lors de la
première connexion. Utiliser un mot de passe local dédié et ne pas le réutiliser
pour les autres services.

### MinIO

En développement, ouvrir http://localhost:9003 avec MINIO_ACCESS_KEY et
MINIO_SECRET_KEY. Les buckets attendus sont portfolio, documents et profiles,
sauf changement explicite de .env.

Les fichiers de l'application doivent être référencés dans PostgreSQL. Ne pas
supprimer un objet MinIO isolément sans vérifier la référence media_files.

## 12. Diagnostic rapide

### Un service ne démarre pas

~~~bash
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  ps

docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  logs --tail=200 api postgres redis minio
~~~

Puis vérifier :

- .env existe et ne contient pas un port déjà utilisé ;
- Docker est démarré ;
- les healthchecks sont verts ;
- les secrets obligatoires sont présents ;
- le fichier Firebase local est disponible si FCM est utilisé ;
- les volumes appartiennent au bon projet Compose.

### L'API répond mais une fonctionnalité échoue

1. appeler /api/v1/health ;
2. consulter les logs API sans diffuser de données sensibles ;
3. vérifier le statut HTTP et le payload réel ;
4. vérifier les contrats avec check-contracts-sync.sh ;
5. reproduire avec les tests du module ;
6. vérifier PostgreSQL, Redis ou MinIO selon le domaine ;
7. ne pas modifier la logique métier avant d'avoir identifié la cause.

### Un port est déjà utilisé

~~~bash
ss -ltnp | grep -E ':(3000|3002|5434|6380|9002|9003|9443)\b'
~~~

Arrêter uniquement le processus identifié ou changer le port dans la
configuration locale après avoir vérifié les consommateurs.

### La build mobile échoue

~~~bash
flutter doctor -v
flutter pub get
flutter clean
flutter pub get
flutter analyze
~~~

flutter clean supprime les artefacts de build locaux de l'application mobile,
pas les volumes Docker ni les données PostgreSQL. Vérifier ensuite Java 17,
Android SDK, NDK et les propriétés Flutter locales.

### Une migration échoue

Ne pas relancer immédiatement en production. Conserver le message d'erreur,
vérifier si la transaction a été annulée, restaurer la cible dans un staging,
comparer les identifiants et déterminer si la migration est relançable. Pour
le script MongoDB, vérifier MIGRATION_CONFIRM, les UUID et les quatre tables
cibles.

## 13. Gestion Git et pull request

### Vérifier le dépôt avant de travailler

~~~bash
git status --short --branch
git branch --show-current
git branch -vv
git remote -v
git log -1 --oneline --decorate
~~~

git status affiche les modifications de travail. git branch -vv affiche le
suivi d'une branche distante. git remote -v confirme la plateforme réellement
utilisée. Ne pas supposer que origin désigne GitLab ou GitHub sans vérifier.

### Créer une branche

Depuis develop à jour :

~~~bash
git switch develop
git fetch origin
git pull --ff-only origin develop
git switch -c chore/documentation-technique
~~~

Pour une branche déjà créée localement :

~~~bash
git switch chore/documentation-technique
git status --short --branch
~~~

Ne pas créer une branche de travail avec un état sale non compris. Si des
modifications locales doivent être conservées, les identifier avant un
changement de branche.

### Enregistrer uniquement les fichiers voulus

~~~bash
git status --short
git diff -- GUIDE_TECHNIQUE_GESTION.md
git add GUIDE_TECHNIQUE_GESTION.md
git diff --cached --check
git diff --cached -- GUIDE_TECHNIQUE_GESTION.md
git commit -m "docs: ajouter le guide technique de gestion"
~~~

git diff --check repère les espaces et erreurs de patch. git diff --cached
permet de vérifier que le commit ne contient pas les changements d'un autre
lot. Ne pas utiliser git add . dans un espace de travail déjà modifié sans
contrôler précisément la liste.

### Synchroniser avant la PR

~~~bash
git fetch origin
git rebase origin/develop
~~~

En cas de conflit :

~~~bash
git status
git add chemin/du/fichier-resolu
git rebase --continue
~~~

Pour annuler entièrement le rebase en cours :

~~~bash
git rebase --abort
~~~

Après un rebase déjà publié, pousser avec protection :

~~~bash
git push --force-with-lease origin nom-de-branche
~~~

### Publier la branche

Pour une première publication :

~~~bash
git push --set-upstream origin nom-de-branche
~~~

Pour les publications suivantes :

~~~bash
git push
~~~

Le push publie les commits, pas les modifications non commitées. Toujours
vérifier git status après le commit et avant le push.

### Créer la PR vers develop

Sur la plateforme indiquée par git remote -v :

1. choisir la branche publiée comme source ;
2. choisir develop comme cible ;
3. vérifier la liste des fichiers et le diff ;
4. renseigner les contrôles exécutés ;
5. signaler les contrôles non exécutés et les risques résiduels ;
6. demander la revue ;
7. ne pas fusionner directement dans une branche protégée.

Description minimale recommandée :

~~~markdown
## Objectif
Décrire la seule intention de la branche.

## Changements
- fichiers et comportements concernés ;
- contrats modifiés ou conservés ;
- dépendances ou migrations concernées.

## Vérifications exécutées
- commande : résultat ;
- commande : résultat.

## Vérifications non exécutées
- commande : raison et risque résiduel.

## Retour arrière
Décrire comment annuler ou désactiver le changement.
~~~

### Après fusion

~~~bash
git switch develop
git pull --ff-only origin develop
git branch -d nom-de-branche
git push origin --delete nom-de-branche
~~~

La suppression distante doit être faite seulement si la politique d'équipe
l'autorise et si la PR est réellement fusionnée ou abandonnée.

## 14. Sécurité et secrets

Les fichiers et emplacements sensibles comprennent :

- .env ;
- applications/mobile/.env ;
- .secrets/ ;
- certificats et clés Nginx ;
- compte Firebase Admin ;
- clés JWT ;
- mots de passe PostgreSQL, Redis, MinIO, Portainer et fournisseurs OTP.

Contrôler les fichiers ignorés :

~~~bash
git check-ignore -v .env applications/mobile/.env .secrets
git status --short --ignored
~~~

Si un secret est exposé :

1. ne pas le recopier dans un ticket ou un rapport ;
2. le révoquer ou le renouveler immédiatement ;
3. rechercher uniquement les noms ou empreintes nécessaires, pas le secret
   complet ;
4. corriger l'origine de l'exposition ;
5. documenter l'incident sans reproduire la valeur.

Les journaux Docker peuvent contenir des données sensibles. Utiliser
docker compose logs --tail et redacter toute sortie avant partage.

## 15. Retour arrière et récupération

### Code local non commité

Avant d'abandonner un fichier, vérifier le diff et demander confirmation :

~~~bash
git diff -- chemin/du/fichier
git status --short
~~~

Ne pas utiliser git checkout . ou git reset --hard dans un espace de travail
partagé sans validation explicite. Ces commandes peuvent supprimer des travaux
locaux irrécupérables.

### Commit déjà publié

Préférer un nouveau commit correctif. Pour un rebase nécessaire, utiliser
force-with-lease et vérifier que personne n'a poussé entre-temps.

### Service Docker

Pour revenir à une image ou un commit connu :

1. identifier le tag ou commit cible ;
2. vérifier le diff et les variables ;
3. reconstruire dans un environnement de validation ;
4. sauvegarder les données ;
5. redémarrer uniquement les services concernés ;
6. vérifier /health, les logs et les parcours critiques.

### Migration

Une migration de données exige une sauvegarde et un plan de restauration avant
son démarrage. Une transaction SQL ne suffit pas à restaurer un fichier MinIO,
un événement externe ou une modification d'une autre base.

## 16. Checklist quotidienne

### Début de journée

~~~bash
git status --short --branch
git fetch origin
git log --oneline --decorate -5
docker compose ps
~~~

### Avant une modification backend, mobile ou admin

~~~bash
infrastructure/scripts/check-contracts-sync.sh
~~~

Lire les consommateurs de la route, du champ ou du statut avant de changer le
contrat.

### Avant une PR

~~~bash
git diff --check
infrastructure/scripts/validate-mr.sh
docker compose \
  --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml \
  config --quiet
git status --short --branch
git log origin/develop..HEAD --oneline
~~~

Le dernier affichage permet de voir les commits de la branche qui ne sont pas
encore dans develop. Ajouter explicitement les contrôles mobile APK, e2e,
migrations ou restauration lorsqu'ils sont concernés.

## 17. Référence de commandes rapides

~~~bash
# État Git
git status --short --branch
git branch -vv
git remote -v

# Dépendances
(cd services/api && npm ci)
(cd applications/administration && npm ci)
(cd applications/mobile && flutter pub get)

# Démarrage local
docker compose --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml up -d --build

# État et logs
docker compose --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml ps
docker compose --env-file .env \
  -f infrastructure/docker-compose.yml \
  -f infrastructure/docker-compose.dev.yml logs --tail=200 api

# Validation
infrastructure/scripts/check-contracts-sync.sh
infrastructure/scripts/validate-mr.sh

# Tests applicatifs
(cd services/api && npm run test && npm run build)
(cd applications/administration && npm run lint && npm run build)
(cd applications/mobile && flutter analyze && flutter test)

# Sauvegarde et nettoyage prudent
infrastructure/scripts/backup.sh
infrastructure/scripts/reset_clean_environment.sh --dry-run
infrastructure/scripts/clean-docker.sh

# Branche et publication
git fetch origin
git rebase origin/develop
git push --set-upstream origin nom-de-branche
~~~

## 18. État et limites de ce guide

Ce guide décrit les fichiers et scripts présents au 3 décembre 2026. Il ne
prétend pas confirmer :

- qu'un serveur de production est accessible ;
- qu'une sauvegarde réelle existe ou a été restaurée ;
- qu'un secret local est correct ;
- qu'un fournisseur externe OTP, FCM ou MinIO répond ;
- qu'un build ou un test passe sans exécution ;
- qu'un contrat ancien n'est plus consommé par une version distribuée.

Après toute modification de commande, de port, de variable, de service, de
route, de dépendance ou de procédure, mettre ce fichier à jour dans la même
branche. Toute commande documentée doit rester alignée avec le script réel.

### Rapport de maintenance à fournir

Pour tout lot d'exploitation ou de rénovation, conserver :

- comportement ou service préservé ;
- fonctionnalité retirée, si applicable ;
- fichiers modifiés ;
- dépendances et services concernés ;
- contrats temporaires ;
- commandes réellement exécutées et résultats ;
- contrôles non exécutés ;
- risques résiduels ;
- prochaine étape unique.

La qualité de la gestion se mesure à la capacité de reproduire une opération,
de vérifier son résultat et de revenir en arrière sans perdre de données.
