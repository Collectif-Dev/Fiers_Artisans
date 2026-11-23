# Rapport de rénovation — retrait des fonctionnalités abandonnées

Date du contrôle : 23 novembre 2026
Branche : `codex/renovation-complete`
Publication, push et déploiement : non effectués.

## Décision produit appliquée

Le projet a confirmé qu'aucune APK n'a été déployée ou distribuée. La
compatibilité avec une ancienne APK ne bloque donc pas le retrait vertical des
contrats abandonnés. L'API et l'interface active peuvent rester alignées sur le
produit gratuit actuel.

## Comportement conservé

- Authentification, profils client et artisan, vérification, recherche
  géographique, favoris, avis, portfolio, médias, notifications et journaux
  d'activité restent disponibles.
- La visibilité d'un artisan ne dépend d'aucun paiement ou abonnement. Elle
  utilise les règles de compte actif, de vérification, de disponibilité et de
  qualité déjà définies par le produit.
- Le WebSocket de visibilité cartographique est conservé. Le chat interne et
  son WebSocket ne sont plus chargés ni exposés.
- Les parcours admin et Flutter existants gardent leurs routes et libellés
  fonctionnels lorsqu'ils correspondent encore au produit.

## Fonctionnalités supprimées verticalement

- chat interne : modules backend, modèles, dépôts, événements, contrôleurs et
  WebSocket ;
- paiement manuel : demandes, preuves, validation, expiration, détection de
  fraude, contrôleurs, événements et tests ;
- abonnements payants et entités de paiement ;
- fournisseur Wave, configuration Wave et variables associées ;
- bucket et route d'upload des preuves de paiement ;
- champ et index `is_subscription_active` ;
- migrations SQL dédiées aux paiements manuels ;
- métriques Prometheus, Grafana et anciennes compositions Docker legacy ;
- connexion MongoDB dans l'API applicative.

Une recherche de références sur les applications ne trouve plus de
consommateur actif du chat, du paiement ou de l'abonnement. Le terme `wave`
restant dans Flutter correspond à une variable d'animation visuelle et non à un
fournisseur de paiement.

## Données et migration

PostgreSQL est la source de vérité. Redis reste réservé aux données éphémères,
verrous et limitations de débit ; MinIO reste réservé aux objets. Le script
`services/api/scripts/migrer-mongo-vers-postgres.cjs` est conservé comme outil de
transition isolé et idempotent. Mongoose est une dépendance de développement
de cet outil uniquement, pas une dépendance runtime de l'API.

Une migration synthétique a été exécutée dans un staging Docker en `tmpfs` :
les collections `notifications`, `activity_logs`, `portfolio_items` et
`media_files` ont chacune produit `source=1`, `inserted=1`, `target=1`.
Le staging a ensuite été supprimé. Aucune sauvegarde MongoDB réelle n'étant
disponible, la migration de données réelles et la suppression d'une source
externe restent volontairement non exécutées.

## Infrastructure et mesures

| Mesure | Avant | Après |
|---|---:|---:|
| Services de la stack moderne | 9 | 5 |
| MongoDB dans la stack applicative | Oui | Non |
| Prometheus / Grafana | Présents | Supprimés |
| Routes chat / paiement / abonnement | Présentes | 404 contrôlé |
| Dépendances Mongo runtime | Présentes | Supprimées |
| Conditions de visibilité payantes | Présentes | Supprimées |

La stack actuelle est composée de l'API, de l'administration, de PostgreSQL,
de Redis et de MinIO. Les configurations Compose moderne et développement sont
valides avec le fichier `.env` local ignoré ; les secrets n'ont pas été
imprimés.

## Fichiers principaux modifiés ou supprimés

- `services/api/src/app.module.ts`, `services/api/src/main.ts` et les configurations
  runtime ;
