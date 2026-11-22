# Certificats TLS locaux

Les certificats et clés privés de Nginx ne doivent jamais être suivis par Git.
Déposer ici uniquement des fichiers générés pour l'environnement local, ignorés
par `.gitignore`.

Pour générer un certificat auto-signé de développement, utiliser une commande
équivalente à la suivante depuis ce dossier :

```sh
openssl req -x509 -nodes -newkey rsa:2048 -days 30 \
  -keyout privkey.pem -out fullchain.pem \
  -subj "/C=CI/ST=Abidjan/L=Abidjan/O=Fiers Artisans/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

Les certificats de staging et de production doivent être fournis par leur
gestionnaire de secrets ou leur autorité de certification, jamais par le dépôt.
