<p align="center">
  <img src="public/mascott.png" alt="EKO Mascot" width="160" />
</p>

<h1 align="center">EKO3D — AI Night Challenge 2026</h1>

<p align="center">
  <b>Augmented Reality + Artificial Intelligence Experience</b><br/>
  An interactive 3D mascot that lives in your camera, talks to you, and takes selfies with you.
</p>

<p align="center">
  <a href="https://eko3d.vercel.app">🚀 Live Demo</a> •
  <a href="#features">Features</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#getting-started">Getting Started</a>
</p>

---

## 📖 What is EKO3D?

**EKO3D** is a web-based Augmented Reality experience built for the **AI Night Challenge 2026 (AINC'26)** competition. Point your phone camera at the EKO image target, and a 3D robot mascot appears in your world. You can drag it around, resize it, make it dance, talk to it with your voice, and take photos & videos with it — all from your browser, no app install needed.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎯 **Image Target Detection** | Scans a printed marker to spawn the 3D avatar using MindAR |
| 🤖 **3D Mascot** | A procedurally built robot (purple hoodie, white helmet, jetpack) using Three.js geometry — no external 3D files needed |
| 🖐️ **Drag & Pinch** | Move the avatar anywhere with one finger, pinch to resize (mouse + wheel on desktop) |
| 💃 **Animations** | 6 smooth animations: idle, welcome/talking, wave, dance, jump, spin |
| 🎤 **Voice Chat (Speech-to-Text)** | Tap the mic, speak — your words appear as text next to the avatar's mouth in real-time |
| 🧠 **AI Conversation (Gemini)** | Your speech is sent to Google Gemini; EKO replies with a short, fun response and speaks it out loud |
| 📸 **Photo Capture** | Composite photo (camera background + 3D avatar overlay) — avatar freezes at exact position |
| 🎬 **Video Recording** | Records camera + avatar as a combined video |
| 📤 **Share / Download** | Uses Web Share API on mobile, falls back to direct download on desktop |
| 🤳 **Camera Flip** | Switch between front (selfie) and back camera |
| 🔊 **Text-to-Speech** | The avatar speaks out loud in French using the Web Speech API |
| 🎉 **Confetti & Animations** | Confetti burst on first detection, welcome intro sequence |

---

## 🛠️ Tech Stack

### Core

| Technology | Role |
|---|---|
| [Three.js](https://threejs.org/) `v0.153` | 3D rendering engine — scene, camera, lighting, geometry |
| [MindAR](https://hiukim.github.io/mind-ar-js-doc/) `v1.2.5` | Image-target AR detection in the browser |
| [Vite](https://vitejs.dev/) `v4.5` | Build tool & dev server |

### AI & APIs

| Technology | Role |
|---|---|
| [Google Gemini API](https://ai.google.dev/) (`gemini-2.0-flash`) | Generates the avatar's conversational replies |
| [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) — SpeechRecognition | Converts your voice to text in real-time |
| [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis) — SpeechSynthesis | Text-to-speech for the avatar's voice |

### Deployment

| Technology | Role |
|---|---|
| [Vercel](https://vercel.com/) | Hosting + serverless functions for API proxy |

---

## 📂 Project Structure

```
eko3d/
├── api/                    # Vercel serverless functions
│   ├── gemini.js           #   → Gemini API proxy (chat)
│   └── hunyuan.js          #   → Hunyuan3D proxy (unused, kept for reference)
├── public/
│   ├── mascott.png         # Mascot image (splash screen)
│   └── targets.mind        # MindAR compiled image target
├── src/
│   ├── main.js             # Core app logic (~1100 lines)
│   ├── models/
│   │   └── Mascot.js       # Procedural 3D mascot builder
│   ├── api/
│   │   └── hunyuan3d.js    # Hunyuan3D API client (reference)
│   ├── loaders/
│   │   └── GLTFLoader.js   # GLB model loader (reference)
│   └── styles/
│       └── index.css       # Full UI styling (glassmorphism)
├── index.html              # App shell
├── package.json
├── vercel.json             # Vercel build config
└── .npmrc                  # ignore-scripts for native deps
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### Install & Run Locally

```bash
# Clone the repository
git clone https://github.com/Nermine-1/eko3dexperience.git
cd eko3dexperience

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open `https://localhost:5173` on your phone (must be HTTPS for camera access).

### Environment Variables

Create a `.env` file or set in your Vercel dashboard:

```
GEMINI_API_KEY=your_gemini_api_key_here
```

### Deploy to Vercel

```bash
npm install -g vercel
vercel --prod
```

---

## 📱 How to Use

1. **Open** [eko3d.vercel.app](https://eko3d.vercel.app) on your phone
2. **Tap** "DÉMARRER L'EXPÉRIENCE"
3. **Point** your camera at the EKO image target below
4. **EKO appears!** He greets you with a welcome animation
5. **Drag** him anywhere with your finger, **pinch** to resize
6. **Tap animations** (Wave, Dance, Jump, Spin) on the bottom bar
7. **Tap the mic** 🎤 and speak — your words appear next to EKO, then he replies using AI
8. **Take a photo** 📸 or **record a video** 🎬 with EKO in frame
9. **Share** directly to social or download to your device

### Image Target

Print this image or display it on a screen, then point your camera at it:

<p align="center">
  <img src="public/mascott.png" alt="EKO Image Target" width="200" />
</p>

---

## 🏗️ Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
│  Camera Feed │────▶│   MindAR     │────▶│  Target Detected │
│  (getUserMedia)    │  (Image AR)  │     │  → Stop MindAR   │
└──────────────┘     └──────────────┘     └────────┬─────────┘
                                                    │
                                          ┌─────────▼──────────┐
                                          │   Free Mode        │
                                          │  ┌───────────────┐ │
                                          │  │ Three.js Scene │ │
                                          │  │  + Camera BG   │ │
                                          │  │  + 3D Mascot   │ │
                                          │  └───────────────┘ │
                                          │  Touch Drag/Pinch  │
                                          │  Animations Loop   │
                                          └────────┬───────────┘
                                                   │
                     ┌─────────────────────────────┼──────────────────────┐
                     │                             │                      │
              ┌──────▼──────┐            ┌─────────▼────────┐   ┌────────▼────────┐
              │   Mic/Voice │            │  Photo Capture   │   │ Video Recording │
              │ SpeechRecog │            │ Pause → Render   │   │ Composite 30fps │
              │  → Gemini   │            │ → Composite      │   │ → MediaRecorder │
              │  → TTS      │            │ → Share/Download │   │ → Share/Download│
              └─────────────┘            └──────────────────┘   └─────────────────┘
```

---

## 🤖 AI Integration Details

### Google Gemini (Conversational AI)
- Model: `gemini-2.0-flash` (fast, low-latency)
- Proxied through Vercel serverless function (`/api/gemini`) to keep the API key secure
- System prompt gives EKO a personality: a cheerful French-speaking robot mascot
- Responses are capped at 80 tokens for snappy replies

### Web Speech API (Voice)
- **SpeechRecognition**: Real-time speech-to-text with interim results (shows words as you speak)
- **SpeechSynthesis**: EKO speaks the Gemini reply in French (or detected language)

---

## 🎨 Design

- **Glassmorphism UI** — frosted glass panels with `backdrop-filter: blur()`
- **Dark gradient theme** — deep purple to black
- **Typography**: Orbitron (titles), Exo 2 (body), Share Tech Mono (status)
- **Responsive** — designed mobile-first for phone cameras
- **No external 3D assets** — the mascot is 100% built with Three.js primitives

---

## 👤 Author

**Nermine Fekih** — [GitHub](https://github.com/Nermine-1)

Built for **AI Night Challenge 2026 (AINC'26)** by **ARSII**

---

## 📄 License

This project is open source under the [MIT License](LICENSE).
