// Ambient 3D starfield and floating energy motes with quality/theme adaptation.
import * as THREE from 'three';
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { onFrame } from './scene.js';

let points, geometry, material, basePositions, unsubFrame, unsubQuality, unsubTheme;

const COUNTS = { low: 250, medium: 600, high: 1200 };

function createTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function buildParticles(scene) {
  disposeParticles(scene);
  if (!scene) return;

  const q = state.get('quality') || 'high';
  const count = COUNTS[q] ?? COUNTS.high;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  basePositions = new Float32Array(count * 3);

  const isLight = state.get('theme') === 'light';
  const c1 = new THREE.Color(isLight ? 0x3b6fff : 0x6ea8ff);
  const c2 = new THREE.Color(isLight ? 0x7c3aed : 0xc084ff);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const x = (Math.random() - 0.5) * 28;
    const y = (Math.random() - 0.5) * 18;
    const z = (Math.random() - 0.5) * 22 - 2;
    positions[i3] = basePositions[i3] = x;
    positions[i3 + 1] = basePositions[i3 + 1] = y;
    positions[i3 + 2] = basePositions[i3 + 2] = z;

    tmp.copy(c1).lerp(c2, Math.random());
    colors[i3] = tmp.r;
    colors[i3 + 1] = tmp.g;
    colors[i3 + 2] = tmp.b;
  }

  geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  material = new THREE.PointsMaterial({
    size: q === 'low' ? 0.14 : 0.11,
    map: createTexture(),
    vertexColors: true,
    transparent: true,
    opacity: isLight ? 0.55 : 0.78,
    depthWrite: false,
    blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending
  });

  points = new THREE.Points(geometry, material);
  scene.add(points);
}

export function initParticles(scene) {
  if (!scene) return null;
  buildParticles(scene);

  unsubQuality = bus.on('settings:quality', () => buildParticles(scene));
  unsubTheme = bus.on('settings:theme', () => buildParticles(scene));

  unsubFrame = onFrame((_, elapsed) => {
    if (!points || !geometry || !basePositions) return;
    const pos = geometry.attributes.position.array;
    const animSpeed = state.get('animations') ? 1 : 0.15;
    const t = elapsed * 0.6 * animSpeed;

    for (let i = 0, n = pos.length; i < n; i += 3) {
      pos[i + 1] = basePositions[i + 1] + Math.sin(t + pos[i] * 0.35) * 0.22;
      pos[i] = basePositions[i] + Math.cos(t * 0.7 + pos[i + 2] * 0.3) * 0.12;
    }
    geometry.attributes.position.needsUpdate = true;
    points.rotation.y = elapsed * 0.025 * animSpeed;
  });

  return points;
}

export function disposeParticles(scene) {
  if (points && scene) scene.remove(points);
  material?.map?.dispose();
  material?.dispose();
  geometry?.dispose();
  points = geometry = material = basePositions = null;
  unsubFrame?.();
  unsubQuality?.();
  unsubTheme?.();
  unsubFrame = unsubQuality = unsubTheme = null;
}