- `services/api/src/modules/users`, `recherche`, `avis`, `media` et les événements realtime ;
- les dossiers backend `chat`, `payment-manual` et `subscription` ;
- les migrations SQL de paiement et le test E2E de paiement manuel ;
- `infrastructure/docker-compose.yml`, les scripts de sauvegarde, nettoyage et
  reset, et la documentation Docker ;
- le seed de développement PostgreSQL et la correction UX du champ PIN Flutter.
- Déplacement mécanique des racines vers `services/api`,
  `applications/administration` et `applications/mobile`, avec mise à jour des
  contextes Compose, bind-mounts, scripts et guides opérationnels.
- Francisation interne du domaine de recherche : fichiers et symboles backend
  renommés en français (`recherche`, `RechercheService`, DTO et contrôleur),
  sans modification du contrat HTTP externe `/search/artisans`.
- Francisation interne du domaine des avis : module, service, contrôleurs, DTO et
  entité renommés sous `avis`, sans modification des routes `/reviews`, des
  champs JSON ou des événements consommés par les autres applications.
- Francisation interne du domaine des catégories : entités, service, contrôleur
  et module renommés autour de `Categorie` et `SousCategorie`, sans modification
  de `/categories`, des tables SQL ou des champs JSON `category`/`subcategory`.
- Francisation interne du portfolio : entité `ElementPortfolio`, service,
  module et contrôleurs renommés en français, sans modification de `/portfolio`,
  de la table `portfolio_items` ou des réponses mobile.
- Francisation interne de l'authentification : module, service et contrôleur
  renommés autour de `ModuleAuthentification`, `ServiceAuthentification` et
  `ControleurAuthentification`, sans modification des routes `/auth/*` ni des
  réponses de connexion.
- Francisation interne de la couche utilisateurs : module, service,
  contrôleurs et passerelle renommés autour de `ModuleUtilisateurs`,
  `ServiceUtilisateurs`, `ControleurUtilisateurs` et
  `PasserelleVisibiliteCarte`, sans modification des routes, événements
  WebSocket ou contrats JSON.
- Francisation interne des entités utilisateurs : `Utilisateur`,
  `ProfilArtisan`, `ProfilClient` et `ArtisanFavori` sont désormais les symboles
  utilisés par les entités et les consommateurs backend. Les chemins de fichiers
  restent stables, et les tables, colonnes, relations, enum, routes et payloads
  publics ne changent pas.
- Francisation interne de la vérification : `ServiceVerification`,
  `ControleurVerification`, `ModuleVerification`, `DocumentVerification`,
  `PageDocumentVerification` et les DTO internes remplacent les anciens
  symboles anglais. Les enum et champs JSON de documents restent les contrats
  de frontière utilisés par mobile et administration.
- Francisation interne des notifications : `ServiceNotifications`,
  `ControleurNotifications`, `ModuleNotifications` et `FournisseurFcm` remplacent
  les symboles de service, contrôleur, module et fournisseur anglais. Les routes,
  réponses et paramètres Firebase restent inchangés.
- Francisation interne des médias : `ServiceMedias`, `ControleurMedias`,
  `ModuleMedias` et `FichierMedia` remplacent les symboles anglais du domaine.
  Les routes `/media/*`, buckets, colonnes SQL, URLs signées et réponses restent
  inchangés.
- Francisation interne des statistiques et journaux : `ServiceStatistiques`,
  `ControleurStatistiques`, `ModuleStatistiques` et `JournalActivite` remplacent
  les symboles analytiques anglais. Les actions de journal, `/analytics`, la
  réponse de santé, la rétention et les colonnes SQL restent inchangées.
- Francisation interne de l'administration et du temps réel :
  `ServiceAdministration`, `ControleurAdministration`, `ModuleAdministration`,
  `ServiceTempsReelAdministration` et les types d'événements associés remplacent
  les symboles anglais. Les routes `/admin`, le SSE et les valeurs d'événements
  restent inchangés.
