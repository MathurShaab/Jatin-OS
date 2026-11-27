// Calculator built-in app with safe arithmetic evaluation and keyboard support.
import { bus } from '../core/event-bus.js';
import { createWindow } from '../core/window-manager.js';
import { playSound } from '../core/system.js';

const KEYS = [
  ['C', 'clear'], ['⌫', 'back'], ['%', 'op'], ['÷', 'op'],
  ['7', 'num'],   ['8', 'num'],  ['9', 'num'], ['×', 'op'],
  ['4', 'num'],   ['5', 'num'],  ['6', 'num'], ['-', 'op'],
  ['1', 'num'],   ['2', 'num'],  ['3', 'num'], ['+', 'op'],
  ['±', 'sign'],  ['0', 'num'],  ['.', 'num'], ['=', 'eq']
];

function evaluateExpr(raw) {
  const sanitized = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[^0-9+\-*/.%() ]/g, '');
  if (!sanitized.trim()) return '0';
  const fn = new Function(`"use strict"; return (${sanitized});`);
  const result = fn();
  if (typeof result !== 'number' || !Number.isFinite(result)) return 'Error';
  return String(Math.round(result * 1e10) / 1e10);
}

function buildContent() {
  const root = document.createElement('div');
  root.className = 'calc-wrap';

  let expr = '';
  let current = '0';
  let justEval = false;

  root.innerHTML = `
    <div class="calc-display">
      <div class="calc-expr"></div>
      <div class="calc-val">0</div>
    </div>
    <div class="calc-grid"></div>
  `;

  const exprEl = root.querySelector('.calc-expr');
  const valEl = root.querySelector('.calc-val');
  const gridEl = root.querySelector('.calc-grid');

  const sync = () => {
    exprEl.textContent = expr;
    valEl.textContent = current;
  };

  const handleAction = (label, type) => {
    playSound('click');
    if (type === 'clear') {
      expr = '';
      current = '0';
      justEval = false;
    } else if (type === 'back') {
      if (justEval) {
        current = '0';
        expr = '';
        justEval = false;
      } else {
        current = current.length > 1 ? current.slice(0, -1) : '0';
      }
    } else if (type === 'sign') {
      if (current !== '0' && current !== 'Error') {
        current = current.startsWith('-') ? current.slice(1) : `-${current}`;
      }
    } else if (type === 'num') {
      if (justEval || current === '0' || current === 'Error') {
        current = label === '.' ? '0.' : label;
        justEval = false;
      } else if (!(label === '.' && current.includes('.'))) {
        current += label;
      }
    } else if (type === 'op') {
      if (current === 'Error') return;
      expr = expr && !justEval ? `${expr} ${current} ${label}` : `${current} ${label}`;
      current = '0';
      justEval = false;
    } else if (type === 'eq') {
      const full = expr ? `${expr} ${current}` : current;
      const out = evaluateExpr(full);
      expr = `${full} =`;
      current = out;
      justEval = true;
    }
    sync();
  };

  KEYS.forEach(([label, type]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `calc-key ${type === 'op' ? 'op' : ''} ${type === 'eq' ? 'eq' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => handleAction(label, type));
    gridEl.appendChild(btn);
  });

  sync();
  return root;
}

export function openCalculator() {
  createWindow('calculator', {
    width: 340,
    height: 450,
    content: buildContent()
  });
}

let unsub;
export function initCalculatorApp() {
  unsub?.();
  unsub = bus.on('app:launch', p => {
    const id = typeof p === 'string' ? p : p?.id;
    if (id === 'calculator') openCalculator();
  });
}