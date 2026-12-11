# HEXID MAPPING

Application de gestion HEXID — Firebase Spark (Auth + Firestore).

## Démarrage

```bash
cp .env.example .env
npm install
npm run build
```

Uploadez le **contenu** de `dist/` sur la branche GitHub Pages `gh-pages`.

URL : https://mappingfaye-ship-it.github.io/hexid-manage/

## Premier admin

1. Authentication → créer user email/mdp → noter UID  
2. Firestore `users/{UID}` : username, email, displayName, role=`admin`, active=`true`, permissions=`{}`  
3. Firestore `usernames/{username}` : username, email, uid  
4. Connexion avec le **username** (pas l’email)

## Fonctionnalités

- Clients, projets, matériel : CRUD réel
- Associer matériel à un projet
- Sorties / retours DÉCHARGÉ · RECHARGÉ + PDF A4
- Administration : créer comptes, rôles, suspension
- Profil + photo de profil (sans Storage)
- Calendrier, messagerie, tâches, mentions légales

## Firebase

- Publier `firestore.rules`
- Authorized domains : `localhost`, `mappingfaye-ship-it.github.io`
