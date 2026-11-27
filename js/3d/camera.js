// Perspective camera with smooth pointer parallax, resize sync, and GSAP focus helpers.
import * as THREE from 'three';
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { onFrame, resizeScene } from './scene.js';
import { to } from './animations.js';

let camera, unsubFrame, unsubResize, unsubPointer;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const basePos = new THREE.Vector3(0, 0.35, 8.5);
const lookTarget = new THREE.Vector3(0, 0, 0);

function handleResize({ width, height }) {
  if (!camera) return;
  camera.aspect = width / Math.max(1, height);
  camera.position.z = width < 640 ? 11.2 : height > width ? 10.2 : 8.5;
  basePos.z = camera.position.z;
  camera.updateProjectionMatrix();
}

function handlePointer(e) {
  const clientX = e.touches?.[0]?.clientX ?? e.clientX;
  const clientY = e.touches?.[0]?.clientY ?? e.clientY;
  if (typeof clientX !== 'number' || typeof clientY !== 'number') return;
  pointer.tx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  pointer.ty = -((clientY / Math.max(1, window.innerHeight)) * 2 - 1);
}

export function initCamera(scene) {
  if (camera) return camera;
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;

  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.copy(basePos);
  handleResize({ width: w, height: h });

  if (scene) scene.add(camera);

  unsubResize = bus.on('scene:resize', handleResize);
  window.addEventListener('pointermove', handlePointer, { passive: true });
  unsubPointer = () => window.removeEventListener('pointermove', handlePointer);

  unsubFrame = onFrame((delta) => {
    if (!camera) return;
    const parallax = state.get('animations') ? 1 : 0.2;
    const lerp = 1 - Math.exp(-Math.min(delta, 0.05) * 6);
    pointer.x += (pointer.tx - pointer.x) * lerp;
    pointer.y += (pointer.ty - pointer.y) * lerp;

    camera.position.x = basePos.x + pointer.x * 0.65 * parallax;
    camera.position.y = basePos.y + pointer.y * 0.45 * parallax;
    camera.lookAt(lookTarget);
  });

  resizeScene();
  return camera;
}

export function getCamera() {
  return camera;
}

export function focusCamera(pos = { x: 0, y: 0.35, z: 6.2 }, target = { x: 0, y: 0, z: 0 }, duration = 0.8) {
  if (!camera) return;
  basePos.set(pos.x ?? basePos.x, pos.y ?? basePos.y, pos.z ?? basePos.z);
  to(camera.position, {
    x: basePos.x,
    y: basePos.y,
    z: basePos.z,
    duration,
    ease: 'power2.out'
  });
  to(lookTarget, {
    x: target.x ?? 0,
    y: target.y ?? 0,
    z: target.z ?? 0,
    duration,
    ease: 'power2.out'
  });
}

export function disposeCamera() {
  unsubFrame?.();
  unsubResize?.();
  unsubPointer?.();
  unsubFrame = unsubResize = unsubPointer = null;
  camera = null;
}