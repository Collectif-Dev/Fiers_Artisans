# Suivi de rénovation — Fiers Artisans

Date du suivi : 23 novembre 2026
Branche de travail : `codex/renovation-complete`
Dépôt distant : `origin` — aucun push effectué.

## Décision de compatibilité mobile

Le responsable du projet a confirmé qu'aucune APK n'a été déployée ou
distribuée. Il n'y a donc pas de version mobile historique à maintenir ni de
fenêtre de dépréciation à attendre avant le retrait des contrats abandonnés.
La version `1.0.0+1` reste la version de code trouvée dans les branches
existantes, mais elle ne constitue pas une version distribuée à préserver.

Cette décision permet le retrait vertical du chat, des paiements manuels, des
abonnements, de Wave, des preuves de paiement et des critères de visibilité
fondés sur un paiement. Le WebSocket de visibilité cartographique reste actif,
car il appartient à un parcours encore présent dans l'application.

## Actions réalisées

- Suppression des modules backend de chat, paiement manuel et abonnement, de
  leurs contrôleurs, services, entités, événements, tests et migrations dédiés.
- Suppression de la configuration MongoDB et Wave du processus NestJS, ainsi
  que des anciens Compose et de l'initialisation MongoDB de la stack applicative.
- Suppression du champ `is_subscription_active` et de toute condition de
  recherche ou de visibilité qui dépendait d'un abonnement ou d'un paiement.
- Suppression du bucket de preuves de paiement et de la route d'upload de chat.
- Conservation uniquement du WebSocket nécessaire à la visibilité de la carte.
- Réduction de la stack Docker moderne à cinq services : API, administration,
  PostgreSQL, Redis et MinIO. Aucun MongoDB, Prometheus ou Grafana ne tourne
  dans cette stack.
- Réécriture des sauvegardes et du reset de développement pour PostgreSQL,
  Redis et MinIO uniquement. Le reset destructif n'a pas été exécuté.
- Adaptation du seed de développement : les portfolios sont maintenant créés
  dans PostgreSQL et aucun abonnement synthétique n'est généré.
- Correction UX du champ PIN Flutter : aucune erreur « Le code PIN est requis »
  ne s'affiche avant une interaction ou une soumission.
- Conservation du script MongoDB -> PostgreSQL uniquement comme outil de
  migration isolé. La dépendance `mongoose` est limitée aux outils de
  développement et ne fait plus partie des dépendances runtime de l'API.
- Centralisation mécanique réalisée selon la cible : `services/api`,
  `applications/administration` et `applications/mobile`. Les chemins Docker,
  scripts de validation, documentation et variables d'environnement ont été
  mis à jour sans dupliquer les sources.
- Premier lot de francisation interne réalisé sur le domaine de recherche :
  `recherche`, `ModuleRecherche`, `ServiceRecherche`, le contrôleur et le DTO
  sont en français ; le contrat externe `/search/artisans` reste inchangé.
- Deuxième lot de francisation interne réalisé sur le domaine des avis :
  module, service, contrôleurs, DTO, entité et chemins backend sont en français
  (`avis`) ; les routes `/reviews`, les champs JSON et les événements externes
  restent inchangés pour les clients mobile et administration.
- Troisième lot de francisation interne réalisé sur le domaine des catégories :
  entités, service, contrôleur et module backend utilisent maintenant
  `Categorie` et `SousCategorie`; la route `/categories`, les tables SQL et les
  champs JSON `category`/`subcategory` restent inchangés.
- Le mode Docker de développement de l'API est stabilisé en `build → start:prod`
  pour éviter les collisions `EADDRINUSE` du watch NestJS dans un bind-mount ;
  un redémarrage explicite du seul service API est requis après un lot backend.
- Quatrième lot de francisation interne réalisé sur le portfolio : l'entité,
  le service, le module et les contrôleurs utilisent des noms français
  (`ElementPortfolio`, `ServicePortfolio`) ; `/portfolio`, les colonnes SQL et
  les réponses mobile restent inchangés.
- Cinquième lot de francisation interne réalisé sur l'authentification : module,
  service et contrôleur utilisent `ModuleAuthentification`,
  `ServiceAuthentification` et `ControleurAuthentification`; les routes `/auth/*`
  et les réponses de connexion restent inchangées.
