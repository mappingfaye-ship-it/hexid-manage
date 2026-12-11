# HEXID MAPPING

**Donnons vie à vos façades.**

Application web professionnelle de gestion d’événementiel / mapping pour l’équipe HEXID.

**100 % compatible plan gratuit Firebase Spark** — aucune Cloud Function requise.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Lucide React
- Firebase Authentication (Email/Password + login par identifiant)
- Cloud Firestore
- Firebase Storage
- Firebase Hosting
- FullCalendar

## Installation

```bash
cd hexid-mapping
cp .env.example .env
npm install
npm run dev
```

Ouvrez http://localhost:5173

## Configuration Firebase (plan gratuit Spark)

### 1. Activer Authentication

Console Firebase → Authentication → Sign-in method → **Email/Password** → Activer.

### 2. Règles Firestore

Console → Firestore → Règles → coller le contenu de `firestore.rules` → Publier.

### 3. Règles Storage

Console → Storage → Règles → coller le contenu de `storage.rules` → Publier.

### 4. Index (recommandé)

```bash
firebase deploy --only firestore:indexes
```

Ou créer les index demandés quand la console affiche un lien d’erreur.

---

## Premier administrateur (bootstrap unique)

Tant qu’aucun compte n’existe, créez le premier admin **manuellement** :

### Étape A — Authentication

1. Authentication → Users → **Add user**
2. Email : `ethan@votredomaine.com`
3. Mot de passe : (choisissez-en un)
4. Notez l’**UID** généré

### Étape B — Document `users/{UID}`

Dans Firestore, collection `users`, document ID = l’UID :

```json
{
  "uid": "COLLER_LUID_ICI",
  "username": "ethan.morgado",
  "email": "ethan@votredomaine.com",
  "displayName": "Ethan Morgado",
  "firstName": "Ethan",
  "lastName": "Morgado",
  "role": "admin",
  "permissions": {},
  "active": true,
  "createdAt": "2026-12-11T00:00:00.000Z"
}
```

> Le rôle `admin` donne automatiquement tous les droits dans l’application.

### Étape C — Document `usernames/ethan.morgado`

```json
{
  "username": "ethan.morgado",
  "email": "ethan@votredomaine.com",
  "uid": "COLLER_LUID_ICI"
}
```

### Étape D — Connexion

Connectez-vous dans l’app avec :
- **Identifiant** : `ethan.morgado`
- **Mot de passe** : celui choisi à l’étape A

---

## Créer les comptes suivants (depuis l’app)

Une fois connecté en admin :

1. Menu **Administration**
2. Bouton **Créer un compte**
3. Remplir identifiant, email, mot de passe, rôle
4. Valider

Le système utilise une **instance Firebase secondaire** pour créer le compte Auth **sans vous déconnecter**. Aucune Cloud Function n’est nécessaire → compatible Spark.

Vous pouvez ensuite :
- Changer le rôle d’un membre
- Suspendre / réactiver un compte

---

## Salon #general (messagerie)

Dans Firestore, collection `conversations`, créez un document :

```json
{
  "type": "public",
  "name": "#general",
  "description": "Salon général HEXID",
  "memberIds": [],
  "adminIds": ["VOTRE_UID_ADMIN"],
  "createdAt": "2026-12-11T00:00:00.000Z",
  "updatedAt": "2026-12-11T00:00:00.000Z",
  "createdBy": "VOTRE_UID_ADMIN"
}
```

Les messages sont dans la sous-collection `messages`.

---

## Déploiement Hosting

```bash
npm run build
firebase deploy --only hosting
```

(Sur Spark, Hosting est disponible dans les limites gratuites.)

---

## Quotas gratuits Spark (rappel)

| Service | Quota gratuit approximatif |
|---------|----------------------------|
| Firestore lectures | 50 000 / jour |
| Firestore écritures | 20 000 / jour |
| Firestore stockage | 1 Go |
| Authentication | 50 000 utilisateurs actifs / mois |
| Hosting | 10 Go stockage, transfert limité |

Pour une équipe de quelques personnes, ces quotas sont largement suffisants.

---

## Structure du projet

```
hexid-mapping/
├── src/
│   ├── components/layout/     # Sidebar, TopBar…
│   ├── pages/                 # Dashboard, Projets, Matériel, Admin…
│   ├── services/firebase/     # config (app principale + instance secondaire)
│   ├── contexts/AuthContext   # login par username
│   └── types/
├── firestore.rules
├── storage.rules
├── firestore.indexes.json
├── firebase.json
└── .env.example
```

Le dossier `functions/` peut être ignoré : il n’est **pas requis** sur Spark.

---

## Sécurité

- Permissions vérifiées dans les **règles Firestore** (pas seulement dans l’UI)
- Conversations privées accessibles uniquement aux membres
- Finances, documents et admin protégés
- Mots de passe **jamais** stockés dans Firestore
- Création de comptes réservée aux admins (côté client + règles)

---

HEXID Mapping — compatible plan gratuit Firebase.
