// Lock screen controller: live clock/date, weather card, and swipe/click/Enter unlock.
import { bus } from '../core/event-bus.js';
import { clock, weather, playSound, toast } from '../core/system.js';
import { to } from '../3d/animations.js';

let el, timeEl, dateEl, iconEl, tempEl, metaEl;
let locked = false;
let unlocked = false;
let dragStartY = null;
let unsubBootDone, unsubTick;

function updateClock(now = new Date()) {
  if (timeEl) timeEl.textContent = clock.time(now);
  if (dateEl) dateEl.textContent = clock.date(now);
}

function renderWeather() {
  if (iconEl) iconEl.textContent = weather.icon;
  if (tempEl) tempEl.textContent = `${weather.temp}°`;
  if (metaEl) {
    metaEl.textContent = `${weather.city} · ${weather.cond} · H:${weather.hi}° L:${weather.lo}°`;
  }
}

function showLock() {
  if (!el || unlocked) return;
  locked = true;
  el.classList.remove('hidden');
  el.style.opacity = '0';
  el.style.transform = 'translateY(0)';
  updateClock(new Date());
  renderWeather();
  to(el, { opacity: 1, duration: 0.45, ease: 'power2.out' });
  bus.emit('system:locked');
}

function unlock() {
  if (!locked || unlocked) return;
  locked = false;
  unlocked = true;
  playSound('unlock');
  to(el, {
    opacity: 0,
    y: -48,
    duration: 0.45,
    ease: 'power2.inOut',
    onComplete: () => {
      el.classList.add('hidden');
      el.style.transform = '';
      bus.emit('system:unlocked');
    }
  });
}

function onPointerDown(e) {
  if (!locked || unlocked) return;
  dragStartY = e.touches?.[0]?.clientY ?? e.clientY;
}

function onPointerUp(e) {
  if (!locked || unlocked || dragStartY === null) return;
  const endY = e.changedTouches?.[0]?.clientY ?? e.clientY;
  const deltaY = dragStartY - endY;
  dragStartY = null;
  if (deltaY > 55 || Math.abs(deltaY) < 8) {
    unlock();
  }
}

function onKeyDown(e) {
  if (!locked || unlocked) return;
  if (e.key === 'Enter' || e.key === ' ') {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
    e.preventDefault();
    unlock();
  }
}

export function initLockScreen() {
  el = document.getElementById('lock');
  if (!el) return;

  timeEl = document.getElementById('lock-time');
  dateEl = document.getElementById('lock-date');
  iconEl = document.getElementById('lw-icon');
  tempEl = document.getElementById('lw-temp');
  metaEl = document.getElementById('lw-meta');

  renderWeather();
  updateClock(new Date());

  unsubBootDone = bus.on('boot:done', showLock);
  unsubTick = bus.on('tick', updateClock);

  el.addEventListener('pointerdown', onPointerDown, { passive: true });
  el.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('keydown', onKeyDown);
}

export function disposeLockScreen() {
  unsubBootDone?.();
  unsubTick?.();
  unsubBootDone = unsubTick = null;
  el?.removeEventListener('pointerdown', onPointerDown);
  el?.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('keydown', onKeyDown);
  el = timeEl = dateEl = iconEl = tempEl = metaEl = null;
  locked = unlocked = false;
  dragStartY = null;
}