- Francisation interne des sous-composants d'authentification : DTO
  d'inscription, de connexion, de code et de jeton, `ServiceOtp`,
  `FournisseurOtpWhatsapp` et `ServiceConnexionCodePin` remplacent les anciens
  symboles anglais. Les routes, champs JSON, stratégies JWT et intégrations
  WhatsApp restent inchangés.
- Francisation interne du reliquat catégories : `ServiceCategories`,
  `ControleurCategories` et `ModuleCategories` remplacent les symboles anglais
  d'ordre de nommage. La route, taxonomie, tables SQL et réponses JSON restent
  inchangées.
- Francisation interne du reliquat avis : `ServiceAvis`, `ControleurAvis`,
  `ControleurAvisArtisan` et `ModuleAvis` remplacent les anciens symboles
  d'ordre de nommage. Les routes `/reviews`, événements et champs JSON restent
  inchangés.
- Francisation interne du reliquat recherche : `ServiceRecherche`,
  `ControleurRecherche` et `ModuleRecherche` remplacent les anciens symboles
  d'ordre de nommage. `/search/artisans`, filtres, visibilité gratuite et
  réponse structurée restent inchangés.
- Francisation interne de la santé : `ControleurSante` et `ModuleSante`
  remplacent `HealthController` et `HealthModule`. `/health`, le healthcheck
  Docker et la réponse de supervision restent inchangés.
- Francisation interne des composants communs : `GardeRoles`,
  `GardeTelephoneVerifie`, `ExceptionMetier`, `FiltreExceptionGlobal`,
  `IntercepteurTransformation`, `IntercepteurJournalisation` et
  `ModuleNotificationsPush` remplacent les symboles anglais. Le format d'erreur,
  statuts, réponses API et intégration FCM restent inchangés.
- Francisation interne des DTO utilisateurs : `MettreAJourLocalisationDto`,
  `MettreAJourProfilArtisanDto` et `MettreAJourProfilClientDto` remplacent les
  anciens noms `Update*`. Les champs JSON, routes et validations restent
  inchangés.
- Francisation interne de l'inspecteur OTP de développement :
  `ModuleDeveloppement` et `ControleurOtpDeveloppement` remplacent les symboles
  `Dev*`. La route de diagnostic, la clé `OTP_DEV_KEY` et la désactivation hors
  développement restent inchangées.
- Ajout du statut `verificationStatus` au modèle mobile d'artisan avec la valeur
  par défaut `PENDING`, afin que le contrat de vérification soit représenté sans
  changer les règles d'affichage existantes.

Les fichiers Firebase, `.env`, certificats TLS et autres secrets restent hors
du commit. Les fichiers d'exemple ne contiennent que des valeurs factices.

## Contrôles et preuves

- Backend : 5 tests unitaires et 8 tests E2E passés ; build NestJS passé ;
  ESLint sans correction automatique sans erreur.
- Audit backend : 7 alertes transitives restantes (`npm audit --omit=dev`),
  aucune critique ; les corrections proposées impliquent une montée ou une
  rétrogradation majeure de TypeORM/MinIO et restent à tester séparément.
- Audit administration : 0 vulnérabilité avec `npm audit --omit=dev`.
- Contrats : synchronisation backend/mobile/admin passée ; avertissements
  limités à l'absence de DTO dans des modules qui n'en utilisent pas.
- Francisation recherche : tests unitaires, E2E, build, lint et contrôle de
  contrat passés après le renommage ; recherche HTTP 200 conservée.
- Francisation avis : tests unitaires, E2E, build, lint et contrôle de contrat
  passés après le renommage ; routes `/reviews` conservées.
- Francisation catégories : tests unitaires, E2E, build, lint et contrôle de
  contrat passés après le renommage ; l'API `/api/v1/categories` répond HTTP 200
  avec la taxonomie active et ses sous-catégories.
- Francisation portfolio : tests unitaires, E2E, build, lint et démarrage Docker
  passés après le renommage ; les routes `/portfolio` sont remappées et un appel
  sans session répond `401` au lieu d'exposer des données.
