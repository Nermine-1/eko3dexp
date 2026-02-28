import './styles/index.css';
import * as THREE from 'three';
import { createMascot } from './models/Mascot.js';
import { generate3DFromImage, getCachedModel, cacheModel } from './api/hunyuan3d.js';
import { loadGLBFromBlob } from './loaders/GLTFLoader.js';

// ── UTILS ──
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const vibrate = (ms = 20) => { try { navigator.vibrate?.(ms); } catch (e) { } };

// ── UI INITIALIZATION (ASAP) ──
const initSplash = () => {
    const startBtn = $('btn-start');
    
    if (startBtn) {
        // Attach click event immediately
        startBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('[EKO3D] Start button clicked!');
            startBtn.disabled = true;
            startBtn.textContent = 'CHARGEMENT...';
            boot();
        };
        console.log('[EKO3D] Start button listener attached immediately');
    } else {
        console.error('[EKO3D] Start button not found!');
    }
};

// Start UI countdown immediately
if (document.readyState === 'complete') initSplash();
else window.addEventListener('load', initSplash);

// ── HEAVY ENGINE LOAD (Non-blocking for UI) ──
const loadMindAR = async () => {
    try {
        const { MindARThree } = await import('mind-ar/dist/mindar-image-three.prod.js');
        console.log('[EKO3D] MindAR loaded successfully via ES module');
        return MindARThree;
    } catch (e) {
        console.error('[EKO3D] MindAR import failed:', e);
        throw new Error('Impossible de charger le moteur AR. Vérifiez votre connexion.');
    }
};

// ── STATE ──
let MindARThree;
let mindThree;
let renderer, scene, camera, clock;
let mascot, parts = {};
let isDetected = false;
let avatarLocked = false;
let currentAnim = 'idle';
let animTime = 0;
let bubbleTimeout;
let speechActive = false;
let generated3DModel = null;
let useGeneratedModel = false;
let welcomePhase = false; // true during intro welcome animation
let welcomeTimer = 0;

// ── TEXT-TO-SPEECH ──
function speak(text, rate = 0.9) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    function doSpeak() {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'fr-FR';
        utterance.rate = rate;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const frVoice = voices.find(v => v.lang.startsWith('fr'));
        if (frVoice) utterance.voice = frVoice;
        window.speechSynthesis.speak(utterance);
    }

    if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => { doSpeak(); };
    } else {
        doSpeak();
    }
}

// ── BUBBLE ──
function showBubble(msg, duration = 4000) {
    const el = $('bubble');
    if (!el) return;
    el.innerHTML = msg;
    el.classList.add('on');
    clearTimeout(bubbleTimeout);
    bubbleTimeout = setTimeout(() => el.classList.remove('on'), duration);
}

// ── DOWNLOAD TOAST ──
let toastTimeout;
function showToast(msg = 'Saved!', icon = '✅') {
    const toast = $('download-toast');
    if (!toast) return;
    toast.querySelector('.toast-icon').textContent = icon;
    toast.querySelector('.toast-text').textContent = msg;
    toast.classList.add('on');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('on'), 3000);
}

// ── MOBILE-FRIENDLY DOWNLOAD ──
async function downloadBlob(blob, filename) {
    // Try Web Share API first (best for mobile)
    if (navigator.canShare && navigator.canShare({ files: [new File([blob], filename)] })) {
        try {
            await navigator.share({
                files: [new File([blob], filename, { type: blob.type })],
                title: 'EKO3D Capture',
            });
            showToast('Shared!', '📤');
            return;
        } catch (e) {
            if (e.name === 'AbortError') return; // user cancelled
        }
    }
    // Fallback: create download link
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded!', '📥');
}

// ── COMPOSITE PHOTO (camera bg + 3D avatar) ──
function captureCompositePhoto() {
    const arContainer = $('ar-container');
    const video = arContainer ? arContainer.querySelector('video') : null;
    const canvas3D = freeRenderer ? freeRenderer.domElement : (renderer ? renderer.domElement : null);
    
    const w = window.innerWidth * Math.min(window.devicePixelRatio, 2);
    const h = window.innerHeight * Math.min(window.devicePixelRatio, 2);
    
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const ctx = offscreen.getContext('2d');
    
    // Draw camera video as background
    if (video && video.videoWidth) {
        ctx.drawImage(video, 0, 0, w, h);
    } else {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, h);
    }
    
    // Draw 3D canvas on top (avatar with transparency) — do NOT re-render, use current buffer
    if (canvas3D) {
        ctx.drawImage(canvas3D, 0, 0, w, h);
    }
    
    return offscreen;
}

