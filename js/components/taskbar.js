// Status bar + bottom taskbar controller (clock, battery, quick settings trigger, launcher, pinned/open apps).
import { APPS } from '../core/apps-manifest.js';
import { bus } from '../core/event-bus.js';
import { clock, battery, playSound } from '../core/system.js';

let statusEl, taskbarEl, unsubTick, unsubBattery, unsubLaunch, unsubClose;
const openApps = new Map();

const PINNED_IDS = ['files', 'browser', 'notes', 'terminal', 'settings'];

function formatBattery() {
  const pct = Math.round((battery.level ?? 1) * 100);
  const bolt = battery.charging ? '⚡' : '🔋';
  return `${bolt} ${pct}%`;
}

function renderStatusBar(now = new Date()) {
  if (!statusEl) return;
  statusEl.innerHTML = `
    <div class="sb-group">
      <span style="font-weight:700;letter-spacing:.12em">JATIN</span>
      <span class="sb-clock" id="sb-clock">${clock.time(now)}</span>
    </div>
    <div class="sb-group">
      <span id="sb-battery">${formatBattery()}</span>
      <button type="button" class="sb-btn" id="sb-qs-btn" aria-label="Quick settings" aria-expanded="false">
        <span>⚡</span><span>Control</span>
      </button>
    </div>
  `;

  statusEl.querySelector('#sb-qs-btn')?.addEventListener('click', e => {
    e.stopPropagation();
    playSound('click');
    bus.emit('quick-settings:toggle');
  });
}

function updateClock(now = new Date()) {
  const el = statusEl?.querySelector('#sb-clock');
  if (el) el.textContent = clock.time(now);
}

function updateBattery() {
  const el = statusEl?.querySelector('#sb-battery');
  if (el) el.textContent = formatBattery();
}

function renderTaskbar() {
  const desktop = document.getElementById('desktop');
  if (!desktop) return;

  if (!taskbarEl) {
    taskbarEl = document.createElement('nav');
    taskbarEl.id = 'taskbar';
    taskbarEl.className = 'glass';
    taskbarEl.setAttribute('aria-label', 'Taskbar');
    desktop.appendChild(taskbarEl);
  }

  taskbarEl.innerHTML = '';

  const launcherBtn = document.createElement('button');
  launcherBtn.type = 'button';
  launcherBtn.className = 'tb-btn launcher-btn';
  launcherBtn.title = 'App Launcher';
  launcherBtn.setAttribute('aria-label', 'Toggle App Launcher');
  launcherBtn.textContent = '❖';
  launcherBtn.addEventListener('click', e => {
    e.stopPropagation();
    playSound('pop');
    bus.emit('launcher:toggle');
  });
  taskbarEl.appendChild(launcherBtn);

  const pinnedApps = APPS.filter(a => PINNED_IDS.includes(a.id));
  pinnedApps.forEach(app => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tb-btn';
    btn.title = app.name;
    btn.setAttribute('aria-label', app.name);
    btn.textContent = app.glyph;
    btn.addEventListener('click', () => {
      playSound('click');
      bus.emit('app:launch', { id: app.id, app });
    });
    taskbarEl.appendChild(btn);
  });

  if (openApps.size > 0) {
    const div = document.createElement('div');
    div.className = 'tb-divider';
    taskbarEl.appendChild(div);

    openApps.forEach(app => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tb-btn';
      btn.title = `${app.name} (Active)`;
      btn.style.boxShadow = 'inset 0 -2px 0 var(--accent)';
      btn.textContent = app.glyph;
      btn.addEventListener('click', () => {
        playSound('click');
        bus.emit('app:focus', { id: app.id, app });
      });
      taskbarEl.appendChild(btn);
    });
  }
}

export function initTaskbar() {
  statusEl = document.getElementById('statusbar');
  renderStatusBar(new Date());
  renderTaskbar();

  unsubTick = bus.on('tick', updateClock);
  unsubBattery = bus.on('battery', updateBattery);

  unsubLaunch = bus.on('app:launch', payload => {
    const id = typeof payload === 'string' ? payload : payload?.id;
    const app = APPS.find(a => a.id === id);
    if (app) {
      openApps.set(app.id, app);
      renderTaskbar();
    }
  });

  unsubClose = bus.on('app:close', payload => {
    const id = typeof payload === 'string' ? payload : payload?.id;
    if (id && openApps.delete(id)) renderTaskbar();
  });
}

export function disposeTaskbar() {
  unsubTick?.();
  unsubBattery?.();
  unsubLaunch?.();
  unsubClose?.();
  unsubTick = unsubBattery = unsubLaunch = unsubClose = null;
  openApps.clear();
  taskbarEl?.remove();
  taskbarEl = null;
  if (statusEl) statusEl.innerHTML = '';
  statusEl = null;
}