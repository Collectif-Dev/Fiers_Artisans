# Suivi de rénovation — Fiers Artisans

Date du suivi : 22 novembre 2026
Branche de travail : `codex/renovation-complete`
Dépôt distant : `origin` — push non effectué à ce stade.

## État général

Le lot de réduction des fonctionnalités abandonnées est implémenté sur la branche de travail et contrôlé localement. La pile moderne Docker fonctionne avec cinq services actifs : API, administration, PostgreSQL, Redis et MinIO. La compatibilité historique reste isolée dans les fichiers Compose legacy tant que la version minimale d'APK et la migration des données ne sont pas validées.

Les secrets, fichiers `.env`, certificats TLS, fichiers Firebase et données de production ne font pas partie du commit préparé. Les fichiers d'exemple contiennent uniquement des valeurs `change_me_*` ou des valeurs locales génériques.

## Actions menées

- Retrait vertical du chat interne moderne et de ses écrans, modèles, dépôts, fournisseurs et WebSockets ; conservation limitée des contrats legacy nécessaires à la transition.
- Retrait du paiement manuel, des abonnements payants, de Wave, des preuves de paiement et des écrans d'administration associés dans la pile moderne.
- Vérification que la recherche et la visibilité d'un artisan ne sont plus filtrées par un paiement ou un abonnement.
- Retrait de Grafana, Prometheus et des métriques modernes ; réduction de la pile Docker principale à cinq services.
- Migration additive préparée vers PostgreSQL pour les journaux, notifications, médias et portfolio ; aucune donnée réelle MongoDB n'a été supprimée ni migrée depuis ce poste.
- Nettoyage des dépendances, configurations orphelines, certificats suivis par Git et exemples d'environnement contenant d'anciens paramètres de paiement.
- Suppression d'un ancien arbre de dépôt généré et d'une configuration de fournisseurs non consommée, afin d'éviter les doublons et les références Wave mortes.
- Réinstallation de l'environnement Android minimal : outils de commande, `platform-tools`, Android 36 et Build Tools 36.0.0. Aucun émulateur, image système ou NDK n'est installé.
- Configuration Flutter Web avec Chrome existant. Le serveur de test Flutter Web est disponible sur `http://127.0.0.1:3003` pendant la session de test ; l'administration Docker reste disponible sur `http://127.0.0.1:3002`.
- Reconstruction et redémarrage du seul conteneur API moderne après isolation des configurations legacy ; `/api/v1/health` répond 200 et aucune table locale de paiement, abonnement, chat ou message n'est détectée.

## Contrôles exécutés

| Domaine | Contrôle | Résultat |
|---|---|---|
| Backend | 7 suites / 23 tests unitaires | Passé |
| Backend | 3 suites / 18 tests E2E | Passé |
| Backend | Build NestJS | Passé |
| Backend | Lint complet sans correction automatique | 292 problèmes legacy restants (230 erreurs, 62 avertissements) ; socle moderne contrôlé séparément |
| Administration | Lint et build Next.js | Passé |
| Administration | Audit production | 0 alerte |
| Infrastructure | `docker compose config --quiet` moderne et legacy | Passé |
| Infrastructure | Services modernes et healthchecks | Sains lors du dernier contrôle |
| Contrats | Synchronisation backend/mobile/admin | Passé avec avertissements documentés |
| Mobile | `flutter pub get` | Passé |
| Mobile | `flutter test` | 6 tests passés |
| Mobile | `flutter analyze --no-fatal-infos --no-fatal-warnings` | Aucune erreur ni avertissement ; 44 informations de dépréciation Material |
| Mobile Web | `flutter build web --debug` | Passé ; avertissement WASM provenant d'une dépendance Socket.IO |
| Navigateur | Accueil, passage à la connexion, champs et états en français | Vérifiés visuellement dans Chrome |
| API depuis navigateur | `/api/v1/health` | HTTP 200 |
| API moderne | Routes chat, paiement, abonnement, métriques et upload chat | HTTP 404 |
| Authentification de test | Identifiants fictifs via API | HTTP 401 attendu avec message d'erreur métier |
| Git | `git diff --check` | Passé |

La saisie du PIN dans l'interface Flutter rendue sur Canvas n'est pas entièrement pilotable par l'automatisation d'accessibilité utilisée ici : la valeur apparaît dans l'arbre accessible mais n'est pas reflétée de façon fiable dans le rendu. La soumission d'une connexion réelle n'est donc pas déclarée validée sans compte de test dédié. Aucun secret n'a été utilisé.

## Mesures avant / après disponibles

| Mesure | Avant | Après |
|---|---:|---:|
| Services persistants de la pile moderne | 9 | 5 |
| MongoDB dans la pile moderne | Oui | Legacy uniquement |
| Prometheus / Grafana | Présents | Retirés de la pile moderne |
| Endpoint moderne `/api/v1/metrics` | Présent | 404 attendu |
| Routes modernes chat / paiement / abonnement | Présentes | 404 attendu |
| Fichiers de code et configuration touchés par rapport à `origin/develop` (hors rapports) | — | 148 fichiers, 2 426 ajouts, 12 237 suppressions |

## Actions restantes avant l'objectif final

1. Obtenir la date de la dernière APK supportée et confirmer la fenêtre de compatibilité des routes legacy.
2. Exécuter en staging isolé la sauvegarde, la restauration et la migration additive MongoDB vers PostgreSQL avec données fictives ou copie autorisée.
3. Corriger progressivement les 292 problèmes du lint backend complet, en séparant le legacy du parcours actif, ou supprimer le code legacy après la validation de la fenêtre APK.
4. Revoir les 9 alertes d'audit production backend restantes et documenter chacune d'elles.
5. Réaliser, si nécessaire, un build APK avec un appareil physique ou un environnement distant ; ne pas installer d'émulateur local sans nouvelle décision.
6. Après révocation/renouvellement des secrets historiques et décision explicite sur le traitement de l'historique, faire confirmer le contenu du commit puis publier la branche vers GitHub sans secrets.

## Règle de publication GitHub

Le commit préparé doit exclure : `.env`, certificats, clés privées, `google-services.json`, `GoogleService-Info.plist`, fichiers Firebase Admin, tokens, mots de passe et données réelles. Les fichiers d'exemple et ce suivi peuvent être publiés. Aucun nettoyage d'historique destructif ni push forcé ne sera réalisé ; si un secret historique est découvert, il devra être révoqué puis traité séparément.

Le contrôle du 22 novembre 2026 confirme que l'arbre actuel respecte cette règle. Il confirme aussi que des commits déjà atteignables depuis `origin/develop` contiennent les chemins historiques `.env`, Firebase et certificat TLS. Le push de la branche de rénovation reste donc suspendu jusqu'à la révocation ou au renouvellement de ces secrets et à une décision humaine sur une réécriture coordonnée de l'historique ou sur la conservation de cet historique connu.

## Prochaine décision attendue

Après vérification du diff et des tests listés ci-dessus, confirmer explicitement le push de la branche `codex/renovation-complete` vers `origin`. Le push ne sera pas effectué avant cette confirmation.
