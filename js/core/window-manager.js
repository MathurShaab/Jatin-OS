// Floating window manager: create, focus, z-stack, drag, resize, minimize, maximize, close.
import { APPS } from './apps-manifest.js';
import { bus } from './event-bus.js';
import { playSound } from './system.js';
import { to, fromTo } from '../3d/animations.js';

const BASE_Z = 15;
const windows = new Map();
let zCounter = BASE_Z;
let activeId = null;
let container = null;
let dragState = null;
let unsubLaunch, unsubFocus, unsubClose, unsubLock;

function getContainer() {
  if (container && container.isConnected) return container;
  const desktop = document.getElementById('desktop') || document.body;
  let layer = document.getElementById('windows-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'windows-layer';
    layer.style.position = 'fixed';
    layer.style.inset = '0';
    layer.style.pointerEvents = 'none';
    layer.style.zIndex = String(BASE_Z);
    desktop.appendChild(layer);
  }
  container = layer;
  return container;
}

function clampPosition(left, top, width, height) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxLeft = Math.max(8, vw - Math.min(width, vw - 16) - 8);
  const maxTop = Math.max(46, vh - Math.min(height, vh - 120) - 74);
  return {
    left: Math.min(Math.max(8, left), maxLeft),
    top: Math.min(Math.max(46, top), maxTop)
  };
}

export function focusWindow(id) {
  const win = windows.get(id);
  if (!win) return;

  if (win.minimized) {
    win.minimized = false;
    win.el.classList.remove('minimized');
    fromTo(win.el, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' });
  }

  zCounter += 1;
  win.el.style.zIndex = String(zCounter);

  windows.forEach((item, key) => {
    item.el.classList.toggle('focused', key === id);
  });

  activeId = id;
  bus.emit('window:focused', { id, win });
}

export function toggleMinimize(id) {
  const win = windows.get(id);
  if (!win) return;
  playSound('pop');

  if (!win.minimized) {
    win.minimized = true;
    to(win.el, {
      opacity: 0,
      scale: 0.92,
      duration: 0.18,
      ease: 'power2.in',
      onComplete: () => {
        if (win.minimized) win.el.classList.add('minimized');
      }
    });
    if (activeId === id) activeId = null;
    bus.emit('window:minimized', { id, win });
  } else {
    focusWindow(id);
  }
}

export function toggleMaximize(id) {
  const win = windows.get(id);
  if (!win) return;
  playSound('click');

  if (!win.maximized) {
    const rect = win.el.getBoundingClientRect();
    win.restoreRect = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height
    };
    win.maximized = true;
    win.el.classList.add('maximized');
  } else {
    win.maximized = false;
    win.el.classList.remove('maximized');
    if (win.restoreRect) {
      win.el.style.left = `${win.restoreRect.left}px`;
      win.el.style.top = `${win.restoreRect.top}px`;
      win.el.style.width = `${win.restoreRect.width}px`;
      win.el.style.height = `${win.restoreRect.height}px`;
    }
  }
  focusWindow(id);
  bus.emit('window:maximized', { id, maximized: win.maximized, win });
}

export function closeWindow(id) {
  const win = windows.get(id);
  if (!win) return;
  playSound('pop');
  windows.delete(id);
  if (activeId === id) activeId = null;

  to(win.el, {
    opacity: 0,
    scale: 0.94,
    duration: 0.18,
    ease: 'power2.in',
    onComplete: () => {
      win.el.remove();
      bus.emit('window:closed', { id });
      bus.emit('app:close', { id });
    }
  });
}

function attachDragAndResize(win) {
  const header = win.el.querySelector('.win-header');

  header.addEventListener('pointerdown', e => {
    if (e.target.closest('.win-btn')) return;
    if (win.maximized || window.innerWidth <= 640) return;
    focusWindow(win.id);
    const rect = win.el.getBoundingClientRect();
    dragState = {
      mode: 'move',
      win,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      width: rect.width,
      height: rect.height
    };
    header.setPointerCapture?.(e.pointerId);
  });

  win.el.querySelectorAll('.win-resize').forEach(handle => {
    handle.addEventListener('pointerdown', e => {
      if (win.maximized || window.innerWidth <= 640) return;
      e.stopPropagation();
      focusWindow(win.id);
      const rect = win.el.getBoundingClientRect();
      const dir = handle.dataset.dir;
      dragState = {
        mode: 'resize',
        dir,
        win,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        origWidth: rect.width,
        origHeight: rect.height
      };
      handle.setPointerCapture?.(e.pointerId);
    });
  });
}

function onPointerMove(e) {
  if (!dragState) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  const { win } = dragState;

  if (dragState.mode === 'move') {
    const pos = clampPosition(dragState.origLeft + dx, dragState.origTop + dy, dragState.width, dragState.height);
    win.el.style.left = `${pos.left}px`;
    win.el.style.top = `${pos.top}px`;
  } else if (dragState.mode === 'resize') {
    const { dir, origWidth, origHeight, origLeft, origTop } = dragState;
    if (dir.includes('e')) {
      const nextW = Math.max(300, Math.min(origWidth + dx, window.innerWidth - origLeft - 8));
      win.el.style.width = `${nextW}px`;
    }
    if (dir.includes('s')) {
      const nextH = Math.max(200, Math.min(origHeight + dy, window.innerHeight - origTop - 74));
      win.el.style.height = `${nextH}px`;
    }
  }
}

