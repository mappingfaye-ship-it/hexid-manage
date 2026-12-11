# Déploiement GitHub Pages — hexid-manage

URL cible : https://mappingfaye-ship-it.github.io/hexid-manage/

## 1. Sur ton PC

```bash
unzip hexid-mapping.zip
cd hexid-mapping
cp .env.example .env
npm install
npm run build
```

Le dossier **`dist/`** est généré. C’est **uniquement** ce dossier qu’il faut mettre sur GitHub Pages.

## 2. Contenu de dist/ (vérifier)

Après le build tu dois voir :

```
dist/
  index.html
  404.html
  favicon.svg
  assets/
    index-xxxxx.js
    index-xxxxx.css
```

Dans `dist/index.html`, les scripts doivent commencer par `/hexid-manage/assets/...`  
Si tu vois `/assets/...` sans `hexid-manage`, le base est faux.

## 3. Publier sur GitHub

### Méthode simple (branche gh-pages)

```bash
# depuis le dossier hexid-mapping
npm install -g gh-pages   # une fois
npx gh-pages -d dist
```

Puis dans le repo GitHub :
Settings → Pages → Source : branch **gh-pages** / root

### Méthode manuelle

1. Crée une branche `gh-pages`
2. Mets **le contenu de dist/** à la racine de cette branche
   (index.html doit être à la racine de gh-pages, pas dans un sous-dossier dist)
3. Settings → Pages → branch gh-pages

## 4. Firebase

Authentication → Settings → Authorized domains → ajouter :
`mappingfaye-ship-it.github.io`

## 5. Test

Ouvre : https://mappingfaye-ship-it.github.io/hexid-manage/

Si page blanche → F12 → Console → envoie l’erreur rouge.

Erreurs fréquentes :
- `Failed to load resource /assets/...` → mauvais base (pas /hexid-manage/)
- `404 on index-xxx.js` → tu as publié le code source au lieu de dist/
- Erreur Firebase → domaine non autorisé ou mauvais projet
