// Interactive NOVA OS Terminal with built-in commands (help, clear, date, echo, theme, ls, uname, open).
import { bus } from '../core/event-bus.js';
import { state } from '../core/state.js';
import { storage } from '../core/storage.js';
import { createWindow } from '../core/window-manager.js';
import { playSound } from '../core/system.js';

function buildContent() {
  const root = document.createElement('div');
  root.className = 'term-wrap';

  root.innerHTML = `
    <div class="term-log" id="term-log"></div>
    <div class="term-in-row">
      <span style="color:#6ea8ff">nova@os:~$</span>
      <input type="text" id="term-input" autocomplete="off" spellcheck="false" aria-label="Terminal command input">
    </div>
  `;

  const logEl = root.querySelector('#term-log');
  const inputEl = root.querySelector('#term-input');

  const print = text => {
    const line = document.createElement('div');
    line.textContent = text;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  };

  const runCmd = raw => {
    const line = raw.trim();
    if (!line) return;
    print(`nova@os:~$ ${line}`);
    const [cmd, ...rest] = line.split(/\s+/);
    const arg = rest.join(' ');

    switch (cmd.toLowerCase()) {
      case 'help':
        print('Commands: help, clear, date, echo <msg>, theme <dark|light>, ls [path], uname, open <appId>');
        break;
      case 'clear':
        logEl.innerHTML = '';
        break;
      case 'date':
        print(new Date().toString());
        break;
      case 'echo':
        print(arg);
        break;
      case 'theme':
        if (arg === 'dark' || arg === 'light') {
          state.set('theme', arg);
          print(`Theme switched to ${arg}`);
        } else {
          print('Usage: theme <dark|light>');
        }
        break;
      case 'ls': {
        const vfs = storage.get('vfs', {}) || {};
        const target = arg || '/';
        const entries = vfs[target];
        if (!Array.isArray(entries)) print(`ls: cannot access '${target}': No such directory`);
        else print(entries.map(e => `${e.type === 'dir' ? '[DIR]' : 'FILE '} ${e.name}`).join('\n') || '(empty)');
        break;
      }
      case 'uname':
        print('NOVA OS 1.0 (Browser 3D Prototype · Three.js + GSAP)');
        break;
      case 'open':
        if (!arg) print('Usage: open <appId>');
        else {
          bus.emit('app:launch', { id: arg.toLowerCase() });
          print(`Launching ${arg.toLowerCase()}...`);
        }
        break;
      default:
        print(`Command not found: ${cmd}. Type 'help'.`);
    }
  };

  print('NOVA OS Shell v1.0 — type "help" for available commands.');

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      playSound('click');
      runCmd(inputEl.value);
      inputEl.value = '';
    }
  });

  root.addEventListener('click', () => inputEl.focus());
  setTimeout(() => inputEl.focus(), 40);
  return root;
}

export function openTerminal() {
  createWindow('terminal', {
    width: 580,
    height: 390,
    content: buildContent()
  });
}

let unsub;
export function initTerminalApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'terminal') openTerminal();
  });
}