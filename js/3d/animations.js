// GSAP helpers with graceful fallback (offline CDN) and the global "animations" setting.
import { state } from '../core/state.js';

const RESERVED = new Set(['duration', 'delay', 'ease', 'onComplete', 'onUpdate', 'overwrite', 'stagger']);
const gs = () => window.gsap;

function instant(target, vars) {
  (Array.isArray(target) ? target : [target]).forEach(t => {
    for (const k in vars) {
      if (RESERVED.has(k)) continue;
      if (t instanceof Element) { if (k === 'opacity') t.style.opacity = vars[k]; }
      else t[k] = vars[k];
    }
  });
  if (vars.onComplete) setTimeout(vars.onComplete, 0);
}

const fast = vars => state.get('animations') ? vars : { ...vars, duration: 0, delay: 0 };

export function to(target, vars) {
  vars = fast(vars);
  return gs() ? gs().to(target, vars) : instant(target, vars);
}

export function fromTo(target, from, vars) {
  vars = fast(vars);
  return gs() ? gs().fromTo(target, from, vars) : instant(target, vars);
}