// Load 3D Model
async function load3DModel(statusElement) {
    try {
        statusElement.textContent = 'CHARGEMENT MODÈLE 3D...';
        console.log('[EKO3D] Loading 3D model...');
        
        // Use geometric mascot model directly - no API needed
        // This is faster and more reliable than trying to generate via Hunyuan3D
        useGeneratedModel = false;
        console.log('[EKO3D] Using geometric model (no API required)');
        statusElement.textContent = 'MODÈLE CHARGÉ';
        
    } catch (error) {
        console.error('[EKO3D] 3D model loading failed:', error);
        statusElement.textContent = 'UTILISATION MODÈLE PAR DÉFAUT';
    }
}

// ── BOOT SEQUENCE ──
async function boot() {
    const status = $('boot-status');
    status.style.display = 'block';
    status.textContent = 'PRÉPARATION DES SYSTÈMES...';
    vibrate(30);

    try {
        // Speak greeting immediately on user click
        speak('Bienvenue sur EKO 3D ! Préparez-vous pour l\'expérience.');

        status.textContent = 'GÉNÉRATION 3D...';
        await load3DModel(status);

        status.textContent = 'CHARGEMENT DU MOTEUR...';
        MindARThree = await loadMindAR();

        status.textContent = 'AUTORISATION CAMÉRA...';
        await initAR();

        status.textContent = 'PRÊT !';
        await sleep(500);

        $('splash').classList.add('gone');
        $('hud').classList.add('on');

        showBubble('👋 Salut ! Je suis EKO. Pointez la caméra vers l\'avatar !');

    } catch (err) {
        console.error('[EKO3D] Boot error:', err);
        status.textContent = 'ERREUR: ' + err.message;
        status.style.color = '#ff4444';
        speak('Désolé, une erreur est survenue pendant le chargement.');
    }
}

// ── AR INITIALIZATION ──
async function initAR() {
    mindThree = new MindARThree({
        container: $('ar-container'),
        imageTargetSrc: '/targets.mind',
        maxTrack: 1,
        uiLoading: 'no',
        uiScanning: 'no',
        uiError: 'no'
    });

    const { renderer: r, scene: s, camera: c } = mindThree;
    renderer = r;
    scene = s;
    camera = c;
    clock = new THREE.Clock();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    const directional = new THREE.DirectionalLight(0xffffff, 1.0);
    directional.position.set(1, 2, 3);
    scene.add(ambient, directional);

    // Mascot (use generated model if available)
    const anchor = mindThree.addAnchor(0);

    if (useGeneratedModel && generated3DModel) {
        mascot = generated3DModel;
        console.log('[EKO3D] Using Hunyuan3D generated model');
    } else {
        mascot = createMascot();
        console.log('[EKO3D] Using geometric fallback model');
    }

    mascot.visible = true;
    mascot.scale.setScalar(0.6);
    anchor.group.add(mascot);

    anchor.onTargetFound = () => {
        if (avatarLocked) return;
        isDetected = true;
        avatarLocked = true;
        console.log('[EKO3D] Target found! Launching free mode...');
        $('status-text').textContent = 'EKO DÉTECTÉ !';

        // Completely hide scanner
        const scanner = $('scanner');
        if (scanner) scanner.classList.add('hidden');

        // Enable interaction controls + show rescan button
        const animMenu = $('anim-menu');
        const controls = $('controls-bottom');
        const rescanBtn = $('btn-rescan');
        if (animMenu) animMenu.classList.add('active');
        if (controls) controls.classList.add('active');
        if (rescanBtn) rescanBtn.classList.add('visible');

        showBubble('✨ EKO est là ! Prenez des selfies !');
        vibrate([30, 50, 30]);
        spawnConfetti();

        // Stop MindAR animation loop + engine
        try {
            renderer.setAnimationLoop(null);
            mindThree.stop();
            console.log('[EKO3D] MindAR stopped');
        } catch(e) { console.warn('[EKO3D] MindAR stop:', e); }

        // Launch independent 3D view with camera background
        try {
            launchFreeMode();
        } catch(e) {
            console.error('[EKO3D] launchFreeMode error:', e);
        }
    };

    // Avatar stays visible — user controls when to rescan
    anchor.onTargetLost = () => {};

    await mindThree.start();
    renderer.setAnimationLoop(renderLoop);
}

