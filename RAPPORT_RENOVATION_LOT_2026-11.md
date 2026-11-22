# Rapport de rénovation — lot de réduction des fonctionnalités abandonnées

Date du contrôle : 22 novembre 2026
Branche : `codex/renovation-complete`
Publication, push et déploiement : non effectués.

## Comportement conservé

- L'authentification, les profils client et artisan, la vérification, la recherche géographique, les favoris, les avis, le portfolio, les médias, les notifications et les journaux d'activité restent présents.
- La visibilité publique d'un artisan dépend de l'activité du compte et de la disponibilité déclarée. Le champ historique `is_subscription_active` reste exposé là où un ancien contrat le consomme, mais ne filtre plus la recherche.
- Le WebSocket de visibilité cartographique reste conservé. Le WebSocket du chat n'est chargé que dans la pile legacy.
- Les contrats encore susceptibles d'être consommés par une ancienne APK ne sont pas renommés brutalement.

## Preuve de compatibilité APK

L'audit de l'étape 1 n'a trouvé qu'une version de code mobile : `1.0.0+1`, déclarée dans `Fiers Artisans/pubspec.yaml` sur toutes les branches distantes inspectées. Aucun APK/AAB, tag Git, release GitHub, mécanisme de version minimale ou fenêtre de support n'est présent dans le dépôt ou dans les artefacts locaux contrôlés.

Le snapshot `origin/develop` (`0d217b2`, 21 novembre 2026) démontre néanmoins que cette version de code consommait encore les routes et clients du chat, du paiement manuel et de l'abonnement. La branche de rénovation retire ces consommateurs de l'UI active, mais laisse les contrats backend dans l'overlay legacy jusqu'à confirmation humaine. Il est interdit d'en déduire que `1.0.0+1` est la dernière APK effectivement distribuée.

## Fonctionnalités retirées de la pile moderne

- Écrans, modèles, fournisseurs et dépôts mobiles du chat, du paiement manuel et des abonnements payants.
- Pages et statistiques d'abonnement/paiement de l'administration.
- Routes modernes de chat, paiements manuels, abonnements, preuves de paiement et métriques Prometheus.
- Indicateur de santé du bucket des preuves de paiement.
- Services Grafana et Prometheus, leurs fichiers de configuration et leurs volumes Compose.
- Schémas Mongo des notifications, journaux, portfolio et médias, remplacés par des entités PostgreSQL et une migration additive.

La compatibilité historique est isolée dans `docker-compose.legacy.yml` et `docker-compose.legacy.dev.yml`, avec `LEGACY_FEATURES_ENABLED=true`. La pile `docker-compose.yml` + `docker-compose.dev.yml` utilise explicitement `LEGACY_FEATURES_ENABLED=false`.

## Fichiers et dépendances

- 190 fichiers de code et de configuration modifiés par rapport à `origin/develop` au dernier contrôle, hors rapports de suivi : 3 109 lignes ajoutées et 12 421 lignes supprimées.
- La dépendance directe `prom-client` a été supprimée.
- Les dépendances backend et administration ont été mises à jour avec leurs lockfiles régénérés sous Node 22.23.4.
- Les mises à jour transitoires compatibles ont supprimé les vulnérabilités critiques de l'API. La surcharge `js-yaml` a été actualisée vers `4.3.2` avec lockfile régénéré ; l'audit production backend est maintenant à 8 alertes sans critique. L'audit production de l'administration est à 0 alerte.
- Le lint backend complet est conforme : 0 erreur et 0 avertissement après typage des adaptateurs legacy et annotation locale des doubles dynamiques de test. Les tests de compatibilité restent exécutés ; aucun code métier legacy n'a été supprimé dans ce lot.
- Le script de migration MongoDB -> PostgreSQL valide maintenant les UUID, compte les insertions réelles, vérifie les identifiants cibles et produit un bilan JSON source/inséré/cible. Ses refus préalables sans `MIGRATION_CONFIRM=YES` ou sans `DATABASE_MONGO_URL` ont été vérifiés sous Node 22.23.4.
- Un Compose de migration staging jetable a été ajouté : PostgreSQL/PostGIS et MongoDB utilisent `tmpfs`, des ports localhost et aucun volume persistant. La configuration passe `docker compose config --quiet` ; aucun démarrage ni restauration réelle n'a été prétendu.

