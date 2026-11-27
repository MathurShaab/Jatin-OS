// System services: clock tick, mock weather, battery, toast, sound.
import { bus } from './event-bus.js';
import { state } from './state.js';

export const clock = {
  time: (d = new Date()) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  date: (d = new Date()) => d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
};

export const weather = { city: 'JAIPUR City', temp: 24, cond: 'Clear sky', icon: '☀️', hi: 28, lo: 17, humidity: 42, wind: 11 };

export const battery = { level: 1, charging: false };

export async function initBattery() {
  try {
    const b = await navigator.getBattery();
    const upd = () => { battery.level = b.level; battery.charging = b.charging; bus.emit('battery', battery); };
    upd();
    b.addEventListener('levelchange', upd);
    b.addEventListener('chargingchange', upd);
  } catch { /* unsupported: stays at 100% */ }
}

let toastTimer;
export function toast(msg, ms = 2400) {
  const el = document.getElementById('toast');
  if (el) {
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }
  bus.emit('system:toast', { message: msg, duration: ms });
}

let actx;
const PRESETS = {
  boot:   [[220, 0, .5], [330, .15, .5], [440, .3, .7]],
  unlock: [[523, 0, .15], [784, .08, .28]],
  click:  [[660, 0, .07]],
  pop:    [[400, 0, .08]]
};

export function playSound(kind) {
  if (!state.get('sound')) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const vol = (state.get('volume') / 100) * 0.15;
    (PRESETS[kind] || []).forEach(([freq, delay, dur]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      const t = actx.currentTime + delay;
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    });
  } catch { /* audio unavailable */ }
}

export function initSystem() {
  setInterval(() => bus.emit('tick', new Date()), 1000);
  const dim = document.getElementById('dim');
  const applyBrightness = v => { dim.style.opacity = ((100 - v) / 100) * 0.7; };
  applyBrightness(state.get('brightness'));
  bus.on('settings:brightness', applyBrightness);
}