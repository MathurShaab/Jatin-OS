// Gallery built-in app with procedural visual cards and wallpaper selection synced with state.
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

const ITEMS = [
  { id: 'nebula',  title: 'Nebula Drift',   glyph: '🌌', grad: 'linear-gradient(135deg,#3b6fff,#c084ff)', desc: 'Deep violet & electric blue cosmic field.' },
  { id: 'aurora',  title: 'Aurora Pulse',   glyph: '✨', grad: 'linear-gradient(135deg,#12b886,#6ea8ff)', desc: 'Cyan-emerald horizon glow.' },
  { id: 'solar',   title: 'Solar Flare',    glyph: '☀️', grad: 'linear-gradient(135deg,#ff9a5a,#ff5e7e)', desc: 'Warm sunset gradient spectrum.' },
  { id: 'synth',   title: 'Synth Grid',     glyph: '💠', grad: 'linear-gradient(135deg,#8e5bff,#ff6ec7)', desc: 'Futuristic magenta-indigo wave.' }
];

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  root.innerHTML = `
    <div class="app-row" style="justify-content:space-between">
      <strong id="gal-selected-title">Select an artwork</strong>
      <button type="button" class="app-btn primary" id="gal-set-wall">Set Wallpaper</button>
    </div>
    <p id="gal-selected-desc" style="color:var(--muted);font-size:.8rem">Click any card to inspect or apply as wallpaper preset.</p>
    <div class="gallery-grid" id="gal-grid"></div>
  `;

  let selected = ITEMS.find(i => i.id === state.get('wallpaper')) || ITEMS[0];
  const titleEl = root.querySelector('#gal-selected-title');
  const descEl = root.querySelector('#gal-selected-desc');
  const gridEl = root.querySelector('#gal-grid');

  const syncSelected = () => {
    titleEl.textContent = selected.title;
    descEl.textContent = selected.desc;
  };

  ITEMS.forEach(item => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gallery-card';
    card.innerHTML = `
      <div class="gallery-art" style="background:${item.grad}">${item.glyph}</div>
      <div class="gallery-cap">${item.title}</div>
    `;
    card.addEventListener('click', () => {
      playSound('click');
      selected = item;
      syncSelected();
    });
    gridEl.appendChild(card);
  });

  root.querySelector('#gal-set-wall').addEventListener('click', () => {
    playSound('pop');
    state.set('wallpaper', selected.id);
    toast(`Wallpaper set to ${selected.title}`);
  });

  syncSelected();
  return root;
}

export function openGallery() {
  createWindow('gallery', {
    width: 560,
    height: 430,
    content: buildContent()
  });
}

let unsub;
export function initGalleryApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'gallery') openGallery();
  });
}