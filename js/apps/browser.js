// Lightweight NOVA Browser view with quick bookmarks, URL bar, and sandboxed page preview.
import { bus } from '../core/event-bus.js';
import { createWindow } from '../core/window-manager.js';
import { playSound } from '../core/system.js';

const PAGES = {
  'nova://home': {
    title: 'NOVA Net — Startpage',
    body: '<h4>NOVA OS Browser</h4><p style="color:var(--muted);margin-top:6px">Lightweight browser shell with bookmark shortcuts and safe frame rendering.</p>'
  },
  'nova://about': {
    title: 'NOVA Net — Architecture',
    body: '<h4>Client-First OS Prototype</h4><p style="color:var(--muted);margin-top:6px">Built with HTML5, CSS3, ES Modules, Three.js, GSAP, and LocalStorage—zero backend required.</p>'
  }
};

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  root.innerHTML = `
    <div class="app-row">
      <button type="button" class="app-btn" id="br-home">Home</button>
      <input type="text" class="app-input" id="br-url" value="nova://home" style="flex:1;width:auto" aria-label="Address bar">
      <button type="button" class="app-btn primary" id="br-go">Go</button>
    </div>
    <div class="app-row">
      <button type="button" class="app-btn" data-nav="nova://home">nova://home</button>
      <button type="button" class="app-btn" data-nav="nova://about">nova://about</button>
    </div>
    <div class="browser-frame" id="br-view"></div>
  `;

  const urlInput = root.querySelector('#br-url');
  const viewEl = root.querySelector('#br-view');

  const navigate = raw => {
    playSound('click');
    const addr = (raw || 'nova://home').trim();
    urlInput.value = addr;
    if (PAGES[addr]) {
      viewEl.innerHTML = PAGES[addr].body;
      return;
    }
    const safeSrc = /^https?:\/\//i.test(addr) ? addr : `https://${addr}`;
    viewEl.innerHTML = `
      <p style="color:var(--muted);font-size:.8rem">External target: <strong>${safeSrc}</strong> (many sites block embedding via X-Frame-Options).</p>
      <iframe src="${safeSrc}" sandbox="allow-scripts allow-same-origin" style="flex:1;width:100%;border:0;border-radius:10px;background:#fff"></iframe>
    `;
  };

  root.querySelector('#br-go').addEventListener('click', () => navigate(urlInput.value));
  root.querySelector('#br-home').addEventListener('click', () => navigate('nova://home'));
  urlInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') navigate(urlInput.value);
  });
  root.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.nav));
  });

  navigate('nova://home');
  return root;
}

export function openBrowser() {
  createWindow('browser', {
    width: 640,
    height: 460,
    content: buildContent()
  });
}

let unsub;
export function initBrowserApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'browser') openBrowser();
  });
}