- Francisation authentification : tests unitaires, E2E, build, lint et démarrage
  Docker passés après le renommage ; `/api/v1/auth/login` répond `401` avec des
  identifiants factices et le message métier attendu.
- Francisation utilisateurs : tests unitaires, E2E, build, lint, contrats et
  démarrage Docker passés après le renommage ; `/api/v1/artisan/not-a-uuid`
  répond `400` avec la validation UUID attendue.
- Francisation entités utilisateurs : 5 tests unitaires, 8 tests E2E, build,
  lint, synchronisation des contrats, healthcheck HTTP 200, catégories HTTP 200,
  connexion factice HTTP 401 et démarrage Docker sain après le renommage de
  `Utilisateur`, `ProfilArtisan`, `ProfilClient` et `ArtisanFavori`.
- Francisation vérification : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, healthcheck HTTP 200, `/verification/status`
  protégé en HTTP 401 et démarrage Docker sain après le renommage des services,
  contrôleurs, module, entités et DTO internes. Aucun ancien symbole interne de
  vérification ne subsiste dans le backend.
- Francisation notifications : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, healthcheck HTTP 200, `/notifications` protégé
  en HTTP 401 et démarrage Docker sain après le renommage des services,
  contrôleur, module et fournisseur FCM. L'absence de credentials FCM est
  signalée comme désactivation contrôlée, sans secret imprimé.
- Francisation médias : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, healthcheck HTTP 200, `/media/file/...` protégé
  en HTTP 401 et démarrage Docker sain après le renommage du service,
  contrôleur, module et entité médias.
- Francisation statistiques et journaux : 5 tests unitaires, 8 tests E2E, build,
  lint, synchronisation des contrats, healthcheck HTTP 200 avec rétention,
  `/analytics/log` protégé en HTTP 401 et démarrage Docker sain après le
  renommage du service, contrôleur, module, entité et méthodes internes.
- Francisation administration et temps réel : 5 tests unitaires, 8 tests E2E,
  build, lint, synchronisation des contrats, healthcheck HTTP 200,
  `/admin/dashboard` protégé en HTTP 401 et démarrage Docker sain après le
  renommage du service, contrôleur, module, bus SSE et types d'événements.
- Francisation sous-composants auth : 5 tests unitaires, 8 tests E2E, build,
  lint, synchronisation des contrats, healthcheck HTTP 200, login factice en
  HTTP 401 et démarrage Docker sain après le renommage des DTO, services OTP,
  fournisseur WhatsApp et service de limitation du code PIN.
- Francisation reliquat catégories : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, réponse `/api/v1/categories` en HTTP 200 avec
  16 entrées actives et démarrage Docker sain après le renommage du service,
  contrôleur et module.
- Francisation reliquat avis : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, POST `/api/v1/reviews` protégé en HTTP 401 et
  démarrage Docker sain après le renommage du service, contrôleurs et module.
- Francisation reliquat recherche : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, `/api/v1/search/artisans` en HTTP 200 et
  démarrage Docker sain après le renommage du service, contrôleur et module.
- Francisation santé : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, `/api/v1/health` en HTTP 200 et démarrage Docker
  sain après le renommage du contrôleur et module.
- Francisation composants communs : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, exception métier d'authentification en HTTP 401
  avec `code/message/error`, healthcheck HTTP 200 et démarrage Docker sain après
  le renommage des gardes, filtre, intercepteurs et module push.
- Francisation DTO utilisateurs : 5 tests unitaires, 8 tests E2E, build, lint,
  synchronisation des contrats, PUT `/api/v1/users/location` protégé en HTTP 401
  et démarrage Docker sain après le renommage des trois DTO.
- Francisation module développement OTP : 5 tests unitaires, 8 tests E2E, build,
  lint, synchronisation des contrats, endpoint `/api/v1/dev/otp/latest` en HTTP
  404 hors développement et démarrage Docker sain après le renommage du module
  et contrôleur.
