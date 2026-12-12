const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddyAPI', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (partial) => ipcRenderer.invoke('save-config', partial),
  getBoundsInfo: () => ipcRenderer.invoke('get-bounds-info'),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  moveWindow: (x, y) => ipcRenderer.send('move-window', { x, y }),
  moveWindowBy: (dx, dy) => ipcRenderer.send('move-window-by', { dx, dy }),
  openCustomizer: () => ipcRenderer.send('open-customizer'),
  showContextMenu: () => ipcRenderer.send('show-context-menu'),
  snapToCorner: (corner) => ipcRenderer.send('snap-to-corner', corner),
  resetToGround: () => ipcRenderer.send('reset-to-ground'),
  createDesktopShortcut: () => ipcRenderer.invoke('create-desktop-shortcut'),
  quitApp: () => ipcRenderer.send('quit-app'),
  onConfigUpdated: (callback) => {
    const handler = (_event, config) => callback(config);
    ipcRenderer.on('config-updated', handler);
    return () => ipcRenderer.removeListener('config-updated', handler);
  },
  onCommand: (callback) => {
    const handler = (_event, cmd) => callback(cmd);
    ipcRenderer.on('buddy-command', handler);
    return () => ipcRenderer.removeListener('buddy-command', handler);
  },
});