- Sixième lot de francisation interne réalisé sur la couche utilisateurs :
  module, service, contrôleurs et passerelle utilisent `ModuleUtilisateurs`,
  `ServiceUtilisateurs`, `ControleurUtilisateurs` et
  `PasserelleVisibiliteCarte`; les routes `/users/*`, `/artisan/*`, les messages
  WebSocket et les contrats JSON restent inchangés.
- Septième lot de francisation interne réalisé sur les entités utilisateurs :
  `Utilisateur`, `ProfilArtisan`, `ProfilClient` et `ArtisanFavori` remplacent
  leurs symboles anglais dans les entités et les consommateurs backend. Les
  fichiers restent à leur emplacement stable pour ne pas casser les imports
  d'outillage, tandis que les tables SQL, colonnes, relations, routes, enum et
  payloads externes restent inchangés.
- Huitième lot de francisation interne réalisé sur la vérification :
  `ServiceVerification`, `ControleurVerification`, `ModuleVerification`,
  `DocumentVerification`, `PageDocumentVerification` et les DTO internes sont
  utilisés par le backend. Les enum et champs du contrat de documents restent
  inchangés afin de préserver les parcours mobile et administration.
- Neuvième lot de francisation interne réalisé sur les notifications :
  `ServiceNotifications`, `ControleurNotifications`, `ModuleNotifications` et
  `FournisseurFcm` remplacent les symboles de service, contrôleur, module et
  fournisseur anglais. Les routes `/notifications`, les champs de réponse et
  l'intégration Firebase externe restent inchangés.
- Dixième lot de francisation interne réalisé sur les médias : `ServiceMedias`,
  `ControleurMedias`, `ModuleMedias` et `FichierMedia` remplacent les anciens
  symboles anglais. Les routes `/media/*`, les buckets MinIO, les colonnes SQL,
  les URLs signées et les réponses consommées restent inchangés.
- Onzième lot de francisation interne réalisé sur les statistiques et journaux :
  `ServiceStatistiques`, `ControleurStatistiques`, `ModuleStatistiques` et
  `JournalActivite` remplacent les anciens symboles analytiques. Les actions de
  journal, la route `/analytics`, la réponse de santé et les colonnes SQL restent
  inchangées.
- Douzième lot de francisation interne réalisé sur l'administration et son temps
  réel : `ServiceAdministration`, `ControleurAdministration`,
  `ModuleAdministration`, `ServiceTempsReelAdministration` et les types
  d'événements associés remplacent les symboles anglais. Les routes `/admin`, le
  flux SSE et les valeurs d'événements consommées par l'administration restent
  inchangés.
- Treizième lot de francisation interne réalisé sur les sous-composants
  d'authentification : DTO d'inscription, de connexion, de code et de jeton,
  `ServiceOtp`, `FournisseurOtpWhatsapp` et `ServiceConnexionCodePin` utilisent
  maintenant des symboles français. Les routes `/auth/*`, champs JSON, stratégies
  JWT et intégrations WhatsApp restent inchangés.
- Quatorzième lot de francisation interne réalisé sur les catégories :
  `ServiceCategories`, `ControleurCategories` et `ModuleCategories` remplacent
  les derniers symboles anglais d'ordre de nommage. La route `/categories`, la
  taxonomie, les tables SQL et les champs JSON restent inchangés.
- Quinzième lot de francisation interne réalisé sur les avis : `ServiceAvis`,
  `ControleurAvis`, `ControleurAvisArtisan` et `ModuleAvis` remplacent les
  anciens symboles d'ordre de nommage. Les routes `/reviews`, les événements et
  les champs JSON restent inchangés.
- Seizième lot de francisation interne réalisé sur la recherche :
  `ServiceRecherche`, `ControleurRecherche` et `ModuleRecherche` remplacent les
  anciens symboles d'ordre de nommage. `/search/artisans`, les filtres, la
  visibilité gratuite et la réponse structurée restent inchangés.
- Dix-septième lot de francisation interne réalisé sur la santé :
  `ControleurSante` et `ModuleSante` remplacent `HealthController` et
  `HealthModule`. `/health`, le healthcheck Docker et la réponse de supervision
  restent inchangés.