- Mobile : 6 tests Flutter passés ; analyse sans erreur ni avertissement fatal ;
  build Web debug sans dry-run WASM passé ; statut `PENDING` couvert dans le
  modèle d'artisan. Les 44 informations Flutter restantes concernent la
  dépréciation globale de `package:flutter/material.dart` dans Flutter 3.50.1.
- Infrastructure : Compose moderne/dev valide, cinq services sains, healthcheck
  API HTTP 200, scripts shell syntaxiquement valides et `git diff --check`
  passé.
- Une collision de port ponctuelle a été observée pendant un rechargement à
  chaud de l'API ; un redémarrage contrôlé du seul service local a ensuite
  démarré NestJS sans `EADDRINUSE`, avec healthcheck HTTP 200.
- Le compose de développement utilise maintenant un démarrage API stable
  `build → start:prod` au lieu du watch NestJS dans le bind-mount. La
  recréation contrôlée du conteneur a démarré sans erreur, avec healthcheck et
  `/api/v1/categories` en HTTP 200. Le watch reste disponible hors Docker pour
  les besoins de développement actif.
- Centralisation : les conteneurs ont été recréés avec les images déjà présentes
  et les nouveaux bind-mounts ; le rebuild complet a été tenté deux fois mais le
  registre NPM a coupé la connexion (`ECONNRESET`) pendant `npm ci`. Cette étape
  doit être rejouée lorsque le réseau du registre est stable.
- API : endpoints retirés contrôlés en HTTP 404 ; aucune table locale de
  paiement, abonnement, chat ou message détectée.
- UI/UX : administration affichée en français, échec de connexion fictif
  compréhensible, écran Flutter Web affiché en français, champ PIN sans erreur
  initiale avant interaction.
- Consolidation finale : backend 5 tests unitaires, 8 E2E, lint et build passés ;
  administration lint/build passés avec audit production à 0 vulnérabilité ;
  mobile 6 tests, analyse sans erreur bloquante et build Web debug passé ;
  Compose valide avec API, administration, PostgreSQL, Redis et MinIO sains.
- Secrets courants : aucun `.env`, fichier Firebase ou certificat TLS réel n'est
  suivi par Git ; seuls les deux modèles `.env.example` sont suivis. Les chemins
  historiques déjà présents dans `origin/develop` restent à traiter avant push.
- Mesure de la série de francisation depuis `1a0e1eb` : 82 fichiers modifiés,
  838 lignes ajoutées et 593 supprimées. Le dépôt local est propre et aucun push
  n'a été effectué.

Le build Web standard avec dry-run WASM n'a pas été retenu comme preuve : il a
été interrompu pour limiter la pression mémoire du poste. Aucun émulateur et
aucune APK n'ont été installés ou produits.

## Risques résiduels et retour arrière

- Une sauvegarde MongoDB réelle doit être fournie si des données externes
  existent encore. La migration additive ne supprime pas la source ; le retour
  arrière consiste à conserver la source et à supprimer uniquement les lignes
  de staging après comparaison.
- Les alertes de sécurité transitives du backend doivent être auditées et
  traitées séparément avant publication.
- L'historique Git accessible depuis `origin/develop` contient d'anciens
  secrets. Ils doivent être révoqués ou renouvelés avant push ; une réécriture
  d'historique ne sera pas lancée automatiquement.
- Les noms anglais restants sont limités aux frontières et outils : enum de
  contrat, stratégies JWT, migrations, types admin/mobile historiques et noms
  imposés par les frameworks. Les renommer demanderait un lot de compatibilité
  coordonné, sans bénéfice runtime immédiat.
- Le script `reset_clean_environment.sh --execute` est destructif et n'a pas
  été lancé. Il exige un environnement de développement, une sauvegarde et une
  confirmation interactive `RESET-OK`.

## Prochaine étape unique

Traiter la sauvegarde MongoDB réelle ou confirmer son absence, puis révoquer les
secrets historiques et décider de l'audit des dépendances. Aucun push ou
déploiement n'est autorisé implicitement par ce rapport.
