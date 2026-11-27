// Music Player built-in app with procedural Web Audio synth tones, playlist controls, and track selection.
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

const TRACKS = [
  { title: 'Orbital Drift', artist: 'NOVA Synth', freq: 261.63, dur: '03:12', emoji: '🌌' },
  { title: 'Glass Horizon', artist: 'Pulse Lab', freq: 329.63, dur: '02:48', emoji: '✨' },
  { title: 'Midnight Vector', artist: 'Core Audio', freq: 392.00, dur: '03:35', emoji: '🎛️' }
];

let actx, osc, gainNode;

function stopTone() {
  try {
    osc?.stop();
    osc?.disconnect();
  } catch { /* ignore */ }
  osc = null;
}

function startTone(freq) {
  if (!state.get('sound')) return;
  try {
    stopTone();
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    osc = actx.createOscillator();
    gainNode = actx.createGain();
    const vol = Math.max(0.001, (state.get('volume') / 100) * 0.08);
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gainNode.gain.setValueAtTime(0.0001, actx.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol, actx.currentTime + 0.05);
    osc.connect(gainNode).connect(actx.destination);
    osc.start();
  } catch { /* ignore */ }
}

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  let idx = 0;
  let playing = false;

  root.innerHTML = `
    <div class="track-hero">
      <div class="track-art" id="mp-art">🌌</div>
      <div style="min-width:0;flex:1">
        <div id="mp-title" style="font-weight:700;font-size:1rem"></div>
        <div id="mp-artist" style="color:var(--muted);font-size:.82rem"></div>
      </div>
      <div id="mp-dur" style="color:var(--muted);font-size:.8rem"></div>
    </div>
    <div class="app-row">
      <button type="button" class="app-btn" id="mp-prev">⏮ Prev</button>
      <button type="button" class="app-btn primary" id="mp-play">▶ Play</button>
      <button type="button" class="app-btn" id="mp-next">Next ⏭</button>
    </div>
    <div class="fm-list" id="mp-list"></div>
  `;

  const artEl = root.querySelector('#mp-art');
  const titleEl = root.querySelector('#mp-title');
  const artistEl = root.querySelector('#mp-artist');
  const durEl = root.querySelector('#mp-dur');
  const playBtn = root.querySelector('#mp-play');
  const listEl = root.querySelector('#mp-list');

  const sync = () => {
    const t = TRACKS[idx];
    artEl.textContent = t.emoji;
    titleEl.textContent = t.title;
    artistEl.textContent = t.artist;
    durEl.textContent = t.dur;
    playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
    if (playing) startTone(t.freq);
    else stopTone();
    renderList();
  };

  const renderList = () => {
    listEl.innerHTML = '';
    TRACKS.forEach((t, i) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'fm-row';
      row.style.width = '100%';
      row.style.cursor = 'pointer';
      row.style.borderColor = i === idx ? 'var(--accent)' : '';
      row.innerHTML = `<span>${t.emoji}${t.title} — <span style="color:var(--muted)">${t.artist}</span></span><span>${t.dur}</span>`;
      row.addEventListener('click', () => {
        idx = i;
        playing = true;
        sync();
      });
      listEl.appendChild(row);
    });
  };

  root.querySelector('#mp-prev').addEventListener('click', () => {
    idx = (idx - 1 + TRACKS.length) % TRACKS.length;
    sync();
  });

  root.querySelector('#mp-next').addEventListener('click', () => {
    idx = (idx + 1) % TRACKS.length;
    sync();
  });

  playBtn.addEventListener('click', () => {
    playing = !playing;
    if (playing && !state.get('sound')) {
      toast('Sound is muted in settings/quick settings');
    }
    sync();
  });

  sync();
  return root;
}

export function openMusicPlayer() {
  createWindow('music', {
    width: 460,
    height: 390,
    content: buildContent()
  });
}

let unsubLaunch, unsubClose;
export function initMusicPlayerApp() {
  unsubLaunch?.();
  unsubClose?.();
  unsubLaunch = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'music') openMusicPlayer();
  });
  unsubClose = bus.on('window:closed', p => {
    if (p?.id === 'music') stopTone();
  });
}