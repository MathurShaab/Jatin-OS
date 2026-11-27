// Three.js scene, renderer, lighting, theme/wallpaper sync, and WebGL fallback.
import * as THREE from 'three';
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';

let renderer, scene, ambLight, keyLight, rimLight, resizeObserver, rafId;
let unsubTheme, unsubQuality, unsubWallpaper;
const callbacks = new Set();

const WALLPAPER_FOG = {
  nebula: { dark: 0x05070d, light: 0xe4ecff, rim: 0x8b5cf6, key: 0x3b6fff },
  aurora: { dark: 0x04131a, light: 0xdff7f2, rim: 0x10b981, key: 0x3b82f6 },
  solar:  { dark: 0x16070d, light: 0xfff1e0, rim: 0xf43f5e, key: 0xf59e0b },
  synth:  { dark: 0x11051d, light: 0xf3e8ff, rim: 0xd946ef, key: 0x7c3aed }
};

function applyQuality() {
  if (!renderer) return;
  const q = state.get('quality') || 'high';
  const maxDpr = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.shadowMap.enabled = q === 'high';
}

function applyTheme(theme = state.get('theme')) {
  document.body.dataset.theme = theme;
  if (!scene) return;
  const isLight = theme === 'light';
  const wp = WALLPAPER_FOG[state.get('wallpaper')] || WALLPAPER_FOG.nebula;
  scene.fog.color.setHex(isLight ? wp.light : wp.dark);
  scene.background = null;
  if (ambLight) {
    ambLight.color.setHex(isLight ? 0xffffff : 0x7c8cff);
    ambLight.intensity = isLight ? 1.15 : 0.75;
  }
  if (keyLight) {
    keyLight.color.setHex(isLight ? 0xffffff : wp.key);
    keyLight.intensity = isLight ? 1.6 : 1.9;
  }
  if (rimLight) {
    rimLight.color.setHex(isLight ? 0x6ea8ff : wp.rim);
    rimLight.intensity = isLight ? 1.1 : 1.5;
  }
}

export function onFrame(fn) {
  callbacks.add(fn);
  return () => callbacks.delete(fn);
}

export function getSceneContext() {
  return { scene, renderer };
}

export function resizeScene() {
  if (!renderer) return;
  const canvas = renderer.domElement;
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  if (w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  bus.emit('scene:resize', { width: w, height: h });
}

export function initScene(canvas) {
  if (renderer) return { scene, renderer };

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    renderer = null;
  }

  if (!renderer || !renderer.getContext()) {
    renderer = null;
    document.body.classList.add('no-webgl');
    bus.emit('webgl:unsupported');
    return { scene: null, renderer: null };
  }

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070d, 0.032);

  ambLight = new THREE.AmbientLight(0x7c8cff, 0.75);
  scene.add(ambLight);

  keyLight = new THREE.DirectionalLight(0x8ab4ff, 1.9);
  keyLight.position.set(5, 8, 7);
  keyLight.castShadow = true;
  scene.add(keyLight);

  rimLight = new THREE.PointLight(0xc084ff, 1.5, 24);
  rimLight.position.set(-5, -3, 4);
  scene.add(rimLight);

  applyQuality();
  applyTheme();
  resizeScene();

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(resizeScene);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener('resize', resizeScene);
  }

  unsubTheme = bus.on('settings:theme', applyTheme);
  unsubQuality = bus.on('settings:quality', applyQuality);
  unsubWallpaper = bus.on('settings:wallpaper', () => applyTheme());

  const clock = new THREE.Clock();
  const loop = () => {
    rafId = requestAnimationFrame(loop);
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();
    callbacks.forEach(fn => {
      try { fn(delta, elapsed); } catch (e) { console.error('[scene:frame]', e); }
    });
  };
  loop();

  bus.emit('scene:ready', { scene, renderer });
  return { scene, renderer };
}

export function disposeScene() {
  if (rafId) cancelAnimationFrame(rafId);
  resizeObserver?.disconnect();
  window.removeEventListener('resize', resizeScene);
  unsubTheme?.();
  unsubQuality?.();
  unsubWallpaper?.();
  unsubTheme = unsubQuality = unsubWallpaper = null;
  callbacks.clear();
  renderer?.dispose();
  renderer = null;
  scene = null;
}