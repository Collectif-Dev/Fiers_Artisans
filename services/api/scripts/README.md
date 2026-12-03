# Scripts d'exploitation isolés

`migrer-mongo-vers-postgres.cjs` réalise une migration additive et idempotente
des collections `notifications`, `activity_logs`, `portfolio_items` et
`media_files`. Il ne supprime aucune donnée MongoDB.

Le script valide les UUID des utilisateurs et profils artisans avant écriture,
compte les lignes réellement insérées malgré `ON CONFLICT`, puis vérifie que
chaque identifiant MongoDB source existe dans la table PostgreSQL cible. Sa
sortie JSON contient, pour chaque table, les comptes `source`, `inserted` et
`target`.

Avant toute exécution, il faut :

1. sauvegarder MongoDB et PostgreSQL ;
2. restaurer les sauvegardes dans un environnement de staging jetable ;
3. créer les tables PostgreSQL des entités TypeORM ;
4. comparer les comptes et les identifiants après migration ;
5. vérifier l'API, l'application mobile et l'administration ;
6. définir `MIGRATION_CONFIRM=YES` uniquement après validation humaine.

La suppression du service MongoDB, des collections source et des modules chat,
paiement et abonnement est une étape distincte. Elle ne doit pas être déduite
du succès de cette copie.
