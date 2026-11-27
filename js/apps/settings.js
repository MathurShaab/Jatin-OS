// Settings built-in app bound to persisted nova:settings keys (theme, wallpaper, quality, animations, sound, brightness, volume, wifi).
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  root.innerHTML = `
    <div class="settings-group">
      <div class="settings-row">
        <label for="st-theme">Theme</label>
        <select class="app-select" id="st-theme" style="width:auto;min-width:140px">
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </div>
      <div class="settings-row">
        <label for="st-wall">Wallpaper Preset</label>
        <select class="app-select" id="st-wall" style="width:auto;min-width:140px">
          <option value="nebula">Nebula Drift</option>
          <option value="aurora">Aurora Pulse</option>
          <option value="solar">Solar Flare</option>
          <option value="synth">Synth Grid</option>
        </select>
      </div>
      <div class="settings-row">
        <label for="st-quality">3D Quality</label>
        <select class="app-select" id="st-quality" style="width:auto;min-width:140px">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
    </div>

    <div class="settings-group">
      <div class="settings-row">
        <span>Animations</span>
        <button type="button" class="app-btn" id="st-anim"></button>
      </div>
      <div class="settings-row">
        <span>System Sound</span>
        <button type="button" class="app-btn" id="st-sound"></button>
      </div>
      <div class="settings-row">
        <span>Wi-Fi</span>
        <button type="button" class="app-btn" id="st-wifi"></button>
      </div>
    </div>

    <div class="settings-group">
      <div class="qs-slider-row">
        <label for="st-brightness"><span>Brightness</span><span id="st-brightness-val"></span></label>
        <input id="st-brightness" type="range" min="20" max="100" step="1">
      </div>
      <div class="qs-slider-row">
        <label for="st-volume"><span>Volume</span><span id="st-volume-val"></span></label>
        <input id="st-volume" type="range" min="0" max="100" step="1">
      </div>
    </div>

    <div class="app-row" style="justify-content:flex-end">
      <button type="button" class="app-btn" id="st-reset">Reset Defaults</button>
    </div>
  `;

  const themeSel = root.querySelector('#st-theme');
  const wallSel = root.querySelector('#st-wall');
  const qualSel = root.querySelector('#st-quality');
  const animBtn = root.querySelector('#st-anim');
  const soundBtn = root.querySelector('#st-sound');
  const wifiBtn = root.querySelector('#st-wifi');
  const brIn = root.querySelector('#st-brightness');
  const brVal = root.querySelector('#st-brightness-val');
  const volIn = root.querySelector('#st-volume');
  const volVal = root.querySelector('#st-volume-val');

  const sync = () => {
    themeSel.value = state.get('theme');
    wallSel.value = state.get('wallpaper');
    qualSel.value = state.get('quality');
    animBtn.textContent = state.get('animations') ? 'Enabled' : 'Off';
    soundBtn.textContent = state.get('sound') ? 'Enabled' : 'Muted';
    wifiBtn.textContent = state.get('wifi') ? 'Connected' : 'Off';
    const b = state.get('brightness');
    const v = state.get('volume');
    brIn.value = b;
    brVal.textContent = `${b}%`;
    volIn.value = v;
    volVal.textContent = `${v}%`;
  };

  themeSel.addEventListener('change', () => { playSound('click'); state.set('theme', themeSel.value); });
  wallSel.addEventListener('change', () => { playSound('click'); state.set('wallpaper', wallSel.value); });
  qualSel.addEventListener('change', () => { playSound('click'); state.set('quality', qualSel.value); toast(`3D quality: ${qualSel.value}`); });

  animBtn.addEventListener('click', () => { playSound('click'); state.set('animations', !state.get('animations')); sync(); });
  soundBtn.addEventListener('click', () => { const next = !state.get('sound'); state.set('sound', next); if (next) playSound('pop'); sync(); });
  wifiBtn.addEventListener('click', () => { playSound('click'); state.set('wifi', !state.get('wifi')); sync(); });

  brIn.addEventListener('input', () => { state.set('brightness', Number(brIn.value)); sync(); });
  volIn.addEventListener('input', () => { state.set('volume', Number(volIn.value)); sync(); });
  volIn.addEventListener('change', () => playSound('pop'));

  root.querySelector('#st-reset').addEventListener('click', () => {
    state.reset();
    playSound('pop');
    sync();
    toast('Settings reset to defaults');
  });

  const unsubChange = bus.on('settings:change', sync);
  root.addEventListener('DOMNodeRemoved', () => unsubChange(), { once: true });

  sync();
  return root;
}

export function openSettings() {
  createWindow('settings', {
    width: 480,
    height: 470,
    content: buildContent()
  });
}

let unsub;
export function initSettingsApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'settings') openSettings();
  });
}