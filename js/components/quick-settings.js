// Quick settings popover bound directly to persisted state keys (theme, animations, sound, wifi, brightness, volume).
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { playSound, toast } from '../core/system.js';
import { to } from '../3d/animations.js';

let el, unsubToggle, unsubOpen, unsubClose, unsubLock;
let isOpen = false;

function syncControls() {
  if (!el) return;
  const theme = state.get('theme');
  const anim = state.get('animations');
  const sound = state.get('sound');
  const wifi = state.get('wifi');
  const brightness = state.get('brightness');
  const volume = state.get('volume');

  const setToggle = (id, active, label) => {
    const btn = el.querySelector(id);
    if (!btn) return;
    btn.classList.toggle('active', Boolean(active));
    btn.setAttribute('aria-pressed', String(Boolean(active)));
    const valSpan = btn.querySelector('.qs-val');
    if (valSpan) valSpan.textContent = label;
  };

  setToggle('#qs-theme', theme === 'light', theme === 'light' ? 'Light' : 'Dark');
  setToggle('#qs-anim', anim, anim ? 'On' : 'Off');
  setToggle('#qs-sound', sound, sound ? 'On' : 'Off');
  setToggle('#qs-wifi', wifi, wifi ? 'On' : 'Off');

  const brInput = el.querySelector('#qs-brightness');
  const brVal = el.querySelector('#qs-brightness-val');
  if (brInput) brInput.value = brightness;
  if (brVal) brVal.textContent = `${brightness}%`;

  const volInput = el.querySelector('#qs-volume');
  const volVal = el.querySelector('#qs-volume-val');
  if (volInput) volInput.value = volume;
  if (volVal) volVal.textContent = `${volume}%`;
}

function openQS() {
  if (!el || isOpen) return;
  isOpen = true;
  syncControls();
  el.classList.remove('hidden');
  el.style.opacity = '0';
  to(el, { opacity: 1, y: 4, duration: 0.22, ease: 'power2.out' });
  const btn = document.getElementById('sb-qs-btn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
}

function closeQS() {
  if (!el || !isOpen) return;
  isOpen = false;
  to(el, {
    opacity: 0,
    y: 0,
    duration: 0.18,
    ease: 'power2.in',
    onComplete: () => {
      el.classList.add('hidden');
      el.style.transform = '';
    }
  });
  const btn = document.getElementById('sb-qs-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleQS() {
  if (isOpen) closeQS();
  else openQS();
}

function onDocClick(e) {
  if (!isOpen || !el) return;
  if (!el.contains(e.target) && !e.target.closest?.('#sb-qs-btn')) {
    closeQS();
  }
}

function onKeyDown(e) {
  if (e.key === 'Escape' && isOpen) {
    e.preventDefault();
    closeQS();
  }
}

export function initQuickSettings() {
  const desktop = document.getElementById('desktop');
  if (!desktop || el) return;

  el = document.createElement('section');
  el.id = 'quick-settings';
  el.className = 'glass hidden';
  el.setAttribute('aria-label', 'Quick settings');
  el.innerHTML = `
    <div class="qs-toggles">
      <button type="button" class="qs-toggle" id="qs-theme"><span>Theme</span><span class="qs-val">Dark</span></button>
      <button type="button" class="qs-toggle" id="qs-anim"><span>Motion</span><span class="qs-val">On</span></button>
      <button type="button" class="qs-toggle" id="qs-sound"><span>Sound</span><span class="qs-val">On</span></button>
      <button type="button" class="qs-toggle" id="qs-wifi"><span>Wi-Fi</span><span class="qs-val">On</span></button>
    </div>
    <div class="qs-slider-row">
      <label for="qs-brightness"><span>Brightness</span><span id="qs-brightness-val">100%</span></label>
      <input id="qs-brightness" type="range" min="20" max="100" step="1">
    </div>
    <div class="qs-slider-row">
      <label for="qs-volume"><span>Volume</span><span id="qs-volume-val">60%</span></label>
      <input id="qs-volume" type="range" min="0" max="100" step="1">
    </div>
  `;

  desktop.appendChild(el);

  el.querySelector('#qs-theme').addEventListener('click', () => {
    const next = state.get('theme') === 'light' ? 'dark' : 'light';
    state.set('theme', next);
    playSound('click');
    syncControls();
  });

  el.querySelector('#qs-anim').addEventListener('click', () => {
    const next = !state.get('animations');
    state.set('animations', next);
    playSound('click');
    syncControls();
    toast(`Animations ${next ? 'enabled' : 'reduced'}`);
  });

  el.querySelector('#qs-sound').addEventListener('click', () => {
    const next = !state.get('sound');
    state.set('sound', next);
    if (next) playSound('pop');
    syncControls();
  });

  el.querySelector('#qs-wifi').addEventListener('click', () => {
    const next = !state.get('wifi');
    state.set('wifi', next);
    playSound('click');
    syncControls();
    toast(next ? 'Wi-Fi connected' : 'Wi-Fi off');
  });

  el.querySelector('#qs-brightness').addEventListener('input', e => {
    const val = Number(e.target.value);
    state.set('brightness', val);
    syncControls();
  });

  el.querySelector('#qs-volume').addEventListener('input', e => {
    const val = Number(e.target.value);
    state.set('volume', val);
    syncControls();
  });

  el.querySelector('#qs-volume').addEventListener('change', () => {
    playSound('pop');
  });

  document.addEventListener('click', onDocClick);
  window.addEventListener('keydown', onKeyDown);

  unsubToggle = bus.on('quick-settings:toggle', toggleQS);
  unsubOpen = bus.on('quick-settings:open', openQS);
  unsubClose = bus.on('quick-settings:close', closeQS);
  unsubLock = bus.on('system:locked', closeQS);
}

export function disposeQuickSettings() {
  unsubToggle?.();
  unsubOpen?.();
  unsubClose?.();
  unsubLock?.();
  unsubToggle = unsubOpen = unsubClose = unsubLock = null;
  document.removeEventListener('click', onDocClick);
  window.removeEventListener('keydown', onKeyDown);
  el?.remove();
  el = null;
  isOpen = false;
}