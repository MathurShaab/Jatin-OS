// Safe LocalStorage wrapper (JSON, namespaced, with quota/error resilience).
const PREFIX = 'nova:';
let memoryFallback = {};

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) {
        return Object.prototype.hasOwnProperty.call(memoryFallback, key)
          ? memoryFallback[key]
          : fallback;
      }
      return JSON.parse(raw);
    } catch {
      return Object.prototype.hasOwnProperty.call(memoryFallback, key)
        ? memoryFallback[key]
        : fallback;
    }
  },
  set(key, val) {
    memoryFallback[key] = val;
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    delete memoryFallback[key];
    try {
      localStorage.removeItem(PREFIX + key);
    } catch { /* ignore */ }
  }
};