// ── FREE MODE (post-detection: own renderer + camera background) ──
let freeRenderer, freeScene, freeCamera, freeClock;
let cameraStream = null;
let facingMode = 'environment';
let freeRunning = false;

function launchFreeMode() {
    const arContainer = $('ar-container');

    // Clear MindAR's DOM content
    arContainer.innerHTML = '';

    // 1) Create video element for camera background
    const video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('muted', '');
    video.muted = true;
    video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;';
    arContainer.appendChild(video);

    // 2) Create our own Three.js renderer (transparent, overlays video)
    freeRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    freeRenderer.setSize(window.innerWidth, window.innerHeight);
    freeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    freeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    freeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    freeRenderer.toneMappingExposure = 1.2;
    freeRenderer.domElement.style.cssText = 'position:absolute;inset:0;z-index:1;';
    arContainer.appendChild(freeRenderer.domElement);

    // Update global renderer reference for photo/video capture
    renderer = freeRenderer;

    // 3) Create scene with lighting
    freeScene = new THREE.Scene();
    scene = freeScene;

    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    const directional = new THREE.DirectionalLight(0xffffff, 1.0);
    directional.position.set(1, 2, 3);
    freeScene.add(ambient, directional);

    // 4) Create camera
    freeCamera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    freeCamera.position.set(0, 0, 3);
    freeCamera.lookAt(0, 0, 0);
    camera = freeCamera;

    // 5) Create a FRESH mascot — centered, small for photos
    mascot = createMascot();
    mascot.position.set(0, -0.2, 0);
    mascot.rotation.set(0, 0, 0);
    mascot.scale.setScalar(0.6);
    mascot.visible = true;
    freeScene.add(mascot);

    console.log('[EKO3D] Free mode: mascot added, children:', mascot.children.length);

    // 6) Start camera feed
    freeClock = new THREE.Clock();
    startCameraFeed(video);

    // 7) Start our own render loop
    freeRunning = true;
    freeRenderLoop();

    // 8) Handle resize
    window.addEventListener('resize', () => {
        if (!freeRunning) return;
        freeCamera.aspect = window.innerWidth / window.innerHeight;
        freeCamera.updateProjectionMatrix();
        freeRenderer.setSize(window.innerWidth, window.innerHeight);
    });

    // 9) Touch/mouse drag to move avatar + pinch to resize
    setupAvatarDrag();

    // 10) Welcome intro animation!
    startWelcomeSequence();
}

// ── WELCOME SEQUENCE — avatar speaks at center with talking animation ──
function startWelcomeSequence() {
    welcomePhase = true;
    welcomeTimer = 0;
    currentAnim = 'welcome';

    // Show welcome banner (not overlay — avatar stays visible)
    const overlay = $('welcome-overlay');
    if (overlay) overlay.classList.add('on');

    showBubble('🤖 Welcome to AI Night Challenge!', 7000);

    // Small delay so voices are loaded, then speak
    setTimeout(() => {
        speak('Salut ! Bienvenue au AI Night Challenge ! Je suis EKO, votre guide 3D. Prenez des selfies et amusez-vous avec moi !', 0.85);
    }, 300);

    // After 6s, fade out welcome banner, switch to idle
    setTimeout(() => {
        if (overlay) {
            overlay.classList.add('fade-out');
            overlay.classList.remove('on');
        }
        welcomePhase = false;
        setAnimation('idle');
        showBubble('☝️ Drag me anywhere — pinch to resize!', 4000);
    }, 6000);
}

async function startCameraFeed(videoEl) {
    try {
        if (cameraStream) {
            cameraStream.getTracks().forEach(t => t.stop());
        }
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        cameraStream = stream;
        videoEl.srcObject = stream;
        videoEl.play();
        console.log('[EKO3D] Camera feed active:', facingMode);
    } catch (e) {
        console.warn('[EKO3D] Camera feed failed:', e);
    }
}

function freeRenderLoop() {
    if (!freeRunning) return;
    requestAnimationFrame(freeRenderLoop);

    const delta = freeClock.getDelta();
    animTime += delta;

    if (mascot && isDetected) {
        updateAnimations(delta);
    }

    // Track speech bubble to avatar head
    if (speechBubbleVisible) {
        updateSpeechBubblePosition();
    }

    // Force a render right before any capture reads the buffer
    freeRenderer.render(freeScene, freeCamera);
    updateFPS();
}

