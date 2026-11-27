// About NOVA OS built-in app displaying architecture, stack, and runtime info.
import { bus } from '../core/event-bus.js';
import { createWindow } from '../core/window-manager.js';

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';
  root.style.gap = '10px';

  const cores = navigator.hardwareConcurrency || 'N/A';
  const mem = navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'N/A';

  root.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px">
      <div class="track-art" style="background:linear-gradient(135deg,#c084ff,#6ea8ff)">❖</div>
      <div>
        <div style="font-size:1.15rem;font-weight:700;letter-spacing:.08em">NOVA OS</div>
        <div style="color:var(--muted);font-size:.8rem">Browser 3D Prototype · v1.0</div>
      </div>
    </div>
    <div class="settings-group">
      <div class="settings-row"><span>Stack</span><strong>HTML5 · CSS3 · ES Modules</strong></div>
      <div class="settings-row"><span>3D & Motion</span><strong>Three.js 0.160.0 · GSAP 3.12.5</strong></div>
      <div class="settings-row"><span>Persistence</span><strong>LocalStorage (nova:*)</strong></div>
      <div class="settings-row"><span>CPU Threads / Memory</span><strong>${cores} / ${mem}</strong></div>
    </div>
    <p style="color:var(--muted);font-size:.8rem;line-height:1.5">
      Client-side operating system prototype designed for desktop, tablet, and mobile browsers, with future AOSP integration exploration planned in later phases.
    </p>
  `;

  return root;
}

export function openAbout() {
  createWindow('about', {
    width: 440,
    height: 360,
    content: buildContent()
  });
}

let unsub;
export function initAboutApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'about') openAbout();
  });
}