function onPointerUp() {
  dragState = null;
}

export function createWindow(appOrId, options = {}) {
  const id = typeof appOrId === 'string' ? appOrId : appOrId?.id;
  if (!id) return null;

  if (windows.has(id)) {
    const existing = windows.get(id);
    if (options.title) {
      const titleEl = existing.el.querySelector('.win-title');
      if (titleEl) titleEl.textContent = options.title;
    }
    if (options.content !== undefined && existing.bodyEl) {
      if (typeof options.content === 'string') existing.bodyEl.innerHTML = options.content;
      else if (options.content instanceof Node) {
        existing.bodyEl.innerHTML = '';
        existing.bodyEl.appendChild(options.content);
      }
    }
    focusWindow(id);
    return existing;
  }

  const manifestApp = APPS.find(a => a.id === id) || (typeof appOrId === 'object' ? appOrId : {});
  const title = options.title || manifestApp.name || id;
  const glyph = options.glyph || manifestApp.glyph || '◆';
  const [c1, c2] = manifestApp.c || ['#6ea8ff', '#c084ff'];
  const offset = (windows.size % 6) * 26;

  const el = document.createElement('section');
  el.className = 'nova-window';
  el.dataset.appId = id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', title);

  const initW = options.width || Math.min(680, Math.round(window.innerWidth * 0.86));
  const initH = options.height || Math.min(460, Math.round(window.innerHeight * 0.68));
  const initPos = clampPosition(
    options.left ?? Math.max(24, Math.round((window.innerWidth - initW) / 2) + offset),
    options.top ?? Math.max(58, Math.round((window.innerHeight - initH) / 2) - 18 + offset),
    initW,
    initH
  );

  el.style.width = `${initW}px`;
  el.style.height = `${initH}px`;
  el.style.left = `${initPos.left}px`;
  el.style.top = `${initPos.top}px`;

  el.innerHTML = `
    <div class="win-header">
      <div class="win-title-wrap">
        <span class="win-glyph" style="background:linear-gradient(135deg,${c1},${c2})">${glyph}</span>
        <span class="win-title">${title}</span>
      </div>
      <div class="win-controls">
        <button type="button" class="win-btn min" title="Minimize" aria-label="Minimize window">─</button>
        <button type="button" class="win-btn max" title="Maximize" aria-label="Maximize window">□</button>
        <button type="button" class="win-btn close" title="Close" aria-label="Close window">✕</button>
      </div>
    </div>
    <div class="win-body"></div>
    <div class="win-resize e" data-dir="e"></div>
    <div class="win-resize s" data-dir="s"></div>
    <div class="win-resize se" data-dir="se"></div>
  `;

  const bodyEl = el.querySelector('.win-body');
  if (typeof options.content === 'string') {
    bodyEl.innerHTML = options.content;
  } else if (options.content instanceof Node) {
    bodyEl.appendChild(options.content);
  } else {
    bodyEl.innerHTML = `<p style="color:var(--muted);font-size:.9rem;">${title} ready.</p>`;
  }

  const win = {
    id,
    title,
    el,
    bodyEl,
    minimized: false,
    maximized: false,
    restoreRect: null
  };

  windows.set(id, win);
  getContainer().appendChild(el);
  attachDragAndResize(win);

  el.addEventListener('pointerdown', () => focusWindow(id), { capture: true });
  el.querySelector('.win-btn.min').addEventListener('click', e => { e.stopPropagation(); toggleMinimize(id); });
  el.querySelector('.win-btn.max').addEventListener('click', e => { e.stopPropagation(); toggleMaximize(id); });
  el.querySelector('.win-btn.close').addEventListener('click', e => { e.stopPropagation(); closeWindow(id); });

  fromTo(el, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' });
  focusWindow(id);
  bus.emit('window:created', { id, win });
  return win;
}

export function getWindow(id) {
  return windows.get(id) || null;
}

export function getAllWindows() {
  return Array.from(windows.values());
}

export function initWindowManager() {
  getContainer();
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  unsubLaunch = bus.on('app:launch', payload => {
    const id = typeof payload === 'string' ? payload : payload?.id;
    const app = typeof payload === 'object' ? payload?.app : null;
    if (id) createWindow(app || id);
  });

  unsubFocus = bus.on('app:focus', payload => {
    const id = typeof payload === 'string' ? payload : payload?.id;
    if (id) focusWindow(id);
  });

  unsubClose = bus.on('app:close', payload => {
    const id = typeof payload === 'string' ? payload : payload?.id;
    if (id && windows.has(id)) closeWindow(id);
  });

  unsubLock = bus.on('system:locked', () => {
    Array.from(windows.keys()).forEach(id => closeWindow(id));
  });
}

export function disposeWindowManager() {
  unsubLaunch?.();
  unsubFocus?.();
  unsubClose?.();
  unsubLock?.();
  unsubLaunch = unsubFocus = unsubClose = unsubLock = null;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  Array.from(windows.keys()).forEach(id => {
    const w = windows.get(id);
    w?.el.remove();
  });
  windows.clear();
  container?.remove();
  container = null;
  activeId = null;
  dragState = null;
}