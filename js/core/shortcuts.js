// Global OS keyboard shortcuts (Alt+L lock, Alt+Space launcher, Alt+N notifications, Alt+Q quick settings, Escape close popovers).
import { bus } from './event-bus.js';
import { playSound } from './system.js';

let unsub;

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function handleKeyDown(e) {
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const key = e.key.toLowerCase();
    if (key === 'l') {
      e.preventDefault();
      playSound('pop');
      bus.emit('system:lock');
    } else if (key === ' ' || key === 'k') {
      e.preventDefault();
      playSound('pop');
      bus.emit('launcher:toggle');
    } else if (key === 'n') {
      e.preventDefault();
      playSound('click');
      bus.emit('notifications:toggle');
    } else if (key === 'q') {
      e.preventDefault();
      playSound('click');
      bus.emit('quick-settings:toggle');
    }
  } else if (e.key === 'Escape' && !isTypingTarget(e.target)) {
    bus.emit('launcher:close');
    bus.emit('quick-settings:close');
    bus.emit('notifications:close');
  }
}

export function initShortcuts() {
  unsub?.();
  window.addEventListener('keydown', handleKeyDown);
  unsub = () => window.removeEventListener('keydown', handleKeyDown);
}

export function disposeShortcuts() {
  unsub?.();
  unsub = null;
}