async function flipCamera() {
    facingMode = facingMode === 'environment' ? 'user' : 'environment';
    if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
    }
    const arContainer = $('ar-container');
    const video = arContainer.querySelector('video');
    if (video) {
        await startCameraFeed(video);
    }
    showBubble(facingMode === 'user' ? '🤳 Mode selfie !' : '📷 Caméra arrière');
}

// ── CONFETTI ──
function spawnConfetti() {
    const container = document.createElement('div');
    container.style.cssText = 'position:fixed;inset:0;z-index:150;pointer-events:none;overflow:hidden;';
    document.body.appendChild(container);

    const colors = ['#6b3fc9', '#8e54e9', '#ffcc00', '#00d4ff', '#ffffff'];
    for (let i = 0; i < 60; i++) {
        const piece = document.createElement('div');
        const size = Math.random() * 8 + 5;
        piece.style.cssText = `
      position:absolute; width:${size}px; height:${size}px;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      left:${Math.random() * 100}%; top:-10px; border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      animation: confettiFall ${1.5 + Math.random() * 2}s linear forwards;
    `;
        container.appendChild(piece);
    }

    const style = document.createElement('style');
    style.textContent = `
    @keyframes confettiFall {
      to { transform: translateY(110vh) rotate(720deg); opacity: 0; }
    }
  `;
    document.head.appendChild(style);
    setTimeout(() => container.remove(), 4000);
}

// ── RENDER LOOP ──
function renderLoop() {
    const delta = clock.getDelta();
    animTime += delta;

    if (mascot && isDetected) {
        updateAnimations(delta);
    }

    renderer.render(scene, camera);
    updateFPS();
}

// ── ANIMATIONS (smooth sine-based, all parts connected) ──
function updateAnimations(delta) {
    if (!mascot) return;

    const t = animTime;
    const p = mascot.userData.parts;
    if (!p) return;

    // Smooth lerp helper
    const lerp = (a, b, f) => a + (b - a) * Math.min(f, 1);
    const lf = Math.min(delta * 6, 1);

    // ── IDLE float (always active) ──
    const idleBob = Math.sin(t * 2) * 0.03;
    p.body.position.y = lerp(p.body.position.y, idleBob, lf);
    p.head.rotation.x = lerp(p.head.rotation.x, Math.sin(t * 1.5) * 0.08, lf);
    p.head.rotation.y = lerp(p.head.rotation.y, Math.cos(t * 0.8) * 0.06, lf);

    // ── Arm/Leg idle sway ──
    let lArmZ = Math.sin(t * 1.2) * 0.08;
    let rArmZ = -Math.sin(t * 1.2) * 0.08;
    let lLegX = Math.sin(t * 1.0) * 0.04;
    let rLegX = -Math.sin(t * 1.0) * 0.04;
    let headX = Math.sin(t * 1.5) * 0.08;
    let headY = Math.cos(t * 0.8) * 0.06;
    let headZ = 0;

    // ── WELCOME (talking) — head bobs + arms gesture ──
    if (currentAnim === 'welcome') {
        // Head nods and tilts like talking
        headX = Math.sin(t * 4) * 0.15;
        headY = Math.sin(t * 2.5) * 0.2;
        headZ = Math.sin(t * 3) * 0.05;
        // Right arm gestures
        rArmZ = -1.2 + Math.sin(t * 3.5) * 0.5;
        // Left arm gentle gesture
        lArmZ = 0.4 + Math.sin(t * 2.8) * 0.3;
        // Slight body sway
        p.body.position.y = lerp(p.body.position.y, Math.sin(t * 2) * 0.04, lf);
        mascot.rotation.y = lerp(mascot.rotation.y, Math.sin(t * 1.5) * 0.15, lf);
    }

    if (currentAnim === 'wave') {
        rArmZ = -2.2 + Math.sin(t * 6) * 0.4;
        lArmZ = Math.sin(t * 2) * 0.1;
    }

    if (currentAnim === 'dance') {
        mascot.rotation.y += delta * 3;
        p.body.position.y = Math.abs(Math.sin(t * 6)) * 0.15;
        lArmZ = Math.sin(t * 6) * 0.6;
        rArmZ = -Math.sin(t * 6 + 1) * 0.6;
        lLegX = Math.sin(t * 6) * 0.25;
        rLegX = -Math.sin(t * 6) * 0.25;
    }

    if (currentAnim === 'jump') {
        const jumpPhase = Math.abs(Math.sin(t * 5));
        p.body.position.y = jumpPhase * 0.35;
        lArmZ = -jumpPhase * 0.5;
        rArmZ = jumpPhase * 0.5;
        lLegX = jumpPhase * 0.2;
        rLegX = -jumpPhase * 0.2;
    }

    if (currentAnim === 'spin') {
        mascot.rotation.y += delta * 6;
        lArmZ = -0.8;
        rArmZ = 0.8;
    }

    // Apply with smooth lerp
    p.head.rotation.x = lerp(p.head.rotation.x, headX, lf);
    p.head.rotation.y = lerp(p.head.rotation.y, headY, lf);
    p.head.rotation.z = lerp(p.head.rotation.z, headZ, lf);
    p.lArm.rotation.z = lerp(p.lArm.rotation.z, lArmZ, lf);
    p.rArm.rotation.z = lerp(p.rArm.rotation.z, rArmZ, lf);
    p.lLeg.rotation.x = lerp(p.lLeg.rotation.x, lLegX, lf);
    p.rLeg.rotation.x = lerp(p.rLeg.rotation.x, rLegX, lf);
}

