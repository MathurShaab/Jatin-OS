// Single settings store, auto-persisted. Emits `settings:change` and `settings:<key>`.
import { storage } from './storage.js';
import { bus } from './event-bus.js';

const small = Math.min(innerWidth, innerHeight) < 600;

const defaults = {
  theme: 'dark',
  wallpaper: 'nebula',
  quality: small ? 'medium' : 'high',
  animations: true,
  sound: true,
  brightness: 100,
  volume: 60,
  wifi: true,
  iconPos: {}
};

let data = { ...defaults, ...storage.get('settings', {}) };

export const state = {
  get: key => data[key],
  all: () => ({ ...data }),
  set(key, value) {
    if (data[key] === value) return;
    data[key] = value;
    storage.set('settings', data);
    bus.emit('settings:change', { key, value });
    bus.emit(`settings:${key}`, value);
  },
  reset() {
    data = { ...defaults };
    storage.set('settings', data);
    Object.keys(defaults).forEach(k => bus.emit(`settings:${k}`, data[k]));
  }
};