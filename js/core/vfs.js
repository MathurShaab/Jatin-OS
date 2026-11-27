// Shared Virtual Filesystem service backed by nova:vfs in LocalStorage.
import { bus } from './event-bus.js';
import { storage } from './storage.js';

const DEFAULT_VFS = {
  '/': [
    { name: 'Documents', type: 'dir' },
    { name: 'Pictures', type: 'dir' },
    { name: 'welcome.txt', type: 'file', size: '1.2 KB', content: 'Welcome to NOVA OS Virtual Filesystem.' }
  ],
  '/Documents': [
    { name: 'roadmap.md', type: 'file', size: '3.4 KB', content: '# NOVA OS\nModular browser-based 3D desktop prototype.' }
  ],
  '/Pictures': [
    { name: 'nebula-preview.txt', type: 'file', size: '0.8 KB', content: 'Procedural 3D nebula & particle wallpaper preset.' }
  ]
};

function cloneData(val) {
  return typeof structuredClone === 'function' ? structuredClone(val) : JSON.parse(JSON.stringify(val));
}

function ensureTree() {
  const saved = storage.get('vfs', null);
  if (saved && typeof saved === 'object' && Array.isArray(saved['/'])) return saved;
  const fresh = cloneData(DEFAULT_VFS);
  storage.set('vfs', fresh);
  return fresh;
}

export const vfs = {
  list(dir = '/') {
    const tree = ensureTree();
    return cloneData(tree[dir] || []);
  },
  readFile(path) {
    const clean = String(path || '').trim();
    const parts = clean.split('/').filter(Boolean);
    const name = parts.pop();
    const dir = parts.length ? '/' + parts.join('/') : '/';
    const tree = ensureTree();
    const entry = (tree[dir] || []).find(e => e.type === 'file' && e.name === name);
    return entry ? entry.content ?? '' : null;
  },
  writeFile(dir, name, content = '') {
    const cleanDir = dir && dir.startsWith('/') ? dir : '/';
    const cleanName = String(name || '').trim();
    if (!cleanName) return false;
    const tree = ensureTree();
    if (!Array.isArray(tree[cleanDir])) tree[cleanDir] = [];
    const bytes = new Blob([String(content)]).size;
    const size = `${Math.max(0.1, +(bytes / 1024).toFixed(1))} KB`;
    const existing = tree[cleanDir].find(e => e.name === cleanName);
    if (existing) {
      existing.type = 'file';
      existing.size = size;
      existing.content = String(content);
    } else {
      tree[cleanDir].push({ name: cleanName, type: 'file', size, content: String(content) });
    }
    storage.set('vfs', tree);
    bus.emit('vfs:updated', tree);
    return true;
  },
  mkdir(parentDir, name) {
    const base = parentDir && parentDir.startsWith('/') ? parentDir : '/';
    const cleanName = String(name || '').trim();
    if (!cleanName) return false;
    const tree = ensureTree();
    if (!Array.isArray(tree[base])) tree[base] = [];
    if (!tree[base].some(e => e.name === cleanName)) {
      tree[base].push({ name: cleanName, type: 'dir' });
    }
    const childPath = base === '/' ? `/${cleanName}` : `${base}/${cleanName}`;
    if (!Array.isArray(tree[childPath])) tree[childPath] = [];
    storage.set('vfs', tree);
    bus.emit('vfs:updated', tree);
    return true;
  },
  remove(dir, name) {
    const cleanDir = dir && dir.startsWith('/') ? dir : '/';
    const tree = ensureTree();
    if (!Array.isArray(tree[cleanDir])) return false;
    const target = tree[cleanDir].find(e => e.name === name);
    if (!target) return false;
    tree[cleanDir] = tree[cleanDir].filter(e => e.name !== name);
    if (target.type === 'dir') {
      const prefix = cleanDir === '/' ? `/${name}` : `${cleanDir}/${name}`;
      Object.keys(tree).forEach(k => {
        if (k === prefix || k.startsWith(prefix + '/')) delete tree[k];
      });
    }
    storage.set('vfs', tree);
    bus.emit('vfs:updated', tree);
    return true;
  },
  reset() {
    const fresh = cloneData(DEFAULT_VFS);
    storage.set('vfs', fresh);
    bus.emit('vfs:updated', fresh);
  }
};