function setAnimation(name) {
    if (!mascot) return;
    currentAnim = name;
    animTime = 0;
    vibrate(15);

    // Reset root rotation (except during welcome)
    if (name !== 'welcome') mascot.rotation.y = 0;

    // Update active chip highlight
    document.querySelectorAll('.anim-chip[data-anim]').forEach(c => c.classList.remove('active-anim'));
    const active = document.querySelector(`.anim-chip[data-anim="${name}"]`);
    if (active) active.classList.add('active-anim');

    if (name === 'wave') showBubble('👋 Coucou !');
    if (name === 'dance') showBubble('💃 Let\'s go !!');
    if (name === 'jump') showBubble('🚀 Woot !');
    if (name === 'spin') showBubble('🔄 Tournoiement !');
}

// ── VOICE RECOGNITION + GEMINI CHAT ──
let recognitionInstance = null;
let speechBubbleVisible = false;
let speechBubbleHideTimer = null;

// Project avatar head position → screen coordinates for speech bubble
function getAvatarHeadScreenPos() {
    if (!mascot || !freeCamera || !freeRenderer) return null;
    const p = mascot.userData.parts;
    if (!p || !p.head) return null;

    // Force world matrix update so getWorldPosition is accurate after drag
    mascot.updateMatrixWorld(true);

    // Get world position of head
    const headWorldPos = new THREE.Vector3();
    p.head.getWorldPosition(headWorldPos);
    // Small offset to the right of the head (next to mouth)
    headWorldPos.x += 0.25;
    headWorldPos.y += 0.05;

    // Project to NDC
    const projected = headWorldPos.clone().project(freeCamera);

    // Check if in front of camera
    if (projected.z > 1) return null;

    const screenX = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const screenY = (-projected.y * 0.5 + 0.5) * window.innerHeight;

    return { x: screenX, y: screenY };
}

function updateSpeechBubblePosition() {
    const bubble = $('avatar-speech');
    if (!bubble || !speechBubbleVisible) return;

    const pos = getAvatarHeadScreenPos();
    if (!pos) return;

    const bw = bubble.offsetWidth || 200;
    const bh = bubble.offsetHeight || 60;

    // Position: bubble sits to the right of the head, vertically centered on it
    let x = pos.x;
    let y = pos.y - bh / 2;

    // If too far right, flip to left side
    if (x + bw + 10 > window.innerWidth) {
        x = pos.x - bw - 30;
    }

    // Clamp within screen
    x = Math.max(8, Math.min(x, window.innerWidth - bw - 8));
    y = Math.max(8, Math.min(y, window.innerHeight - bh - 8));

    bubble.style.left = x + 'px';
    bubble.style.top = y + 'px';
}

function showSpeechBubble(userText, avatarText) {
    const bubble = $('avatar-speech');
    const userEl = $('speech-user');
    const avatarEl = $('speech-avatar');
    if (!bubble || !userEl || !avatarEl) return;

    clearTimeout(speechBubbleHideTimer);

    if (userText !== null && userText !== undefined) {
        userEl.textContent = userText;
        userEl.classList.add('active');
    }
    if (avatarText !== null && avatarText !== undefined) {
        avatarEl.textContent = avatarText;
        avatarEl.classList.add('active');
    }

    speechBubbleVisible = true;
    bubble.classList.add('visible');
    updateSpeechBubblePosition();
}

