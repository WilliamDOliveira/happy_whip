const {
  app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, globalShortcut
} = require('electron');
const path = require('path');
const fs = require('fs');
const CATALOG = require('./catalog');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

// ---------------------------------------------------------------- settings
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = clone(CATALOG.DEFAULTS);

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function loadSettings() {
  try {
    const saved = JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
    settings = { ...clone(CATALOG.DEFAULTS), ...saved,
      effects: { ...CATALOG.DEFAULTS.effects, ...(saved.effects || {}) } };
    if (!Array.isArray(settings.phrases) || !settings.phrases.length) {
      settings.phrases = CATALOG.DEFAULT_PHRASES.slice();
    }
  } catch { /* primeira execução */ }
}

let saveTimer = null;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (e) { console.error(e); }
  }, 300);
}

function updateSettings(partial) {
  const effects = partial.effects ? { ...settings.effects, ...partial.effects } : settings.effects;
  settings = { ...settings, ...partial, effects };
  saveSettings();
  broadcast('settings', settings);
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('settings', settings);
  rebuildTrayMenu();
}

// ---------------------------------------------------------------- overlays
let overlays = [];

function createOverlays() {
  overlays.forEach((w) => !w.isDestroyed() && w.destroy());
  overlays = screen.getAllDisplays().map((d) => {
    const { x, y, width, height } = d.bounds;
    const win = new BrowserWindow({
      x, y, width, height,
      transparent: true, frame: false, resizable: false, movable: false,
      alwaysOnTop: true, skipTaskbar: true, focusable: false, hasShadow: false,
      fullscreenable: false, show: false, backgroundColor: '#00000000',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        backgroundThrottling: false
      }
    });
    win.setIgnoreMouseEvents(true);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true);
    win.loadFile(path.join(__dirname, 'overlay.html'));
    win.webContents.on('did-finish-load', () => {
      win.setBounds({ x, y, width, height });
      win.webContents.send('init', { bounds: d.bounds, settings });
      win.webContents.send('cursor', screen.getCursorScreenPoint());
      win.showInactive();
    });
    return win;
  });
}

function broadcast(channel, payload) {
  for (const w of overlays) if (!w.isDestroyed()) w.webContents.send(channel, payload);
}

// Posição global do cursor (~125 Hz)
let lastPt = { x: NaN, y: NaN };
function startCursorPolling() {
  setInterval(() => {
    const p = screen.getCursorScreenPoint();
    if (p.x !== lastPt.x || p.y !== lastPt.y) {
      lastPt = p;
      broadcast('cursor', p);
    }
  }, 8);
}

// Cliques globais (opcional: depende do módulo nativo uiohook-napi)
let hookAvailable = false;
let uIOhook = null;
function startMouseHook() {
  try {
    ({ uIOhook } = require('uiohook-napi'));
    const map = { 1: 'left', 2: 'right', 3: 'middle' };
    uIOhook.on('mousedown', (e) => {
      if (settings.enabled && settings.clickButton !== 'off' && map[e.button] === settings.clickButton) {
        broadcast('lash');
      }
    });
    uIOhook.start();
    hookAvailable = true;
  } catch (e) {
    console.warn('Clique global indisponível (uiohook-napi):', e.message);
  }
}

// ---------------------------------------------------------------- settings window
let settingsWin = null;
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 900, height: 760, minWidth: 720, minHeight: 560,
    title: 'Happy Whip — Configurações',
    icon: makeIcon(64),
    backgroundColor: '#14110f',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

// ---------------------------------------------------------------- tray
let tray = null;

// Ícone desenhado em código (sem arquivos de imagem): cabo + chicote em curva.
function makeIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 32;
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.01) {
    // curva em S saindo do cabo (canto inferior esquerdo)
    const x = 6 + t * 22;
    const y = 26 - t * 20 + Math.sin(t * Math.PI * 1.6) * 7;
    pts.push([x * s, y * s, t]);
  }
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let best = 1e9, bt = 0;
      for (const [x, y, t] of pts) {
        const d = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        if (d < best) { best = d; bt = t; }
      }
      const width = (bt < 0.22 ? 3.4 : 2.6 - bt * 1.8) * s;
      const a = Math.max(0, Math.min(1, width - best + 0.5));
      if (a <= 0) continue;
      const i = (py * size + px) * 4;
      const handle = bt < 0.22;
      const r = handle ? 60 : 200 - bt * 40, g = handle ? 34 : 130 - bt * 40, b = handle ? 18 : 60;
      buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = Math.round(a * 255); // BGRA
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: `Happy Whip — ${settings.crackCount} chicotadas`, enabled: false },
    { type: 'separator' },
    { label: settings.enabled ? 'Ativo (Ctrl+Alt+W)' : 'Desativado (Ctrl+Alt+W)', type: 'checkbox',
      checked: settings.enabled, click: () => updateSettings({ enabled: !settings.enabled }) },
    { label: 'Estalar agora (Ctrl+Alt+X)', click: () => broadcast('lash') },
    { type: 'separator' },
    { label: 'Tipo de chicote', submenu: CATALOG.WHIPS.map((w) => ({
      label: `${w.emoji}  ${w.name}`, type: 'radio', checked: settings.whip === w.id,
      click: () => updateSettings({ whip: w.id })
    })) },
    { label: 'Efeitos', submenu: CATALOG.EFFECTS.map((e) => ({
      label: `${e.emoji}  ${e.name}`, type: 'checkbox', checked: !!settings.effects[e.id],
      click: () => updateSettings({ effects: { [e.id]: !settings.effects[e.id] } })
    })) },
    { label: 'Som', submenu: CATALOG.SOUNDS.map((so) => ({
      label: so.name, type: 'radio', checked: settings.sound === so.id,
      click: () => updateSettings({ sound: so.id })
    })) },
    { type: 'separator' },
    { label: 'Configurações…', click: openSettings },
    { label: 'Iniciar com o Windows', type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }) },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(`Happy Whip — ${settings.crackCount} chicotadas`);
}

