# HEXID MAPPING

**Donnons vie à vos façades.**

Application de gestion interne HEXID — **plan Firebase Spark (gratuit)**, **sans Firebase Storage**, **sans Cloud Functions**.

Prêt à pousser sur **GitHub** et à publier sur **GitHub Pages**.

---

## Stack

- React + TypeScript + Vite
- Tailwind CSS + Lucide React
- Firebase Auth + Firestore uniquement
- FullCalendar
- Compatible Spark

---

## Installation locale

```bash
git clone <ton-repo>
cd hexid-mapping
cp .env.example .env
npm install
npm run dev
```

Ouvre http://localhost:5173

---

## Configuration Firebase (Spark)

1. **Authentication** → Email/Password activé  
2. **Firestore** créé  
3. Coller `firestore.rules` → Publish  
4. **Pas besoin de Storage**  
5. **Pas besoin de Cloud Functions**

### Premier admin (manuel, une seule fois)

1. Authentication → Add user (email + mot de passe) → copier l’**UID**
2. Firestore → collection `users`, document ID = **UID** :

```
uid (string)         = même UID
username (string)    = ethan.morgado
email (string)       = ton email
displayName (string) = Ethan Morgado
role (string)        = admin
permissions (map)    = {}
active (boolean)     = true
createdAt (string)   = 2026-12-11T00:00:00.000Z
```

3. Collection `usernames`, document ID = `ethan.morgado` :

```
username (string) = ethan.morgado
email (string)    = ton email
uid (string)      = même UID
```

4. Connexion app : identifiant `ethan.morgado` + mot de passe

Les comptes suivants se créent dans **Administration** (instance Auth secondaire, sans Cloud Function).

---

## Déploiement GitHub Pages

### Option A — sous-dossier (ex. `username.github.io/hexid-manage/`)

```bash
# Dans vite.config, base est géré par :
npm run build:gh
```

Cela utilise `VITE_BASE=/hexid-manage/`.  
Si ton repo s’appelle autrement, modifie le script dans `package.json` :

```json
"build:gh": "tsc -b && VITE_BASE=/NOM-DU-REPO/ vite build"
```

Puis publie le contenu du dossier `dist/` sur la branche `gh-pages` (ou via GitHub Actions / Settings → Pages → Deploy from branch / folder).

### Option B — domaine racine (user site ou custom domain)

```bash
npm run build
```

(`base` = `./` par défaut)

### SPA (routes React)

Le fichier `public/404.html` redirige vers `index.html` pour que les routes `/projects`, `/admin`, etc. fonctionnent sur GitHub Pages.

### Domaines autorisés Auth

Firebase Console → Authentication → Settings → Authorized domains :

- `localhost`
- `ton-username.github.io`

---

## Modules

| Module | Spark |
|--------|-------|
| Login username | ✅ |
| Dashboard | ✅ |
| Projets | ✅ |
| Matériel | ✅ |
| Clients | ✅ |
| Demandes | ✅ |
| Calendrier | ✅ |
| Messagerie | ✅ |
| Tâches | ✅ |
| Équipe | ✅ |
| Administration (création comptes) | ✅ |
| Finances (protégé) | ✅ structure |
| Documents | ✅ sans Storage (liens externes) |
| Mentions légales | ✅ (MadMapper, IA, SACEM…) |

---

## Mentions légales

Page **Mentions légales** dans le menu : MadMapper (licences / factures), outils d’IA, SACEM, open source, données personnelles.  
À compléter avec raison sociale, SIRET, adresse.

---

## Structure

```
hexid-mapping/
├── public/404.html          # SPA GitHub Pages
├── src/
│   ├── pages/Legal/         # Mentions légales
│   ├── pages/Administration # Création comptes Spark
│   ├── services/firebase/   # Auth + Firestore (pas de Storage)
│   └── ...
├── firestore.rules
├── .env.example
└── README.md
```

---

HEXID Mapping — Spark · GitHub-ready · sans Storage.