function hideSpeechBubble(delay = 6000) {
    clearTimeout(speechBubbleHideTimer);
    speechBubbleHideTimer = setTimeout(() => {
        const bubble = $('avatar-speech');
        const userEl = $('speech-user');
        const avatarEl = $('speech-avatar');
        if (bubble) bubble.classList.remove('visible');
        speechBubbleVisible = false;
        setTimeout(() => {
            if (userEl) { userEl.textContent = ''; userEl.classList.remove('active'); }
            if (avatarEl) { avatarEl.textContent = ''; avatarEl.classList.remove('active'); }
        }, 400);
    }, delay);
}

// Ask Gemini for a reply
async function askGemini(userMessage) {
    try {
        const res = await fetch('/api/gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMessage })
        });
        if (!res.ok) throw new Error('Gemini API error');
        const data = await res.json();
        return data.reply || 'Hmm... 🤔';
    } catch (e) {
        console.error('[EKO3D] Gemini error:', e);
        return 'Oops, je n\'ai pas pu réfléchir ! 🤖';
    }
}

// Start/stop speech recognition toggle
async function toggleSpeechRecognition() {
    const btn = $('btn-mic');
    if (!btn) return;

    // If already listening, stop
    if (recognitionInstance) {
        recognitionInstance.stop();
        recognitionInstance = null;
        btn.classList.remove('mic-listening');
        return;
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showBubble('⚠️ Reconnaissance vocale non supportée sur ce navigateur');
        return;
    }
    if (!isDetected) {
        showBubble('⚠️ Détectez EKO d\'abord !');
        return;
    }

    vibrate(25);
    btn.classList.add('mic-listening');

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'fr-FR';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    recognitionInstance = rec;

    let finalTranscript = '';

    rec.onresult = (e) => {
        let interim = '';
        finalTranscript = '';
        for (let i = 0; i < e.results.length; i++) {
            if (e.results[i].isFinal) {
                finalTranscript += e.results[i][0].transcript;
            } else {
                interim += e.results[i][0].transcript;
            }
        }
        // Show real-time transcription near avatar
        const displayText = finalTranscript || interim;
        if (displayText) {
            showSpeechBubble(displayText, null);
        }
    };

    rec.onend = async () => {
        recognitionInstance = null;
        btn.classList.remove('mic-listening');

        const text = finalTranscript.trim();
        if (!text) {
            hideSpeechBubble(1500);
            return;
        }

        // Show final user text
        showSpeechBubble(text, null);

        // Switch to talking animation and thinking state
        btn.classList.add('mic-thinking');
        setAnimation('welcome'); // talking anim

        // Ask Gemini
        const reply = await askGemini(text);

        btn.classList.remove('mic-thinking');

        // Show avatar's reply in bubble
        showSpeechBubble(text, reply);

        // Speak the reply
        speak(reply, 0.9);

        // Auto-hide after some time, then back to idle
        hideSpeechBubble(8000);
        setTimeout(() => {
            if (currentAnim === 'welcome') setAnimation('idle');
        }, 5000);
    };

    rec.onerror = (e) => {
        console.warn('[EKO3D] Speech error:', e.error);
        recognitionInstance = null;
        btn.classList.remove('mic-listening');
        if (e.error === 'not-allowed') {
            showBubble('⚠️ Autorisation microphone refusée');
        } else if (e.error !== 'aborted') {
            showBubble('⚠️ Erreur micro: ' + e.error);
        }
    };

    try {
        rec.start();
        showBubble('🎤 Parlez...');
    } catch (e) {
        console.error('[EKO3D] Speech start error:', e);
        btn.classList.remove('mic-listening');
        recognitionInstance = null;
    }
}

// ── UI HELPERS ──
let fpsCnt = 0;
let fpsTime = performance.now();
function updateFPS() {
    fpsCnt++;
    const now = performance.now();
    if (now - fpsTime >= 1000) {
        if ($('fps-counter')) $('fps-counter').textContent = fpsCnt + ' FPS';
        fpsCnt = 0; fpsTime = now;
    }
}