- Dix-huitième lot de francisation interne réalisé sur les composants communs :
  `GardeRoles`, `GardeTelephoneVerifie`, `ExceptionMetier`,
  `FiltreExceptionGlobal`, `IntercepteurTransformation`,
  `IntercepteurJournalisation` et `ModuleNotificationsPush` remplacent les
  symboles anglais. Le format d'erreur, les statuts HTTP, les réponses API et
  l'intégration FCM restent inchangés.
- Dix-neuvième lot de francisation interne réalisé sur les DTO utilisateurs :
  `MettreAJourLocalisationDto`, `MettreAJourProfilArtisanDto` et
  `MettreAJourProfilClientDto` remplacent les noms `Update*`. Les champs JSON,
  routes et validations de formulaire restent inchangés.
- Vingtième lot de francisation interne réalisé sur l'inspecteur OTP de
  développement : `ModuleDeveloppement` et `ControleurOtpDeveloppement`
  remplacent les symboles `Dev*`. La route de diagnostic, la clé
  `OTP_DEV_KEY` et la désactivation hors développement restent inchangées.
- Le modèle mobile d'artisan conserve explicitement le statut de vérification
  `PENDING`, sans modifier le calcul existant des indicateurs vérifié/certifié.

## Preuve de migration disponible

Une exécution synthétique a été réalisée dans le Compose de migration staging,
avec des mots de passe aléatoires temporaires conservés uniquement en mémoire.
Les quatre collections prises en charge ont produit le résultat suivant :

| Collection source | Source | Inséré | Cible vérifiée |
|---|---:|---:|---:|
| `notifications` | 1 | 1 | 1 |
| `activity_logs` | 1 | 1 | 1 |
| `portfolio_items` | 1 | 1 | 1 |
| `media_files` | 1 | 1 | 1 |

Le staging a été arrêté avec suppression des conteneurs, du réseau et des
données temporaires. Cette preuve est synthétique : aucune sauvegarde MongoDB
réelle n'était disponible sur le poste et aucune donnée de production n'a été
lue, déplacée ou supprimée.

## Contrôles exécutés

