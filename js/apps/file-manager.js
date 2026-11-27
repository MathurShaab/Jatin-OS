// Virtual filesystem browser backed by nova:vfs in LocalStorage with folder navigation and file creation/deletion.
import { bus } from '../core/event-bus.js';
import { storage } from '../core/storage.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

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

function loadVfs() {
  const saved = storage.get('vfs', null);
  if (saved && typeof saved === 'object' && Array.isArray(saved['/'])) return saved;
  storage.set('vfs', DEFAULT_VFS);
  return structuredClone ? structuredClone(DEFAULT_VFS) : JSON.parse(JSON.stringify(DEFAULT_VFS));
}

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  let vfs = loadVfs();
  let cwd = '/';

  root.innerHTML = `
    <div class="app-row">
      <button type="button" class="app-btn" id="fm-up">↑ Up</button>
      <button type="button" class="app-btn primary" id="fm-new-file">+ File</button>
      <button type="button" class="app-btn" id="fm-new-dir">+ Folder</button>
    </div>
    <div class="fm-path" id="fm-path">/</div>
    <div class="fm-list" id="fm-list"></div>
  `;

  const pathEl = root.querySelector('#fm-path');
  const listEl = root.querySelector('#fm-list');

  const saveVfs = () => {
    storage.set('vfs', vfs);
    bus.emit('vfs:updated', vfs);
  };

  const render = () => {
    if (!vfs[cwd]) vfs[cwd] = [];
    pathEl.textContent = cwd;
    listEl.innerHTML = '';

    const entries = vfs[cwd];
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.style.color = 'var(--muted)';
      empty.style.padding = '12px';
      empty.textContent = 'Empty directory';
      listEl.appendChild(empty);
      return;
    }

    entries.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'fm-row';

      const left = document.createElement('button');
      left.type = 'button';
      left.className = 'app-btn';
      left.style.background = 'transparent';
      left.style.border = '0';
      left.style.padding = '4px 6px';
      left.textContent = `${entry.type === 'dir' ? '📁' : '📄'} ${entry.name}${entry.size ? ` (${entry.size})` : ''}`;

      left.addEventListener('click', () => {
        playSound('click');
        if (entry.type === 'dir') {
          cwd = cwd === '/' ? `/${entry.name}` : `${cwd}/${entry.name}`;
          render();
        } else {
          toast(`${entry.name}: ${entry.content || 'Empty file'}`);
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'app-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete';
      delBtn.addEventListener('click', () => {
        playSound('pop');
        vfs[cwd].splice(idx, 1);
        if (entry.type === 'dir') {
          const prefix = cwd === '/' ? `/${entry.name}` : `${cwd}/${entry.name}`;
          Object.keys(vfs).forEach(k => {
            if (k === prefix || k.startsWith(prefix + '/')) delete vfs[k];
          });
        }
        saveVfs();
        render();
        toast(`Removed ${entry.name}`);
      });

      row.append(left, delBtn);
      listEl.appendChild(row);
    });
  };

  root.querySelector('#fm-up').addEventListener('click', () => {
    if (cwd === '/') return;
    playSound('click');
    const parts = cwd.split('/').filter(Boolean);
    parts.pop();
    cwd = parts.length ? '/' + parts.join('/') : '/';
    render();
  });

  root.querySelector('#fm-new-file').addEventListener('click', () => {
    const name = prompt('Enter file name:', `note-${Date.now().toString().slice(-4)}.txt`);
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!vfs[cwd].some(e => e.name === clean)) {
      vfs[cwd].push({ name: clean, type: 'file', size: '0.5 KB', content: 'Created in NOVA Files.' });
      saveVfs();
      render();
      playSound('pop');
      toast(`Created ${clean}`);
    }
  });

  root.querySelector('#fm-new-dir').addEventListener('click', () => {
    const name = prompt('Enter folder name:', 'Folder');
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!vfs[cwd].some(e => e.name === clean)) {
      vfs[cwd].push({ name: clean, type: 'dir' });
      const childPath = cwd === '/' ? `/${clean}` : `${cwd}/${clean}`;
      vfs[childPath] = [];
      saveVfs();
      render();
      playSound('pop');
      toast(`Created folder ${clean}`);
    }
  });

  render();
  return root;
}

export function openFileManager() {
  createWindow('files', {
    width: 560,
    height: 420,
    content: buildContent()
  });
}

let unsub;
export function initFileManagerApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'files') openFileManager();
  });
}