// ── BINDINGS ──
function initBindings() {
    // Start button is handled in initSplash() for better timing
    
    document.querySelectorAll('.anim-chip[data-anim]').forEach(btn => {
        btn.addEventListener('click', () => setAnimation(btn.dataset.anim));
    });

    // Rescan button — tears down free mode, restarts MindAR
    const rescanBtn = $('btn-rescan');
    if (rescanBtn) {
        rescanBtn.addEventListener('click', async () => {
            vibrate(20);
            
            // Stop free mode
            freeRunning = false;
            isDetected = false;
            avatarLocked = false;

            if (cameraStream) {
                cameraStream.getTracks().forEach(t => t.stop());
                cameraStream = null;
            }
            if (freeRenderer) {
                freeRenderer.dispose();
                freeRenderer = null;
            }

            // Show scanner again
            const scanner = $('scanner');
            if (scanner) scanner.classList.remove('hidden');

            // Hide controls until next detection
            const animMenu = $('anim-menu');
            const controls = $('controls-bottom');
            if (animMenu) animMenu.classList.remove('active');
            if (controls) controls.classList.remove('active');
            rescanBtn.classList.remove('visible');

            $('status-text').textContent = 'RECHERCHE EKO...';
            showBubble('🔍 Pointez la caméra vers EKO...');

            // Full page reload is the most reliable way to restart MindAR
            window.location.reload();
        });
    }

    // Camera flip button
    const flipBtn = $('btn-flip');
    if (flipBtn) {
        flipBtn.addEventListener('click', () => {
            if (!avatarLocked) { showBubble('⚠️ Détectez EKO d\'abord !'); return; }
            flipCamera();
        });
    }

    // Mic button — speech recognition + Gemini chat
    const micBtn = $('btn-mic');
    if (micBtn) {
        micBtn.addEventListener('click', () => {
            toggleSpeechRecognition();
        });
    }

    const photoBtn = $('btn-photo');
    if (photoBtn) {
        photoBtn.addEventListener('click', async () => {
            if (!isDetected) { showBubble('⚠️ Détectez EKO d\'abord !'); return; }
            vibrate([50, 50]);
            
            // PAUSE animation loop so avatar stays EXACTLY where user placed it
            freeRunning = false;
            
            // Flash effect
            const flash = document.createElement('div');
            flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:9999;opacity:0.8;transition:opacity 0.3s;';
            document.body.appendChild(flash);
            setTimeout(() => { flash.style.opacity = '0'; }, 50);
            setTimeout(() => flash.remove(), 350);
            
            try {
                // Render ONE frame at current frozen position
                if (freeRenderer && freeScene && freeCamera) {
                    freeRenderer.render(freeScene, freeCamera);
                }
                
                const composite = captureCompositePhoto();
                composite.toBlob(async (blob) => {
                    if (blob) {
                        const timestamp = new Date().toISOString().slice(0,19).replace(/[:-]/g,'');
                        await downloadBlob(blob, `EKO3D-photo-${timestamp}.png`);
                    }
                }, 'image/png');
                
                showBubble('📸 Photo saved!');
            } catch (e) {
                showBubble('⚠️ Erreur capture');
                console.error('[EKO3D] Photo capture error:', e);
            }
            
            // RESUME animation loop
            freeRunning = true;
            freeClock.getDelta(); // flush accumulated delta so no jump
            freeRenderLoop();
        });
    }

    // Video recording — composite canvas + camera
    const videoBtn = $('btn-video');
    let mediaRecorder = null;
    let recordedChunks = [];
    let recordingInterval = null;
    if (videoBtn) {
        videoBtn.addEventListener('click', () => {
            if (!isDetected) { showBubble('⚠️ Détectez EKO d\'abord !'); return; }

            if (mediaRecorder && mediaRecorder.state === 'recording') {
                // Stop recording
                mediaRecorder.stop();
                clearInterval(recordingInterval);
                videoBtn.classList.remove('recording');
                showBubble('🎬 Saving video...');
                return;
            }

            // Start recording with composite canvas (camera bg + 3D)
            try {
                // Create offscreen canvas for compositing
                const compCanvas = document.createElement('canvas');
                compCanvas.width = window.innerWidth * Math.min(window.devicePixelRatio, 2);
                compCanvas.height = window.innerHeight * Math.min(window.devicePixelRatio, 2);
                const compCtx = compCanvas.getContext('2d');
                
                const arContainer = $('ar-container');
                const video = arContainer ? arContainer.querySelector('video') : null;
                const canvas3D = renderer ? renderer.domElement : null;

                // Composite at 30fps into the offscreen canvas
                recordingInterval = setInterval(() => {
                    if (video && video.videoWidth) compCtx.drawImage(video, 0, 0, compCanvas.width, compCanvas.height);
                    if (canvas3D) compCtx.drawImage(canvas3D, 0, 0, compCanvas.width, compCanvas.height);
                }, 1000 / 30);

                const stream = compCanvas.captureStream(30);
                
                // Try to record with best codec
                const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' 
                    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9'
                    : 'video/webm';
                
                mediaRecorder = new MediaRecorder(stream, { mimeType });
                recordedChunks = [];

                mediaRecorder.ondataavailable = (e) => {
                    if (e.data.size > 0) recordedChunks.push(e.data);
                };

                mediaRecorder.onstop = async () => {
                    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
                    const blob = new Blob(recordedChunks, { type: mimeType });
                    const timestamp = new Date().toISOString().slice(0,19).replace(/[:-]/g,'');
                    await downloadBlob(blob, `EKO3D-video-${timestamp}.${ext}`);
                };

                mediaRecorder.start(100); // collect data every 100ms
                videoBtn.classList.add('recording');
                showBubble('🎬 Recording... tap again to stop');
                vibrate(30);
            } catch (e) {
                showBubble('⚠️ Recording not supported');
                console.error('[EKO3D] Recording error:', e);
            }
        });
    }
    
    console.log('[EKO3D] UI bindings initialized');
}