| Domaine | Contrôle | Résultat |
|---|---|---|
| Backend | Tests unitaires | 5 tests passés |
| Backend | Tests E2E | 8 tests passés |
| Backend | Build NestJS | Passé |
| Backend | ESLint sans correction automatique | 0 erreur |
| Administration | Lint et build Next.js | Passés ; audit production à 0 vulnérabilité |
| Mobile | `flutter test` | 6 tests passés |
| Mobile | `flutter analyze --no-fatal-infos --no-fatal-warnings` | 0 erreur, 0 avertissement ; informations de dépréciation Material uniquement |
| Mobile Web | Build debug sans dry-run WASM | Passé |
| Infrastructure | Compose moderne et développement | Configuration valide avec l'environnement local |
| Infrastructure | Stack Docker moderne | API, admin, PostgreSQL, Redis et MinIO sains |
| Contrats | Synchronisation backend/mobile/admin | Passée, avertissements DTO non bloquants |
| Francisation domaine recherche | Tests, build, lint et contrat après renommage interne | Passés ; route publique `/search/artisans` conservée |
| Francisation domaine avis | Build, lint et contrat après renommage interne | Passés ; routes publiques `/reviews` conservées |
| Francisation domaine catégories | Tests, build, lint, contrat et appel HTTP après renommage interne | Passés ; `/api/v1/categories` répond HTTP 200 |
| Francisation domaine portfolio | Tests, build, lint, routes et démarrage Docker après renommage interne | Passés ; routes `/portfolio` conservées et protégées |
| Francisation authentification | Tests, build, lint, remappage Docker et login factice | Passés ; `/auth/login` répond `401` sans exposer de donnée |
| Francisation couche utilisateurs | Tests, build, lint, contrats et démarrage Docker | Passés ; routes remappées, validation UUID conservée et healthcheck HTTP 200 |
| Francisation entités utilisateurs | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; 27 fichiers contrôlés, 4 symboles anglais supprimés du backend, schéma et contrats inchangés |
| Francisation vérification | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; anciennes classes internes supprimées, `/verification/status` protégé en 401, healthcheck HTTP 200 |
| Francisation notifications | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/notifications` protégé en 401, FCM absent désactivé sans erreur, aucun ancien symbole interne |
| Francisation médias | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/media/file/...` protégé en 401, buckets et réponses conservés, aucun ancien symbole interne |
| Francisation statistiques et journaux | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/analytics/log` protégé en 401, santé et rétention conservées, aucun ancien symbole interne |
| Francisation administration et temps réel | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/admin/dashboard` protégé en 401, SSE et événements conservés, aucun ancien symbole interne |
| Francisation sous-composants auth | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; login factice HTTP 401, `/auth/*` et stratégies JWT conservés, aucun ancien symbole interne |
| Francisation reliquat catégories | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/categories` HTTP 200 avec 16 catégories, taxonomie conservée, aucun ancien symbole interne |
| Francisation reliquat avis | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; POST `/reviews` protégé en 401, routes et événements conservés, aucun ancien symbole interne |
| Francisation reliquat recherche | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/search/artisans` HTTP 200, filtres et réponse conservés, aucun ancien symbole interne |
| Francisation santé | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; `/health` HTTP 200, réponse de supervision conservée, aucun ancien symbole interne |
| Francisation composants communs | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; erreur métier auth 401 au format conservé, healthcheck 200, aucun ancien symbole interne |
| Francisation DTO utilisateurs | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; PUT `/users/location` protégé en 401, champs et validations conservés, aucun ancien DTO anglais |
| Francisation module développement OTP | Tests, E2E, build, lint, contrats, smoke HTTP et démarrage Docker | Passés ; endpoint OTP hors développement en 404, healthcheck 200, aucun ancien symbole interne |
| Modèle mobile de vérification | Tests, analyse et build Web après prise en charge de `PENDING` | Passés |
| API | Santé | HTTP 200 sur `/api/v1/health` |
| API | Routes retirées | HTTP 404 pour chat, abonnement, paiement manuel, métriques et upload chat |
| Navigateur | Administration | Écran français et erreur d'identifiants fictifs vérifiés |
| Navigateur | Flutter Web | Libellés français et absence d'erreur PIN initiale vérifiés |
| Centralisation | Compose avec les nouveaux contextes et bind-mounts | Configuration valide ; conteneurs recréés avec les images présentes et sains |
| Centralisation | Rebuild complet des images après déplacement | Non conclu : le registre NPM a interrompu `npm ci` par `ECONNRESET`; `npm ci --dry-run` Node 22 et les builds locaux passent |
| API Docker après lot avis | Redémarrage propre et contrôle du port 3000 | Passé ; démarrage NestJS sans `EADDRINUSE`, healthcheck HTTP 200 |
| API Docker mode stable | Compose valide, recréation API et contrôle des logs | Passé ; démarrage déterministe, healthcheck et `/categories` HTTP 200 |
| Consolidation backend finale | Tests unitaires, E2E, lint et build après les 20 lots de francisation | Passée ; 5 tests unitaires, 8 E2E, lint et build sans erreur |
| Consolidation administration finale | Lint, build Next.js et audit production | Passée ; build terminé avec routes générées, audit à 0 vulnérabilité |
| Consolidation mobile finale | Tests Flutter, analyse et build Web | Passée ; 6 tests, 0 erreur bloquante, build Web debug réussi |
| Contrôle secrets courants | Fichiers réellement sensibles suivis par Git | Aucun `.env`, Firebase ou certificat suivi ; seuls `.env.example` sont versionnés |
| Consolidation Git | Diff depuis `1a0e1eb` | 82 fichiers, 838 ajouts, 593 suppressions ; dépôt propre, aucun push |
| Git | `git diff --check` | Passé |

Le build Flutter Web standard avec le dry-run WASM a été interrompu pour éviter
une pression mémoire inutile sur le poste. Le build de validation sans ce
dry-run a été exécuté avec succès. Aucun émulateur Android n'a été installé et
aucune APK n'a été produite, conformément à la contrainte de préserver les
performances du poste.

## Mesures avant / après

