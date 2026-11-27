// Boot sequence: power button -> progress -> `boot:done`.
import { bus } from './event-bus.js';
import { playSound } from './system.js';
import { to } from '../3d/animations.js';

const STEPS = [
  [0, 'Initializing kernel…'], [18, 'Loading core services…'], [38, 'Mounting virtual filesystem…'],
  [58, 'Starting 3D engine…'], [78, 'Preparing interface…'], [95, 'Welcome']
];

export function initBoot() {
  const el = document.getElementById('boot');
  const bar = el.querySelector('.boot-bar i');
  const msg = el.querySelector('.boot-msg');
  const pct = el.querySelector('.boot-pct');
  let started = false;

  function start() {
    if (started) return;
    started = true;
    el.classList.add('running');
    playSound('boot');
    bus.emit('boot:start');
    const DURATION = 2800, t0 = performance.now();

    (function step(now) {
      const p = Math.min(1, (now - t0) / DURATION);
      const v = Math.round((1 - Math.pow(1 - p, 2)) * 100);
      bar.style.width = v + '%';
      pct.textContent = v + '%';
      msg.textContent = ([...STEPS].reverse().find(s => v >= s[0]) || STEPS[0])[1];
      if (p < 1) return requestAnimationFrame(step);
      bus.emit('boot:done');
      to(el, { opacity: 0, duration: 0.8, onComplete: () => el.classList.add('hidden') });
    })(t0);
  }

  el.querySelector('.boot-power').addEventListener('click', start);
  addEventListener('keydown', e => {
    if (!started && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); }
  });
}