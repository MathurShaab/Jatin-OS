// Calendar built-in app with monthly grid, today highlight, date selection, and event notes in nova:calendar.
import { bus } from '../core/event-bus.js';
import { storage } from '../core/storage.js';
import { createWindow } from '../core/window-manager.js';
import { playSound, toast } from '../core/system.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildContent() {
  const root = document.createElement('div');
  root.className = 'app-root';

  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let selectedDay = now.getDate();
  let events = storage.get('calendar', {}) || {};

  root.innerHTML = `
    <div class="app-row" style="justify-content:space-between">
      <button type="button" class="app-btn" id="cal-prev">◀</button>
      <strong id="cal-month-label"></strong>
      <button type="button" class="app-btn" id="cal-next">▶</button>
    </div>
    <div class="cal-grid" id="cal-grid"></div>
    <div class="app-row" style="margin-top:4px">
      <input type="text" class="app-input" id="cal-event-in" placeholder="Event for selected date…" style="flex:1;width:auto">
      <button type="button" class="app-btn primary" id="cal-save">Save</button>
    </div>
  `;

  const labelEl = root.querySelector('#cal-month-label');
  const gridEl = root.querySelector('#cal-grid');
  const inputEl = root.querySelector('#cal-event-in');

  const keyFor = d => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const render = () => {
    const firstDate = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = firstDate.getDay();
    if (selectedDay > daysInMonth) selectedDay = daysInMonth;

    labelEl.textContent = firstDate.toLocaleDateString([], { month: 'long', year: 'numeric' });
    gridEl.innerHTML = '';

    WEEKDAYS.forEach(w => {
      const h = document.createElement('div');
      h.className = 'cal-head';
      h.textContent = w;
      gridEl.appendChild(h);
    });

    for (let i = 0; i < startWeekday; i++) {
      const pad = document.createElement('div');
      gridEl.appendChild(pad);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      const isToday = d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      const isSel = d === selectedDay;
      const hasEv = Boolean(events[keyFor(d)]);
      if (isToday) btn.classList.add('today');
      if (isSel) btn.classList.add('selected');
      btn.textContent = hasEv ? `${d}•` : String(d);
      btn.addEventListener('click', () => {
        playSound('click');
        selectedDay = d;
        inputEl.value = events[keyFor(d)] || '';
        render();
      });
      gridEl.appendChild(btn);
    }

    inputEl.value = events[keyFor(selectedDay)] || '';
  };

  root.querySelector('#cal-prev').addEventListener('click', () => {
    playSound('click');
    month -= 1;
    if (month < 0) { month = 11; year -= 1; }
    render();
  });

  root.querySelector('#cal-next').addEventListener('click', () => {
    playSound('click');
    month += 1;
    if (month > 11) { month = 0; year += 1; }
    render();
  });

  root.querySelector('#cal-save').addEventListener('click', () => {
    playSound('pop');
    const k = keyFor(selectedDay);
    const val = inputEl.value.trim();
    if (val) events[k] = val;
    else delete events[k];
    storage.set('calendar', events);
    render();
    toast('Calendar updated');
  });

  render();
  return root;
}

export function openCalendar() {
  createWindow('calendar', {
    width: 440,
    height: 430,
    content: buildContent()
  });
}

let unsub;
export function initCalendarApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'calendar') openCalendar();
  });
}