| Mesure | Avant | Après le lot |
|---|---:|---:|
| Services de la stack moderne | 9 | 5 |
| MongoDB dans la stack applicative | Oui | Non ; staging jetable uniquement |
| Prometheus / Grafana | Présents | Retirés |
| Routes chat / paiement / abonnement | Présentes | Absentes ; 404 contrôlé |
| Dépendances Mongo runtime de l'API | Présentes | Supprimées |
| Critère de visibilité lié à un abonnement | Présent | Supprimé |
| Racines applicatives | `backend`, `admin-web`, `Fiers Artisans` | `services/api`, `applications/administration`, `applications/mobile` |
| Symboles d'entités utilisateurs anglais dans le backend | 4 | 0 ; `Utilisateur`, `ProfilArtisan`, `ProfilClient`, `ArtisanFavori` |
| Symboles service/module/entités vérification anglais dans le backend | 8 | 0 ; contrats de documents conservés à la frontière |
| Symboles service/module/fournisseur notifications anglais dans le backend | 5 | 0 ; contrat `/notifications` conservé |
| Symboles service/module/entité médias anglais dans le backend | 4 | 0 ; contrat `/media/*` conservé |
| Symboles service/module/entité statistiques anglais dans le backend | 4 | 0 ; contrat `/analytics` et actions conservés |
| Symboles administration/temps réel anglais dans le backend | 7 | 0 ; contrats `/admin` et SSE conservés |
| Symboles DTO/services auth anglais dans le backend | 10 | 0 ; contrats `/auth/*` et JSON conservés |
| Symboles service/module/contrôleur catégories anglais dans le backend | 3 | 0 ; contrat `/categories` conservé |
| Symboles service/module/contrôleurs avis anglais dans le backend | 4 | 0 ; contrat `/reviews` conservé |
| Symboles service/module/contrôleur recherche anglais dans le backend | 3 | 0 ; contrat `/search/artisans` conservé |
| Symboles module/contrôleur santé anglais dans le backend | 2 | 0 ; contrat `/health` conservé |
| Symboles gardes/filtres/intercepteurs/push anglais dans le backend | 7 | 0 ; formats d'erreur et réponses conservés |
| DTO `Update*` utilisateurs anglais dans le backend | 3 | 0 ; contrats JSON conservés |
| Symboles `Dev*` du module de développement dans le backend | 2 | 0 ; route et garde d'environnement conservées |

Les mesures de lignes, branches et fichiers ci-dessus correspondent au diff
consolidé depuis `1a0e1eb`, point de référence du dernier lot utilisateurs
précédant cette série de francisation.

## Actions restantes

1. Les symboles backend métier ont été francisés. Les noms restant en anglais
   sont limités aux frontières et outils (`UserRole`, `DocumentStatus`, JWT,
   migrations, types admin/mobile historiques) ; les renommer demanderait un
   lot de compatibilité coordonné et n'est pas nécessaire au fonctionnement.
2. Si une sauvegarde MongoDB réelle existe encore, la restaurer dans le staging
   jetable et comparer les identifiants avant toute contraction de schéma. Sans
   sauvegarde réelle, conserver le script de migration et ne pas supprimer de
   données externes.
3. Revoir les 7 alertes `npm audit --omit=dev` restantes du backend, notamment
   les chaînes transitives TypeORM/Glob et MinIO, sans appliquer de montée
   majeure non testée.
4. Traiter les secrets historiques déjà présents dans `origin/develop` :
   révocation ou renouvellement, puis décision humaine sur la stratégie Git
   (historique conservé après révocation ou réécriture coordonnée).
5. Rejouer le rebuild complet des images quand le registre NPM ne coupe plus la
   connexion (`ECONNRESET`) ; les images locales et les builds hors Docker sont
   déjà validés.
6. Après lecture du diff final, demander une confirmation explicite avant tout
   push GitHub. Aucun déploiement de production n'est inclus.

## Sécurité et limites

Les clés et mots de passe créés pour les tests doivent rester aléatoires,
locaux, temporaires et absents des commits, logs et rapports. Les fichiers
Firebase fournis dans `Downloads` ne sont pas copiés dans le dépôt ; les règles
`.gitignore` les excluent. Le reset de développement, les suppressions de
volumes, une migration réelle et toute suppression de données restent soumis à
une validation humaine explicite au moment de l'exécution.

## Prochaine étape unique

Obtenir la décision sur la sauvegarde MongoDB réelle et la révocation des secrets
historiques, puis traiter séparément l'audit des dépendances et le rebuild NPM ;
aucun push ni déploiement ne sera effectué avant les décisions humaines
nécessaires.
