# Rapport de rénovation — lot de réduction des fonctionnalités abandonnées

Date du contrôle : 22 novembre 2026
Branche : `codex/renovation-complete`
Publication, push et déploiement : non effectués.

## Comportement conservé

- L'authentification, les profils client et artisan, la vérification, la recherche géographique, les favoris, les avis, le portfolio, les médias, les notifications et les journaux d'activité restent présents.
- La visibilité publique d'un artisan dépend de l'activité du compte et de la disponibilité déclarée. Le champ historique `is_subscription_active` reste exposé là où un ancien contrat le consomme, mais ne filtre plus la recherche.
- Le WebSocket de visibilité cartographique reste conservé. Le WebSocket du chat n'est chargé que dans la pile legacy.
- Les contrats encore susceptibles d'être consommés par une ancienne APK ne sont pas renommés brutalement.

## Fonctionnalités retirées de la pile moderne

- Écrans, modèles, fournisseurs et dépôts mobiles du chat, du paiement manuel et des abonnements payants.
- Pages et statistiques d'abonnement/paiement de l'administration.
- Routes modernes de chat, paiements manuels, abonnements, preuves de paiement et métriques Prometheus.
- Indicateur de santé du bucket des preuves de paiement.
- Services Grafana et Prometheus, leurs fichiers de configuration et leurs volumes Compose.
- Schémas Mongo des notifications, journaux, portfolio et médias, remplacés par des entités PostgreSQL et une migration additive.

La compatibilité historique est isolée dans `docker-compose.legacy.yml` et `docker-compose.legacy.dev.yml`, avec `LEGACY_FEATURES_ENABLED=true`. La pile `docker-compose.yml` + `docker-compose.dev.yml` utilise explicitement `LEGACY_FEATURES_ENABLED=false`.

## Fichiers et dépendances

- 177 fichiers de code et de configuration modifiés par rapport à `origin/develop` au dernier contrôle, hors rapports de suivi : 2 738 lignes ajoutées et 12 374 supprimées.
- La dépendance directe `prom-client` a été supprimée.
- Les dépendances backend et administration ont été mises à jour avec leurs lockfiles régénérés sous Node 22.23.4.
- Les mises à jour transitoires compatibles ont supprimé les vulnérabilités critiques de l'API et ramené l'audit production backend à 9 alertes sans critique. L'audit production de l'administration est à 0 alerte.
- Le lint backend complet reste non conforme : 246 problèmes au dernier contrôle (191 erreurs et 55 avertissements), tous concentrés dans 10 fichiers legacy de paiement, Wave, chat et leurs tests. Le socle moderne modifié, l'authentification OTP, les contrôleurs actifs, le contrat du profil public, les notifications et la visibilité cartographique passent le lint ciblé.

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
- Administration : lint passé sans erreur ni avertissement.
- Administration : build Next.js 16.4.6 passé, routes générées vérifiées.
- Administration Docker : image reconstruite ; conteneur vérifié avec Next.js 16.4.6 et état `healthy`.
- API Docker moderne : image reconstruite après l'isolation de la configuration legacy ; `/api/v1/health` répond 200 et les tables PostgreSQL modernes `activity_logs`, `media_files`, `notifications` et `portfolio_items` sont présentes, sans table locale `payment`, `subscription`, `chat` ou `message` détectée.
- UI navigateur : libellés français visibles, champs téléphone et code PIN accessibles, message d'identifiants incorrects vérifié avec des valeurs de test fictives, aucune erreur console observée.
- Flutter Web : build Debug produit, écran d'accueil et écran de connexion vérifiés dans Chrome sur `127.0.0.1:3003`, API de santé accessible depuis le navigateur ; l'automatisation du champ PIN Flutter Canvas ne permet pas de confirmer une soumission complète sans compte de test dédié.
- API Docker moderne : `/health` 200, recherche publique 200 avec `lat/lng`, `/metrics` 404, routes chat/paiement/abonnement 404. L'ancien endpoint `media/upload/chat` reste enregistré pour compatibilité mais son garde-fonctionnalité répond 404 lorsque le mode legacy est désactivé.
- Contrats backend/mobile/admin : script de synchronisation passé.
- Compose moderne et overlay legacy : `docker compose config --quiet` passé.
- Scripts shell : `bash -n` passé.
- Diff Git : `git diff --check` passé.
- Migration Mongo -> PostgreSQL : script syntaxiquement valide et protégé par `MIGRATION_CONFIRM=YES`; aucune migration de données réelles n'a été lancée.
- Mobile Flutter : `flutter pub get` passé, `flutter test` passé avec 6 tests ; l'analyse sans fatalité des informations et avertissements ne signale aucune erreur ni avertissement, mais remonte 44 informations de dépréciation Material. Le build Web Debug est passé ; aucun APK n'a été produit, car le lot demandé privilégie le navigateur.
- Environnement mobile minimal réinstallé : outils de commande Android, `platform-tools`, plateforme Android 36 et Build Tools 36.0.0. Aucun émulateur, image système, NDK ou serveur `adb` n'a été ajouté. Flutter 3.50.1 et Java 17 restent gérés par Mise ; Chrome existant sert aux tests Web.

## Risques et validations encore nécessaires

1. Aucun APK de validation n'a été produit dans ce lot. Les outils minimaux Android sont disponibles, mais l'environnement ne contient volontairement ni émulateur, ni image système, ni NDK ; un build APK pourra nécessiter les dépendances natives supplémentaires attendues par les plugins.
2. La date de la dernière APK supportée et la preuve qu'aucune ancienne APK ne consomme encore les routes legacy ne sont pas disponibles dans le dépôt.
3. L'exécution de la migration additive exige une sauvegarde restaurée et vérifiée dans un staging isolé. La suppression de MongoDB, des migrations paiement et des modules legacy ne doit être faite qu'après cette validation humaine.
4. La configuration locale utilise encore une image MinIO définie par le `.env` ignoré du poste (`inox-lab-minio`). Elle n'est pas promue dans le dépôt ; l'image officielle et les secrets de staging/production doivent être confirmés avant tout déploiement.
5. Aucun secret, clé Firebase, OTP, mot de passe de production ou donnée réelle ne figure dans l'arbre actuel ni dans ce rapport. Les copies Firebase locales ont été supprimées ; les fichiers originaux fournis restent uniquement dans `Downloads`. En revanche, l'historique Git déjà atteignable contient d'anciens chemins `.env`, Firebase et certificat TLS : ces secrets doivent être révoqués ou renouvelés avant toute publication de la branche.

## Plan de retour arrière

- Les suppressions et renommages restent dans Git sur la branche de travail.
- La compatibilité legacy est encore disponible via l'overlay Compose dédié.
- La migration Mongo -> PostgreSQL est additive et n'efface pas les sources.
- Une restauration staging doit être validée avant toute contraction de schéma ou retrait définitif de route.

## Prochaine étape unique

Obtenir la validation humaine de la version minimale APK et de la sauvegarde/restauration staging ; ensuite, confirmer les contrôles locaux avant le push GitHub sans secrets.
