# EKO3D — Guide complet (v3.0)

## Fichiers du projet

```text
eko3d/
├── index.html
├── targets.mind
└── DEMARRAGE.md
```

---

## 1) Préparer le target AR

`targets.mind` doit être généré depuis l’image EKO officielle.

### Génération (MindAR Compiler)
1. Ouvrir : https://hiukim.github.io/mind-ar-js-doc/tools/compile
2. `Add Image` → importer l’image EKO (png/jpg)
3. `Start`
4. Télécharger le fichier généré
5. Le renommer en `targets.mind`
6. Le placer dans le dossier `eko3d/`

---

## 2) Lancer en local

### Option A (Node.js recommandé)
```bash
cd eko3d
npx http-server -p 8080 -c-1 --cors
```
Puis ouvrir : `http://localhost:8080`

### Option B (Python)
```bash
cd eko3d
python -m http.server 8080
```

> Chrome/Edge mobile recommandé. Sur localhost, la caméra fonctionne sans HTTPS.

---

## 3) Déployer (HTTPS public)

### Vercel (recommandé)
```bash
cd eko3d
npx vercel --prod
```

### GitHub Pages
1. Pousser le dossier dans un repo GitHub
2. `Settings` → `Pages`
3. `Deploy from branch`

---

## 4) Fonctionnalités incluses

- Détection image en temps réel (`MindAR`)
- Avatar 3D EKO détaillé (`Three.js`)
- Animations : `idle`, `wave`, `dance`, `jump`, `spin`, `talk`, `flex`
- Commandes vocales FR (`Web Speech API`)
- IA (fallback) avec `Transformers.js` (sentiment)
- Photo AR (composition caméra + 3D + watermark)
- Vidéo AR (composition caméra + 3D)
- Partage natif (`Web Share API`) + fallback copie de lien
- Effets visuels (particules, glow, rings)
- Gestes tactiles : pinch (zoom), swipe (rotation)
- Haptic feedback (si supporté)

---

## 5) Utilisation événement

1. Ouvrir l’URL HTTPS sur smartphone
2. Autoriser la caméra
3. Appuyer sur `DÉMARRER L'EXPÉRIENCE`
4. Pointer vers l’image EKO
5. Utiliser :
   - `📷` Photo
   - `🔴` Vidéo
   - `🎤` Voix
   - `✨` Effets
   - `🔗` Partage

---

## 6) Dépannage rapide

### Écran noir
- Vérifier `targets.mind` présent à la racine
- Vérifier lancement via `http://localhost` ou URL HTTPS
- Autoriser caméra dans le navigateur

### Avatar non détecté
- Recompiler `targets.mind` avec une image plus nette
- Augmenter la luminosité
- Garder l’image target bien visible

### IA indisponible
- Fonctionnement AR reste OK
- Vérifier connexion internet (modèle chargé depuis CDN)