### Audit de sécurité résiduel

Après la mise à jour de `js-yaml` vers `4.3.2`, `npm audit --omit=dev` signale 8 alertes de production. Chaque alerte est tracée ci-dessous ; aucune correction majeure ou rétrogradation n'est appliquée sans test de contrat.

| Paquet | Sévérité | Chaîne observée | Décision |
|---|---|---|---|
| `brace-expansion` | élevée | transitif de `glob` chargé par TypeORM | Traiter avec la montée majeure de TypeORM ou la suppression du legacy ; reporté |
| `glob` | modérée | dépendance de TypeORM `0.3.31` | La correction proposée est TypeORM `1.1.3`, saut majeur à tester séparément |
| `minimatch` | modérée | transitif de `glob`/TypeORM | Même décision que `glob` |
| `typeorm` | modérée | dépendance directe `0.3.31` | Ne pas monter en `1.1.3` avant validation des modules NestJS, migrations et anciennes routes |
| `minio` | élevée | dépendance directe `8.0.7` | MinIO reste requis par l'architecture cible ; l'audit propose une rétrogradation majeure, refusée sans test de stockage |
| `query-string` | élevée | transitif de MinIO | Traiter avec une version MinIO corrigée ou une stratégie de remplacement validée |
| `decode-uri-component` | élevée | transitif de `query-string`/MinIO | Même décision que `query-string` |
| `stream-json` | modérée | transitif de MinIO | Même décision que `query-string` |

## Infrastructure et mesures avant/après

| Mesure | Avant | État actuel |
|---|---:|---:|
| Services persistants définis par la pile principale | 9 | 5 en développement moderne |
| MongoDB dans la pile principale | oui | legacy uniquement |
| Prometheus/Grafana dans la pile principale | oui | supprimés |
| Endpoint `/api/v1/metrics` | présent | 404 en mode moderne |
| Routes chat/paiement/abonnement dans la pile moderne | présentes | 404 en mode moderne |
| Tables PostgreSQL paiement/chat dans la base locale moderne | non vérifié | aucune détectée |
| Tables PostgreSQL de contenu migré | Mongo | `activity_logs`, `media_files`, `notifications`, `portfolio_items` |
| Services modernes sains au dernier contrôle | — | API, admin, PostgreSQL, Redis, MinIO |

## Vérifications exécutées