// ---------------------------------------------------------------- IPC
ipcMain.handle('get-settings', () => settings);
ipcMain.handle('set-settings', (_e, partial) => { updateSettings(partial || {}); return settings; });
ipcMain.handle('reset-settings', () => {
  const count = settings.crackCount;
  settings = clone(CATALOG.DEFAULTS);
  settings.crackCount = count;
  updateSettings({});
  return settings;
});
ipcMain.handle('get-autostart', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('set-autostart', (_e, v) => { app.setLoginItemSettings({ openAtLogin: !!v }); rebuildTrayMenu(); return !!v; });
ipcMain.handle('hook-available', () => hookAvailable);
ipcMain.on('test-crack', () => broadcast('lash'));

let trayRefreshTimer = null;
ipcMain.on('cracked', () => {
  settings.crackCount++;
  saveSettings();
  if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('count', settings.crackCount);
  clearTimeout(trayRefreshTimer);
  trayRefreshTimer = setTimeout(rebuildTrayMenu, 500);
});

// ---------------------------------------------------------------- autoteste (dev)
// HAPPY_WHIP_SELFTEST=<pasta>: move um cursor sintético, chicoteia e salva prints.
async function runSelfTest(outDir) {
  const win = overlays[0];
  const b = screen.getPrimaryDisplay().bounds;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let crackEvents = 0;
  ipcMain.removeAllListeners('cracked');
  ipcMain.on('cracked', () => crackEvents++);
  win.webContents.on('console-message', (_e, level, msg) => console.log('[overlay]', msg));
  await wait(1500);
  for (const w of CATALOG.WHIPS) {
    settings = { ...settings, whip: w.id, effects: { ...CATALOG.DEFAULTS.effects, emojis: true }, sound: 'off' };
    broadcast('settings', settings);
    const cx = b.x + 500, cy = b.y + 300;
    broadcast('cursor', { x: cx, y: cy });
    await wait(900);
    // movimento rápido para a direita (deve estalar pelo movimento)
    for (let i = 0; i < 12; i++) { broadcast('cursor', { x: cx + i * 30, y: cy - i * 4 }); await wait(8); }
    await wait(40);
    const img1 = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, `${w.id}-move.png`), img1.toPNG());
    await wait(700);
    broadcast('lash');
    await wait(60);
    const img2 = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, `${w.id}-lash.png`), img2.toPNG());
    await wait(500);
  }
  console.log('SELFTEST crack events:', crackEvents);
  app.exit(0);
}

// ---------------------------------------------------------------- app lifecycle
app.on('second-instance', openSettings);

app.whenReady().then(() => {
  app.setAppUserModelId('happy.whip');
  loadSettings();
  createOverlays();
  if (process.env.HAPPY_WHIP_SELFTEST) { runSelfTest(process.env.HAPPY_WHIP_SELFTEST); return; }
  startCursorPolling();
  startMouseHook();

  tray = new Tray(makeIcon(32));
  tray.on('click', openSettings);
  rebuildTrayMenu();

  globalShortcut.register('Control+Alt+W', () => updateSettings({ enabled: !settings.enabled }));
  globalShortcut.register('Control+Alt+X', () => broadcast('lash'));

  let rebuildTimer = null;
  const rebuild = () => { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(createOverlays, 400); };
  screen.on('display-added', rebuild);
  screen.on('display-removed', rebuild);
  screen.on('display-metrics-changed', rebuild);

  openSettings();
});

app.on('window-all-closed', () => { /* continua rodando na bandeja */ });

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  try { uIOhook && uIOhook.stop(); } catch { /* ignore */ }
  try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch { /* ignore */ }
});