// ── AVATAR DRAG & PINCH-TO-SCALE ──
// Bound to document (not canvas) because the HUD overlay blocks canvas events
function setupAvatarDrag() {
    let isDragging = false;
    let prevX = 0, prevY = 0;
    let pinchStartDist = 0;
    let pinchStartScale = 0.6;

    // Check if touch landed on a UI button — if so, don't drag
    function isUIElement(el) {
        return el.closest('button, .anim-chip, .btn-circle, .btn-rescan, .anim-bar, .controls-bottom, .avatar-speech');
    }

    // Convert screen px → world units at z=0 plane
    function screenToWorld(sx, sy) {
        const nx = (sx / window.innerWidth) * 2 - 1;
        const ny = -(sy / window.innerHeight) * 2 + 1;
        const vec = new THREE.Vector3(nx, ny, 0.5);
        vec.unproject(freeCamera);
        const dir = vec.sub(freeCamera.position).normalize();
        const dist = -freeCamera.position.z / dir.z;
        return freeCamera.position.clone().add(dir.multiplyScalar(dist));
    }

    // — Touch events (on document) —
    document.addEventListener('touchstart', (e) => {
        if (!mascot || !freeRunning) return;
        if (isUIElement(e.target)) return;
        if (e.touches.length === 1) {
            isDragging = true;
            prevX = e.touches[0].clientX;
            prevY = e.touches[0].clientY;
        }
        if (e.touches.length === 2) {
            isDragging = false;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchStartDist = Math.hypot(dx, dy);
            pinchStartScale = mascot.scale.x;
        }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!mascot || !freeRunning) return;
        if (e.touches.length === 1 && isDragging) {
            const cx = e.touches[0].clientX;
            const cy = e.touches[0].clientY;
            const cur = screenToWorld(cx, cy);
            const prev = screenToWorld(prevX, prevY);
            mascot.position.x += cur.x - prev.x;
            mascot.position.y += cur.y - prev.y;
            prevX = cx;
            prevY = cy;
        }
        if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const ratio = dist / pinchStartDist;
            const newScale = Math.max(0.2, Math.min(2.0, pinchStartScale * ratio));
            mascot.scale.setScalar(newScale);
        }
    }, { passive: true });

    document.addEventListener('touchend', () => { isDragging = false; }, { passive: true });

    // — Mouse fallback (desktop testing) —
    document.addEventListener('mousedown', (e) => {
        if (!mascot || !freeRunning) return;
        if (isUIElement(e.target)) return;
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging || !mascot || !freeRunning) return;
        const cur = screenToWorld(e.clientX, e.clientY);
        const prev = screenToWorld(prevX, prevY);
        mascot.position.x += cur.x - prev.x;
        mascot.position.y += cur.y - prev.y;
        prevX = e.clientX;
        prevY = e.clientY;
    });

    document.addEventListener('mouseup', () => { isDragging = false; });

    // — Mouse wheel for scale (desktop) —
    document.addEventListener('wheel', (e) => {
        if (!mascot || !freeRunning) return;
        if (isUIElement(e.target)) return;
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.05 : 0.05;
        const s = Math.max(0.2, Math.min(2.0, mascot.scale.x + delta));
        mascot.scale.setScalar(s);
    }, { passive: false });
}

// Initialize bindings when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { initBindings(); });
} else {
    initBindings();
}

console.log('[EKO3D] v3.2 Engine Loaded');
