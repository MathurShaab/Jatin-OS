// Single source of truth for built-in apps (launcher, desktop icons and taskbar read this).
export const APPS = [
  { id: 'calculator', name: 'Calculator', glyph: '🧮', category: 'Tools',        c: ['#ff9a5a', '#ff5e7e'] },
  { id: 'notes',      name: 'Notes',      glyph: '📝', category: 'Productivity', c: ['#ffd86e', '#ff9f43'] },
  { id: 'files',      name: 'Files',      glyph: '📁', category: 'System',       c: ['#6ea8ff', '#4f6bff'] },
  { id: 'browser',    name: 'Browser',    glyph: '🌐', category: 'Internet',     c: ['#41d6c3', '#2b8cff'] },
  { id: 'music',      name: 'Music',      glyph: '🎵', category: 'Media',        c: ['#ff6ec7', '#8e5bff'] },
  { id: 'gallery',    name: 'Gallery',    glyph: '🖼️', category: 'Media',        c: ['#8be28b', '#2bb673'] },
  { id: 'calendar',   name: 'Calendar',   glyph: '📅', category: 'Productivity', c: ['#ff7b7b', '#ff4f6d'] },
  { id: 'terminal',   name: 'Terminal',   glyph: '>_', category: 'System',       c: ['#2e3452', '#0f1220'] },
  { id: 'settings',   name: 'Settings',   glyph: '⚙️', category: 'System',       c: ['#9aa7c7', '#5b6786'] },
  { id: 'about',      name: 'About',      glyph: 'ℹ️', category: 'System',       c: ['#c084ff', '#6ea8ff'] }
];