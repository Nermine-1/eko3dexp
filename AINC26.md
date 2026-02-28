# 🌟 EKO3D — AINC'26 Experience

## 🎯 The AI Night Challenge - 5th Edition (AINC'26)

Bienvenue à l'expérience immersive **EKO3D** — une application de réalité augmentée révolutionnaire conçue spécifiquement pour **AINC'26** !

### 📋 Description de l'événement
**The AI Night Challenge - 5th Edition (AINC'26)** se concentre sur les développements récents en Intelligence Artificielle et leurs applications dans quatre domaines clés :

🌍 **Environnement** — Solutions IA pour une planète durable
💚 **Santé** — Innovations IA au service du bien-être
💻 **Technologie** — Avancées technologiques et algorithmiques
✈️ **Tourisme innovant** — Réinvention de l'expérience touristique

---

## 🚀 Caractéristiques innovantes

### 1️⃣ **Avatar 3D Dynamique**
- Avatar **EKO** réalisé en temps réel avec Three.js
- Détection par vision par ordinateur avec MindAR
- 7 animations fluides et immersives
- Couleurs thématiques adaptées à chaque domaine AINC'26

### 2️⃣ **4 Domaines Thématiques**
Sélectionnez les domaines AINC'26 **directement dans l'interface** :

| Domaine | Couleur | Emoji | Commande Vocale |
|---------|---------|-------|-----------------|
| 🌿 Environnement | Vert Émeraude | 🌿 | "environnement" |
| ❤️ Santé | Rose Vibrante | ❤️ | "santé" |
| 💻 Technologie | Cyan Neon | 💻 | "tech" / "technologie" |
| ✈️ Tourisme | Orange Doré | ✈️ | "tourisme" / "voyage" |

**Chaque domaine change :**
- 🎨 Les couleurs de l'avatar et des particules
- 💬 Le message de bienvenue contextuel
- ✨ L'ambiance visuelle globale

### 3️⃣ **Commandes Vocales AINC'26**
Parlez à **EKO** en français pour contrôler l'expérience :

**Animations :**
- *"Bonjour"* → Salutation chaleureuse
- *"Danse"* → Animation danse
- *"Saute"* → Boost d'énergie
- *"Tourne"* → Rotation spectaculaire
- *"Parle"* → Présentation d'EKO
- *"Flex"* → Affichage de puissance

**Contrôles Médias :**
- *"Photo"* → Capture screenshot AR
- *"Vidéo"* → Enregistrement vidéo **avec audio et microphone**
- *"Partage"* → Partage social Web Share API

**AINC'26 Spécifique :**
- *"Environnement"* → Thème Environnement
- *"Santé"* → Thème Santé
- *"Technologie"* → Thème Technologie
- *"Tourisme"* → Thème Tourisme
- *"Aide"* → Liste complète des commandes
- *"C'est quoi AINC ?"* → Description de l'événement

### 4️⃣ **Intelligence Artificielle Intégrée**
- **Transformers.js** : Analyse de sentiment en temps réel
- Détection d'émotions : POSITIVE → animations joyeuses
- Réponses contextuelles basées sur le sentiment de l'utilisateur
- Mode IA : affichage du pourcentage de confiance

### 5️⃣ **Capture Multimédia Avancée**
✅ **Enregistrement Vidéo + Audio :**
- Capture de la **caméra + avatar 3D**
- **Microphone inclus** (demande d'accès au démarrage)
- Codec WebM haute qualité (VP9 + Opus)
- Notifications en temps réel du statut de capture

✅ **Photo AR :**
- Composite caméra + 3D avec watermark AINC'26
- Téléchargement ou partage direct

---

## 🎮 Guide d'Utilisation

### 📱 Pour commencer :

1. **Accédez à l'application :**
   - 🌐 https://eko3d.vercel.app
   - Ou localement : http://localhost:8080

2. **Cliquez sur "DÉMARRER L'EXPÉRIENCE"**
   - Accordez l'accès caméra
   - Accédez au microphone pour les commandes vocales et l'audio vidéo

3. **Pointez vers la cible :**
   - Présentez l'avatar **EKO** imprimé ou sur écran
   - L'avatar 3D devrait apparaître en réalité augmentée
   - **Message de bienvenue AINC'26 s'affiche** 🎉

4. **Explorez les domaines :**
   - Cliquez sur les **4 boutons thématiques à gauche**
   - Ou dites *"environnement"*, *"santé"*, *"tech"*, *"tourisme"*

5. **Interagissez :**
   - Cliquez sur les animations à droite
   - Parlez à EKO avec le **microphone** (🎤)
   - Capturez avec **photo** (📷) ou **vidéo** (🔴)
   - Partagez avec le **bouton partage** (🔗)

### 🎨 Interface Responsive
- ✅ Optimisé pour **smartphone et tablet**
- ✅ Support **portrait et landscape**
- ✅ PWA (Progressive Web App) - installable
- ✅ Fonctionne **offline** après installation

---

## 🔧 Architecture Technique

### Stack Technologique
| Composant | Technologie | Version |
|-----------|-------------|---------|
| Réalité Augmentée | MindAR | 1.2.5 ES Module |
| Rendu 3D | Three.js | 0.153.0 |
| IA Sentiment | Transformers.js | 2.17.1 |
| Reconnaissance Vocale | Web Speech API | Native |
| Capture Vidéo | MediaRecorder API | Native + Microphone |
| Framework | Vanilla JS (ES Modules) | Latest |

### Architecture ES Modules
```javascript
// Import Map
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.153.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.153.0/examples/jsm/"
  }
}

// Dynamic imports pour libéraires
const mind = await import('https://cdn.jsdelivr.net/npm/mindar@1.2.5/dist/index.es.js');
```

### Types de fichiers
- `index.html` — Application complète (single-file)
- `targets.mind` — Cible MindAR compilée (image recognition)
- `.vercel/` — Configuration Vercel

---

## 📊 Données & Métriques

### Performances
- **FPS** : 30-60 fps (temps réel)
- **Latence AR** : < 100ms
- **Taille bundle** : ~250KB (gzipped)
- **Temps de chargement** : 2-4s

### Compatibilité
- ✅ Chrome/Chromium (recommandé)
- ✅ Safari 14+
- ✅ Firefox (support expérimental)
- ✅ Android native
- ✅ iOS (via Web App)

---

## 🌈 Palette de couleurs AINC'26

```css
--theme-env: #00ff88;        /* Vert Émeraude - Environnement */
--theme-health: #ff4477;     /* Rose Vibrante - Santé */
--theme-tech: #00d4ff;       /* Cyan Neon - Technologie */
--theme-tourism: #ffaa00;    /* Orange Doré - Tourisme */
```

### Effets Visuels
- 🌟 Particules flottantes colorées
- 💫 Anneaux de rotation tournoyants
- ✨ Pulsations d'énergie du core
- 🔄 Animations fluides du personnage
- 🎆 Confetti de célébration

---

## 📸 Galerie d'Animations

| Animation | Emoji | Description |
|-----------|-------|-------------|
| **IDLE** | 😴 | Pose de repos avec léger balancement |
| **WAVE** | 👋 | Salutation chaleureuse |
| **DANCE** | 💃 | Mouvements de danse énergiques |
| **JUMP** | ⚡ | Sauts avec boost |
| **SPIN** | 🌀 | Rotation rapide sur soi-même |
| **TALK** | 💬 | Animation de parole |
| **FLEX** | 💪 | Affichage de puissance |

---

## 🎤 Exemples de Dialogues

### Détection POSITIVE :
```
Utilisateur: "C'est trop génial!"
EKO: "😄 Sentiment positif détecté! Je danse!"
[Avatar danse]
```

### Par Domaine
```
Utilisateur: "Environnement"
EKO: "🌿 Environnement
     Préserver notre planète avec l'IA !"
[Avatar brille en vert émeraude]
```

```
Utilisateur: "Tourisme"
EKO: "✈️ Tourisme
     Réinventer le tourisme avec l'IA !"
[Avatar brille en orange doré]
```

---

## 🚀 Déploiement

### Production
✅ **Vercel** (déploiement actif)
- URL: https://eko3d.vercel.app
- Alias personnalisé disponible

### Développement Local
```bash
# Démarrer le serveur local
cd eko3d
http-server -p 8080 --gzip

# Ouvrir http://localhost:8080
```

### Build & Optimisation
- ES Modules pour performance
- CDN pour dépendances (three.js, MindAR, Transformers)
- Gzip compression
- Image lazy-loading

---

## 📝 Crédits & Remerciements

**Développement AINC'26** - Février 2026

**Technologies:**
- MindAR pour la détection AR
- Three.js pour le rendu 3D
- Transformers.js (Hugging Face) pour l'IA
- Web APIs natives pour voix et média

**Conçu pour :** The AI Night Challenge - 5th Edition (AINC'26)

---

## 🎯 Prochaines améliorations

- [ ] Support AR.js pour WebGL legacy
- [ ] Modèles 3D personnalisables par thème
- [ ] Intégration Azure Cognitive Services
- [ ] Classroom mode (multi-utilisateur)
- [ ] Analytics dashboard
- [ ] Localisation (EN, ES, AR)

---

**EKO3D est votre porte d'entrée vers l'avenir de l'IA ! 🌟**

---

*Dernière mise à jour: 28 février 2026*
*Version: 3.0 - AINC'26 Edition*
