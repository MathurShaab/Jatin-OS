// Interactive 3D app tiles generated from APPS manifest with raycast hover and click.
import * as THREE from 'three';
import { APPS } from '../core/apps-manifest.js';
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { playSound } from '../core/system.js';
import { onFrame } from './scene.js';
import { getCamera } from './camera.js';
import { to } from './animations.js';

let group, sceneRef, raycaster, pointerNdc, hoveredTile, unsubFrame, unsubResize, unsubEvents;
const tiles = [];

function createTileTexture(app) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');

  const [cStart, cEnd] = app.c || ['#6ea8ff', '#c084ff'];
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, cStart);
  grad.addColorStop(1, cEnd);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(16, 16, 224, 224, 52);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px "Segoe UI Emoji","Apple Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(app.glyph || '◆', 128, 122);

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '600 22px "Segoe UI",Inter,sans-serif';
  ctx.fillText(app.name, 128, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function layoutGrid(width = window.innerWidth) {
  const cols = width < 640 ? 2 : width < 1024 ? 4 : 5;
  const spacingX = width < 640 ? 2.2 : 2.15;
  const spacingY = 2.05;
  const rows = Math.ceil(APPS.length / cols);
  const customPos = state.get('iconPos') || {};

  tiles.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const baseX = (col - (cols - 1) / 2) * spacingX;
    const baseY = ((rows - 1) / 2 - row) * spacingY + 0.35;
    const saved = customPos[item.app.id];

    item.basePos.set(saved?.x ?? baseX, saved?.y ?? baseY, saved?.z ?? 0);
    item.mesh.position.copy(item.basePos);
  });
}

function hitTest(clientX, clientY) {
  const cam = getCamera();
  if (!cam || !group || !group.visible) return null;
  pointerNdc.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  pointerNdc.y = -((clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  raycaster.setFromCamera(pointerNdc, cam);
  const hits = raycaster.intersectObjects(group.children, false);
  if (!hits.length) return null;
  return tiles.find(t => t.mesh === hits[0].object) || null;
}

function setHover(tile) {
  if (hoveredTile === tile) return;
  if (hoveredTile) {
    to(hoveredTile.mesh.scale, { x: 1, y: 1, z: 1, duration: 0.25, ease: 'power2.out' });
    to(hoveredTile.mesh.position, { z: hoveredTile.basePos.z, duration: 0.25, ease: 'power2.out' });
  }
  hoveredTile = tile;
  document.body.style.cursor = tile ? 'pointer' : '';
  if (tile) {
    to(tile.mesh.scale, { x: 1.16, y: 1.16, z: 1.16, duration: 0.25, ease: 'back.out(1.7)' });
    to(tile.mesh.position, { z: tile.basePos.z + 0.65, duration: 0.25, ease: 'power2.out' });
  }
}

function onPointerMove(e) {
  setHover(hitTest(e.clientX, e.clientY));
}

function onPointerDown(e) {
  if (e.button !== undefined && e.button !== 0) return;
  const hit = hitTest(e.clientX, e.clientY);
  if (!hit) return;
  playSound('click');
  to(hit.mesh.rotation, { y: hit.mesh.rotation.y + Math.PI * 2, duration: 0.55, ease: 'power2.inOut' });
  bus.emit('app:launch', { id: hit.app.id, app: hit.app });
  bus.emit('icon3d:select', hit.app);
}

export function initIcons3D(scene) {
  if (group) return group;
  sceneRef = scene;
  if (!scene) return null;

  group = new THREE.Group();
  group.visible = false;
  raycaster = new THREE.Raycaster();
  pointerNdc = new THREE.Vector2();

  const geo = new THREE.BoxGeometry(1.35, 1.35, 0.24);

  APPS.forEach((app, index) => {
    const tex = createTileTexture(app);
    const sideMat = new THREE.MeshStandardMaterial({
      color: app.c?.[0] || '#6ea8ff',
      roughness: 0.3,
      metalness: 0.2
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.25,
      metalness: 0.1
    });
    const mats = [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat];
    const mesh = new THREE.Mesh(geo, mats);
    mesh.userData.appId = app.id;
    group.add(mesh);

    tiles.push({
      app,
      mesh,
      basePos: new THREE.Vector3(),
      phase: index * 0.65
    });
  });

  layoutGrid();
  scene.add(group);

  const showGroup = () => {
    if (!group) return;
    group.visible = true;
    layoutGrid();
    tiles.forEach((t, idx) => {
      t.mesh.scale.set(0.01, 0.01, 0.01);
      to(t.mesh.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.55,
        delay: idx * 0.04,
        ease: 'back.out(1.6)'
      });
    });
  };

  const hideGroup = () => {
    if (!group) return;
    setHover(null);
    group.visible = false;
  };

  const unsubUnlock = bus.on('system:unlocked', showGroup);
  const unsubLock = bus.on('system:locked', hideGroup);
  unsubResize = bus.on('scene:resize', ({ width }) => layoutGrid(width));
  unsubEvents = () => {
    unsubUnlock();
    unsubLock();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown);

  unsubFrame = onFrame((_, elapsed) => {
    if (!group || !group.visible) return;
    const amp = state.get('animations') ? 0.1 : 0.015;
    tiles.forEach(t => {
      if (t === hoveredTile) return;
      t.mesh.position.y = t.basePos.y + Math.sin(elapsed * 1.8 + t.phase) * amp;
      t.mesh.rotation.y = Math.sin(elapsed * 0.9 + t.phase) * 0.12;
    });
  });

  return group;
}

export function disposeIcons3D() {
  unsubFrame?.();
  unsubResize?.();
  unsubEvents?.();
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerdown', onPointerDown);
  setHover(null);

  tiles.forEach(t => {
    t.mesh.material.forEach(m => {
      m.map?.dispose();
      m.dispose();
    });
  });
  group?.children[0]?.geometry?.dispose();
  if (group && sceneRef) sceneRef.remove(group);
  tiles.length = 0;
  group = sceneRef = raycaster = pointerNdc = hoveredTile = null;
}