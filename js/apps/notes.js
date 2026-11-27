// Notes built-in app persisted via nova:notes in LocalStorage and synced with widgets.
import { bus } from '../core/event-bus.js';
import { storage } from '../core/storage.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

function loadNotes() {
  const saved = storage.get('notes', null);
  if (Array.isArray(saved) && saved.length) return saved;
  const initial = [
    { id: 'n-1', title: 'NOVA OS Roadmap', text: 'Build modular apps, VFS, and desktop integrations.' },
    { id: 'n-2', title: 'Quick Ideas', text: 'Experiment with glassmorphism panels and 3D scene depth.' }
  ];
  storage.set('notes', initial);
  return initial;
}

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  let notes = loadNotes();
  let activeId = notes[0]?.id || null;

  root.innerHTML = `
    <div class="app-row">
      <button type="button" class="app-btn primary" id="note-new">+ New Note</button>
      <button type="button" class="app-btn" id="note-save">Save</button>
      <button type="button" class="app-btn" id="note-del">Delete</button>
    </div>
    <div class="notes-layout">
      <div class="notes-list" id="notes-list"></div>
      <div class="notes-editor">
        <input type="text" class="app-input" id="note-title" placeholder="Note title…">
        <textarea class="app-textarea" id="note-body" placeholder="Write your note…"></textarea>
      </div>
    </div>
  `;

  const listEl = root.querySelector('#notes-list');
  const titleEl = root.querySelector('#note-title');
  const bodyEl = root.querySelector('#note-body');

  const persist = () => {
    storage.set('notes', notes);
    bus.emit('notes:updated', notes);
  };

  const getActive = () => notes.find(n => n.id === activeId) || notes[0] || null;

  const renderList = () => {
    listEl.innerHTML = '';
    notes.forEach(n => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `note-item ${n.id === activeId ? 'active' : ''}`;
      btn.innerHTML = `<div class="note-item-title">${n.title || 'Untitled'}</div>`;
      btn.addEventListener('click', () => {
        activeId = n.id;
        loadEditor();
        renderList();
      });
      listEl.appendChild(btn);
    });
  };

  const loadEditor = () => {
    const cur = getActive();
    if (!cur) {
      titleEl.value = '';
      bodyEl.value = '';
      return;
    }
    activeId = cur.id;
    titleEl.value = cur.title;
    bodyEl.value = cur.text;
  };

  const saveCurrent = (notify = true) => {
    const cur = getActive();
    if (!cur) return;
    cur.title = titleEl.value.trim() || 'Untitled';
    cur.text = bodyEl.value;
    persist();
    renderList();
    if (notify) {
      playSound('pop');
      toast('Note saved');
    }
  };

  root.querySelector('#note-new').addEventListener('click', () => {
    playSound('click');
    const created = { id: `n-${Date.now()}`, title: 'New Note', text: '' };
    notes = [created, ...notes];
    activeId = created.id;
    persist();
    renderList();
    loadEditor();
    titleEl.focus();
  });

  root.querySelector('#note-save').addEventListener('click', () => saveCurrent(true));

  root.querySelector('#note-del').addEventListener('click', () => {
    if (!activeId) return;
    playSound('pop');
    notes = notes.filter(n => n.id !== activeId);
    activeId = notes[0]?.id || null;
    persist();
    renderList();
    loadEditor();
    toast('Note deleted');
  });

  titleEl.addEventListener('input', () => saveCurrent(false));
  bodyEl.addEventListener('input', () => saveCurrent(false));

  renderList();
  loadEditor();
  return root;
}

export function openNotes() {
  createWindow('notes', {
    width: 580,
    height: 430,
    content: buildContent()
  });
}

let unsub;
export function initNotesApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'notes') openNotes();
  });
}