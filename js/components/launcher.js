// Application launcher drawer with live search filter and keyboard/outside dismissal.
import { APPS } from '../core/apps-manifest.js';
import { bus } from '../core/event-bus.js';
import { playSound } from '../core/system.js';
import { to } from '../3d/animations.js';

let el, searchInput, gridEl, unsubToggle, unsubOpen, unsubClose, unsubLock;
let isOpen = false;

function renderApps(filter = '') {
  if (!gridEl) return;
  const q = filter.trim().toLowerCase();
  const matches = APPS.filter(app =>
    !q ||
    app.name.toLowerCase().includes(q) ||
    app.category.toLowerCase().includes(q)
  );

  gridEl.innerHTML = '';
  if (!matches.length) {
    const empty = document.createElement('div');
    empty.style.gridColumn = '1 / -1';
    empty.style.textAlign = 'center';
    empty.style.padding = '24px 12px';
    empty.style.color = 'var(--muted)';
    empty.textContent = 'No matching applications';
    gridEl.appendChild(empty);
    return;
  }

  matches.forEach(app => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'launcher-item';
    btn.innerHTML = `
      <span class="launcher-glyph" style="background:linear-gradient(135deg,${app.c?.[0] || '#6ea8ff'},${app.c?.[1] || '#c084ff'})">${app.glyph}</span>
      <span>${app.name}</span>
    `;
    btn.addEventListener('click', () => {
      playSound('click');
      bus.emit('app:launch', { id: app.id, app });
      closeLauncher();
    });
    gridEl.appendChild(btn);
  });
}

function openLauncher() {
  if (!el || isOpen) return;
  isOpen = true;
  el.classList.remove('hidden');
  el.style.opacity = '0';
  if (searchInput) {
    searchInput.value = '';
  }
  renderApps('');
  to(el, { opacity: 1, y: -6, duration: 0.25, ease: 'power2.out' });
  setTimeout(() => searchInput?.focus(), 40);
  bus.emit('launcher:opened');
}

function closeLauncher() {
  if (!el || !isOpen) return;
  isOpen = false;
  to(el, {
    opacity: 0,
    y: 0,
    duration: 0.2,
    ease: 'power2.in',
    onComplete: () => {
      el.classList.add('hidden');
      el.style.transform = 'translateX(-50%)';
    }
  });
  bus.emit('launcher:closed');
}

function toggleLauncher() {
  if (isOpen) closeLauncher();
  else openLauncher();
}

function onDocClick(e) {
  if (!isOpen || !el) return;
  if (!el.contains(e.target) && !e.target.closest?.('.launcher-btn')) {
    closeLauncher();
  }
}

function onKeyDown(e) {
  if (e.key === 'Escape' && isOpen) {
    e.preventDefault();
    closeLauncher();
  }
}

export function initLauncher() {
  const desktop = document.getElementById('desktop');
  if (!desktop || el) return;

  el = document.createElement('section');
  el.id = 'launcher';
  el.className = 'glass hidden';
  el.setAttribute('aria-label', 'Application launcher');
  el.innerHTML = `
    <div class="launcher-top">
      <input type="search" class="launcher-search" placeholder="Search apps or categories…" aria-label="Search applications">
    </div>
    <div class="launcher-grid"></div>
  `;

  searchInput = el.querySelector('.launcher-search');
  gridEl = el.querySelector('.launcher-grid');
  desktop.appendChild(el);

  searchInput.addEventListener('input', () => renderApps(searchInput.value));
  document.addEventListener('click', onDocClick);
  window.addEventListener('keydown', onKeyDown);

  unsubToggle = bus.on('launcher:toggle', toggleLauncher);
  unsubOpen = bus.on('launcher:open', openLauncher);
  unsubClose = bus.on('launcher:close', closeLauncher);
  unsubLock = bus.on('system:locked', closeLauncher);
}

export function disposeLauncher() {
  unsubToggle?.();
  unsubOpen?.();
  unsubClose?.();
  unsubLock?.();
  unsubToggle = unsubOpen = unsubClose = unsubLock = null;
  document.removeEventListener('click', onDocClick);
  window.removeEventListener('keydown', onKeyDown);
  el?.remove();
  el = searchInput = gridEl = null;
  isOpen = false;
}