// Desktop widgets (weather, quote, recent notes) and responsive accessible app strip.
import { APPS } from '../core/apps-manifest.js';
import { bus } from '../core/event-bus.js';
import { storage } from '../core/storage.js';
import { weather, playSound } from '../core/system.js';

let container, stripEl, unsubUnlock, unsubStorage, unsubNotes;

const QUOTES = [
  ['Design is not just what it looks like—it is how it feels.', 'NOVA Architecture'],
  ['Small modular pieces compose resilient systems.', 'Systems Principle'],
  ['Precision in motion creates effortless clarity.', 'NOVA UI']
];

function renderNotesPreview() {
  const ul = container?.querySelector('#widget-notes-list');
  if (!ul) return;
  const notes = storage.get('notes', []);
  ul.innerHTML = '';
  const items = Array.isArray(notes) && notes.length
    ? notes.slice(0, 3).map(n => n.title || n.text || 'Untitled note')
    : ['Explore 3D desktop & launcher', 'Open Terminal or Settings'];

  items.forEach(text => {
    const li = document.createElement('li');
    li.textContent = `• ${text}`;
    ul.appendChild(li);
  });
}

function renderWidgets() {
  container = document.getElementById('widgets');
  if (!container) return;

  const [quoteText, quoteAuthor] = QUOTES[new Date().getDate() % QUOTES.length];

  container.innerHTML = `
    <section class="widget-card glass" aria-label="Weather widget">
      <div class="widget-title">Atmosphere</div>
      <div class="widget-weather-row">
        <div>
          <div class="widget-temp">${weather.temp}°</div>
          <div class="widget-cond">${weather.city} · ${weather.cond}</div>
        </div>
        <div style="font-size:2rem" aria-hidden="true">${weather.icon}</div>
      </div>
    </section>
    <section class="widget-card glass" aria-label="Daily thought">
      <div class="widget-title">System Note</div>
      <p class="widget-quote">“${quoteText}”<span>— ${quoteAuthor}</span></p>
    </section>
    <section class="widget-card glass" aria-label="Recent notes">
      <div class="widget-title">Quick Notes</div>
      <ul id="widget-notes-list" class="widget-notes-list"></ul>
    </section>
  `;
  renderNotesPreview();
}

function renderAppStrip() {
  const desktop = document.getElementById('desktop');
  if (!desktop || stripEl) return;

  stripEl = document.createElement('div');
  stripEl.className = 'desktop-apps-strip glass';
  stripEl.setAttribute('aria-label', 'Desktop applications');

  APPS.forEach(app => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-chip';
    btn.title = app.name;
    btn.innerHTML = `
      <span class="app-chip-glyph" style="background:linear-gradient(135deg,${app.c?.[0] || '#6ea8ff'},${app.c?.[1] || '#c084ff'})">${app.glyph}</span>
      <span>${app.name}</span>
    `;
    btn.addEventListener('click', () => {
      playSound('click');
      bus.emit('app:launch', { id: app.id, app });
    });
    stripEl.appendChild(btn);
  });

  desktop.appendChild(stripEl);
}

export function initWidgets() {
  renderWidgets();
  renderAppStrip();

  unsubUnlock = bus.on('system:unlocked', renderNotesPreview);
  unsubNotes = bus.on('notes:updated', renderNotesPreview);
  unsubStorage = bus.on('storage:change', e => {
    if (!e || e.key === 'notes') renderNotesPreview();
  });
}

export function disposeWidgets() {
  unsubUnlock?.();
  unsubNotes?.();
  unsubStorage?.();
  unsubUnlock = unsubNotes = unsubStorage = null;
  stripEl?.remove();
  stripEl = null;
  if (container) container.innerHTML = '';
  container = null;
}