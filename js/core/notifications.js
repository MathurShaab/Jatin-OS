// Notification center with persistent history, badge counter, and drawer UI.
import { bus } from './event-bus.js';
import { storage } from './storage.js';
import { playSound } from './system.js';
import { to } from '../3d/animations.js';

const MAX_ITEMS = 25;
let items = [];
let drawerEl, listEl, badgeEl, unsubLock, unsubToast;
let isOpen = false;

function save() {
  storage.set('notifications', items);
}

function updateBadge() {
  if (!badgeEl) return;
  badgeEl.textContent = items.length > 0 ? String(items.length) : '';
  badgeEl.style.display = items.length > 0 ? 'inline-flex' : 'none';
}

function renderList() {
  if (!listEl) return;
  listEl.innerHTML = '';
  updateBadge();

  if (!items.length) {
    const empty = document.createElement('div');
    empty.style.cssText = 'color:var(--muted);font-size:.8rem;padding:14px;text-align:center';
    empty.textContent = 'No notifications';
    listEl.appendChild(empty);
    return;
  }

  items.forEach(n => {
    const row = document.createElement('div');
    row.style.cssText = 'padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:4px';
    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:8px;font-size:.8rem;font-weight:600">
        <span>${n.title}</span>
        <span style="color:var(--muted);font-size:.7rem;font-weight:400">${n.time}</span>
      </div>
      <div style="color:var(--muted);font-size:.78rem;line-height:1.35">${n.message}</div>
    `;
    listEl.appendChild(row);
  });
}

export function pushNotification(titleOrMsg, maybeMsg = '') {
  const title = maybeMsg ? String(titleOrMsg) : 'NOVA System';
  const message = maybeMsg ? String(maybeMsg) : String(titleOrMsg || '');
  if (!message.trim()) return;

  const entry = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    message,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  items = [entry, ...items].slice(0, MAX_ITEMS);
  save();
  renderList();
  bus.emit('notification:added', entry);
}

export function clearNotifications() {
  items = [];
  save();
  renderList();
  playSound('pop');
}

export function openNotificationCenter() {
  if (!drawerEl || isOpen) return;
  isOpen = true;
  renderList();
  drawerEl.classList.remove('hidden');
  drawerEl.style.opacity = '0';
  to(drawerEl, { opacity: 1, y: 4, duration: 0.22, ease: 'power2.out' });
}

export function closeNotificationCenter() {
  if (!drawerEl || !isOpen) return;
  isOpen = false;
  to(drawerEl, {
    opacity: 0,
    y: 0,
    duration: 0.18,
    ease: 'power2.in',
    onComplete: () => {
      drawerEl.classList.add('hidden');
      drawerEl.style.transform = '';
    }
  });
}

export function toggleNotificationCenter() {
  if (isOpen) closeNotificationCenter();
  else openNotificationCenter();
}

function ensureStatusTrigger() {
  const statusEl = document.getElementById('statusbar');
  if (!statusEl) return;
  const groups = statusEl.querySelectorAll('.sb-group');
  const rightGroup = groups[groups.length - 1];
  if (!rightGroup || rightGroup.querySelector('#sb-notif-btn')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sb-btn';
  btn.id = 'sb-notif-btn';
  btn.setAttribute('aria-label', 'Notification center');
  btn.innerHTML = `<span>🔔</span><span id="sb-notif-badge" style="display:none;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--accent);color:#fff;font-size:.68rem;font-weight:700;align-items:center;justify-content:center"></span>`;
  btn.addEventListener('click', e => {
    e.stopPropagation();
    playSound('click');
    toggleNotificationCenter();
  });

  badgeEl = btn.querySelector('#sb-notif-badge');
  rightGroup.prepend(btn);
  updateBadge();
}

function onDocClick(e) {
  if (!isOpen || !drawerEl) return;
  if (!drawerEl.contains(e.target) && !e.target.closest?.('#sb-notif-btn')) {
    closeNotificationCenter();
  }
}

function onKeyDown(e) {
  if (e.key === 'Escape' && isOpen) {
    e.preventDefault();
    closeNotificationCenter();
  }
}

export function initNotifications() {
  items = Array.isArray(storage.get('notifications', [])) ? storage.get('notifications', []) : [];
  const desktop = document.getElementById('desktop') || document.body;

  if (!drawerEl) {
    drawerEl = document.createElement('section');
    drawerEl.id = 'notification-center';
    drawerEl.className = 'glass hidden';
    drawerEl.setAttribute('aria-label', 'Notification center');
    drawerEl.style.cssText = 'position:fixed;top:56px;right:16px;width:min(340px,calc(100vw - 24px));max-height:min(65vh,420px);padding:16px;border-radius:24px;z-index:25;display:flex;flex-direction:column;gap:10px';
    drawerEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:.86rem">Notifications</strong>
        <button type="button" class="app-btn" id="nc-clear" style="padding:4px 9px;font-size:.74rem">Clear All</button>
      </div>
      <div id="nc-list" style="overflow-y:auto;display:flex;flex-direction:column;gap:8px"></div>
    `;
    desktop.appendChild(drawerEl);
    listEl = drawerEl.querySelector('#nc-list');
    drawerEl.querySelector('#nc-clear').addEventListener('click', clearNotifications);
  }

  ensureStatusTrigger();
  renderList();

  unsubToast = bus.on('system:toast', payload => {
    const msg = typeof payload === 'string' ? payload : payload?.message;
    const title = typeof payload === 'object' ? payload?.title : 'JATIN System';
    if (msg) pushNotification(title, msg);
  });

  unsubLock = bus.on('system:locked', closeNotificationCenter);
  document.addEventListener('click', onDocClick);
  window.addEventListener('keydown', onKeyDown);
}

export function disposeNotifications() {
  unsubToast?.();
  unsubLock?.();
  unsubToast = unsubLock = null;
  document.removeEventListener('click', onDocClick);
  window.removeEventListener('keydown', onKeyDown);
  drawerEl?.remove();
  document.getElementById('sb-notif-btn')?.remove();
  drawerEl = listEl = badgeEl = null;
  isOpen = false;
}