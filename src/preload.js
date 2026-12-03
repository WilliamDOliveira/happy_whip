const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('whip', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (partial) => ipcRenderer.invoke('set-settings', partial),
  resetSettings: () => ipcRenderer.invoke('reset-settings'),
  testCrack: () => ipcRenderer.send('test-crack'),
  cracked: () => ipcRenderer.send('cracked'),
  getAutoStart: () => ipcRenderer.invoke('get-autostart'),
  setAutoStart: (v) => ipcRenderer.invoke('set-autostart', v),
  hookAvailable: () => ipcRenderer.invoke('hook-available'),
  onInit: (cb) => ipcRenderer.on('init', (_e, d) => cb(d)),
  onSettings: (cb) => ipcRenderer.on('settings', (_e, d) => cb(d)),
  onCursor: (cb) => ipcRenderer.on('cursor', (_e, p) => cb(p)),
  onLash: (cb) => ipcRenderer.on('lash', () => cb()),
  onCount: (cb) => ipcRenderer.on('count', (_e, n) => cb(n))
});
