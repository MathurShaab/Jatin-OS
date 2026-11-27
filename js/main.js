// NOVA OS entry point: initializes core services, boot, lock screen, 3D scene, desktop UI, windows, and apps.
import { bus } from './core/event-bus.js';
import { state } from './core/state.js';
import { initSystem, initBattery, toast } from './core/system.js';
import { initBoot } from './core/boot.js';
import { initWindowManager, disposeWindowManager } from './core/window-manager.js';
import { initNotifications, disposeNotifications, toggleNotificationCenter, openNotificationCenter, closeNotificationCenter } from './core/notifications.js';
import { initShortcuts, disposeShortcuts } from './core/shortcuts.js';
import { initLockScreen } from './components/lockscreen.js';
import { initWidgets, disposeWidgets } from './components/widgets.js';
import { initTaskbar, disposeTaskbar } from './components/taskbar.js';
import { initLauncher, disposeLauncher } from './components/launcher.js';
import { initQuickSettings, disposeQuickSettings } from './components/quick-settings.js';
import { initScene, disposeScene } from './3d/scene.js';
import { initCamera, disposeCamera } from './3d/camera.js';
import { initParticles, disposeParticles } from './3d/particles.js';
import { initIcons3D, disposeIcons3D } from './3d/icons3d.js';
import { initCalculatorApp } from './apps/calculator.js';
import { initNotesApp } from './apps/notes.js';
import { initFileManagerApp } from './apps/file-manager.js';
import { initGalleryApp } from './apps/gallery.js';
import { initBrowserApp } from './apps/browser.js';
import { initMusicPlayerApp } from './apps/music-player.js';
import { initCalendarApp } from './apps/calendar.js';
import { initTerminalApp } from './apps/terminal.js';
import { initSettingsApp } from './apps/settings.js';
import { initAboutApp } from './apps/about.js';

let sceneRef = null;

function revealDesktop() {
  const desktop = document.getElementById('desktop');
  if (!desktop) return;
  desktop.classList.remove('hidden');
}

function hideDesktop() {
  const desktop = document.getElementById('desktop');
  if (!desktop) return;
  desktop.classList.add('hidden');
}

function init3D() {
  const canvas = document.getElementById('scene');
  if (!canvas) return;

  const { scene } = initScene(canvas);
  sceneRef = scene;
  if (!scene) return;

  initCamera(scene);
  initParticles(scene);
  initIcons3D(scene);
}

function initDesktopUI() {
  initWidgets();
  initTaskbar();
  initLauncher();
  initQuickSettings();
  initNotifications();
}

function initApps() {
  initCalculatorApp();
  initNotesApp();
  initFileManagerApp();
  initGalleryApp();
  initBrowserApp();
  initMusicPlayerApp();
  initCalendarApp();
  initTerminalApp();
  initSettingsApp();
  initAboutApp();
}

function bootstrap() {
  document.body.dataset.theme = state.get('theme') || 'dark';
  initSystem();
  initBattery();
  initWindowManager();
  initLockScreen();
  initDesktopUI();
  initApps();
  initShortcuts();
  initBoot();
  init3D();

  bus.on('system:unlocked', revealDesktop);
  bus.on('system:locked', hideDesktop);
  bus.on('notifications:toggle', toggleNotificationCenter);
  bus.on('notifications:open', openNotificationCenter);
  bus.on('notifications:close', closeNotificationCenter);
  bus.on('webgl:unsupported', () => {
    toast('Running in 2D fallback mode (WebGL unavailable)', 3500);
  });

  window.addEventListener('beforeunload', () => {
    disposeShortcuts();
    disposeNotifications();
    disposeWindowManager();
    disposeQuickSettings();
    disposeLauncher();
    disposeTaskbar();
    disposeWidgets();
    disposeIcons3D();
    disposeParticles(sceneRef);
    disposeCamera();
    disposeScene();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}