- Backend : 7 suites / 23 tests unitaires passés.
- Backend E2E : 3 suites / 18 tests passés.
- Backend : build NestJS passé.
- Backend : lint TypeScript complet passé sans correction automatique, 0 erreur et 0 avertissement.
- Administration : lint passé sans erreur ni avertissement.
- Administration : build Next.js 16.4.6 passé, routes générées vérifiées.
- Administration Docker : image reconstruite ; conteneur vérifié avec Next.js 16.4.6 et état `healthy`.
- API Docker moderne : image reconstruite après l'isolation de la configuration legacy ; `/api/v1/health` répond 200 et les tables PostgreSQL modernes `activity_logs`, `media_files`, `notifications` et `portfolio_items` sont présentes, sans table locale `payment`, `subscription`, `chat` ou `message` détectée.
- UI navigateur : libellés français visibles, champs téléphone et code PIN accessibles, message d'identifiants incorrects vérifié avec des valeurs de test fictives, aucune erreur console observée.
- Flutter Web : build Debug produit, écran d'accueil et écran de connexion vérifiés dans Chrome sur `127.0.0.1:3003`, API de santé accessible depuis le navigateur ; l'automatisation du champ PIN Flutter Canvas ne permet pas de confirmer une soumission complète sans compte de test dédié.
- API Docker moderne : `/health` 200, recherche publique 200 avec `lat/lng`, `/metrics` 404, routes chat/paiement/abonnement 404. L'ancien endpoint `media/upload/chat` reste enregistré pour compatibilité mais son garde-fonctionnalité répond 404 lorsque le mode legacy est désactivé.
- Contrats backend/mobile/admin : script de synchronisation passé.
- Compose moderne et overlay legacy : `docker compose config --quiet` passé.
- Compose de migration staging jetable : `docker-compose.migration.staging.yml config --quiet` passé avec mots de passe temporaires en mémoire ; aucun conteneur ni volume créé.
- Scripts shell : `bash -n` passé.
- Diff Git : `git diff --check` passé.
- Migration Mongo -> PostgreSQL : script syntaxiquement valide, renforcé avec vérification des identifiants, protégé par `MIGRATION_CONFIRM=YES`; aucune migration de données réelles n'a été lancée.
- Mobile Flutter : `flutter pub get` passé, `flutter test` passé avec 6 tests ; l'analyse sans fatalité des informations et avertissements ne signale aucune erreur ni avertissement, mais remonte 44 informations de dépréciation Material. Le build Web Debug est passé ; aucun APK n'a été produit, car le lot demandé privilégie le navigateur.
- Environnement mobile minimal réinstallé : outils de commande Android, `platform-tools`, plateforme Android 36 et Build Tools 36.0.0. Aucun émulateur, image système, NDK ou serveur `adb` n'a été ajouté. Flutter 3.50.1 et Java 17 restent gérés par Mise ; Chrome existant sert aux tests Web.

## Risques et validations encore nécessaires

1. Aucun APK de validation n'a été produit dans ce lot. Les outils minimaux Android sont disponibles, mais l'environnement ne contient volontairement ni émulateur, ni image système, ni NDK ; un build APK pourra nécessiter les dépendances natives supplémentaires attendues par les plugins.
2. La seule version de code identifiable est `1.0.0+1`, mais la date de la dernière APK supportée et la preuve de non-consommation des routes legacy ne sont pas disponibles. Une décision humaine est requise avant toute suppression définitive.
3. L'exécution de la migration additive exige une sauvegarde restaurée et vérifiée dans un staging isolé. La preuve runtime n'a pas pu être produite : aucun binaire MongoDB n'est installé, et le pull temporaire de l'image `mongo:7` s'est bloqué avant d'enregistrer l'image ; il a été arrêté sans créer de conteneur ni de volume. La suppression de MongoDB, des migrations paiement et des modules legacy ne doit être faite qu'après cette validation humaine.
4. La configuration locale utilise encore une image MinIO définie par le `.env` ignoré du poste (`inox-lab-minio`). Elle n'est pas promue dans le dépôt ; l'image officielle et les secrets de staging/production doivent être confirmés avant tout déploiement.
5. Aucun secret, clé Firebase, OTP, mot de passe de production ou donnée réelle ne figure dans l'arbre actuel ni dans ce rapport. Les copies Firebase locales ont été supprimées ; les fichiers originaux fournis restent uniquement dans `Downloads`. En revanche, l'historique Git déjà atteignable contient d'anciens chemins `.env`, Firebase et certificat TLS : ces secrets doivent être révoqués ou renouvelés avant toute publication de la branche.

## Plan de retour arrière

- Les suppressions et renommages restent dans Git sur la branche de travail.
- La compatibilité legacy est encore disponible via l'overlay Compose dédié.
- La migration Mongo -> PostgreSQL est additive et n'efface pas les sources.
- Une restauration staging doit être validée avant toute contraction de schéma ou retrait définitif de route.

## Prochaine étape unique

Obtenir la validation humaine de la version minimale APK — ou la confirmation qu'aucune ancienne APK ne doit être supportée — puis préparer la sauvegarde/restauration staging avant toute suppression définitive et avant le push GitHub sans secrets.
