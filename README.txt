HEXID MAPPING — version HTML / CSS / JS classique
================================================

1. Uploade TOUT le contenu de ce dossier sur GitHub Pages
   (branche gh-pages, à la racine).

   Structure attendue :
     index.html
     css/style.css
     js/app.js
     js/firebase-config.js

2. Firebase Console
   - Authentication : Email/Password activé
   - Authorized domains : mappingfaye-ship-it.github.io
   - Firestore : coller firestore.rules → Publish

3. Premier admin (manuel une fois)
   Authentication → Add user (email + mdp) → copier UID
   Firestore users/{UID} :
     uid, username, email, displayName, role="admin", active=true, permissions={}
   Firestore usernames/{username} :
     username, email, uid

4. Connexion avec le USERNAME (pas l'email)

URL : https://mappingfaye-ship-it.github.io/hexid-manage/
