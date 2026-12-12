const { app, BrowserWindow, ipcMain, Menu, Tray, screen, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { getSpriteSize } = require('./src/sprites');
const { createTrayPngBuffer } = require('./src/trayIcon');

const WIN_W = 260;
const WIN_H = 260;
const GROUND_PADDING = 6;
const TOP_PADDING = 10;

const DEFAULT_CONFIG = {
  petId: 'bunny',
  paletteId: 'classic',
  accessoryId: 'none',
  pixelScale: 4,
  cornerAnchor: 'top-right',
  autoWalkEnabled: true,
  gravityEnabled: false,
  chatterEnabled: true,
  soundEnabled: true,
  alwaysOnTop: true,
  openAtLogin: true,
  customName: '',
  x: null,
  y: null,
};

let buddyWin = null;
let customizerWin = null;
let tray = null;
let config = { ...DEFAULT_CONFIG };
let isQuitting = false;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'pixel-buddy-config.json');
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    const parsed = JSON.parse(raw);
    config = { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    config = { ...DEFAULT_CONFIG };
  }
}

function saveConfigToDisk() {
  try {
    fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2), 'utf8');
  } catch {
    // Ignore disk errors if userData is not writable
  }
}

function applyLoginItemSetting(enabled) {
  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: !!enabled });
    } else {
      app.setLoginItemSettings({
        openAtLogin: !!enabled,
        path: process.execPath,
        args: [path.resolve(__dirname)],
      });
    }
  } catch {
    // Ignore if Windows policy restricts startup entries
  }
}

function getEffectiveSpritePx() {
  const gridSize = getSpriteSize(config.petId);
  const scale = config.pixelScale || (gridSize >= 24 ? 4 : 5);
  return gridSize * scale;
}

function getCornerPosition(corner = config.cornerAnchor || 'top-right', display = null) {
  const targetDisplay = display || screen.getPrimaryDisplay();
  const wa = targetDisplay.workArea;
  const spritePx = getEffectiveSpritePx();
  const sideInset = Math.round((WIN_W - spritePx) / 2);

  if (corner === 'top-left') {
    return {
      x: wa.x - sideInset + 14,
      y: wa.y + 4,
    };
  }
  if (corner === 'bottom-right') {
    return {
      x: wa.x + wa.width - WIN_W + sideInset - 14,
      y: wa.y + wa.height - WIN_H + GROUND_PADDING,
    };
  }
  // Default: top-right corner
  return {
    x: wa.x + wa.width - WIN_W + sideInset - 14,
    y: wa.y + 4,
  };
}

function getBoundsInfoForWindow(win) {
  if (!win || win.isDestroyed()) return null;
  const b = win.getBounds();
  const display = screen.getDisplayNearestPoint({
    x: b.x + Math.round(b.width / 2),
    y: b.y + Math.round(b.height / 2),
  });
  const wa = display.workArea;
  const spritePx = getEffectiveSpritePx();
  const sideInset = Math.round((WIN_W - spritePx) / 2);
  const fullMinX = wa.x - sideInset + 10;
  const fullMaxX = wa.x + wa.width - WIN_W + sideInset - 10;

  let minX = fullMinX;
  let maxX = fullMaxX;

  if (config.cornerAnchor === 'top-right') {
    minX = Math.max(fullMinX, fullMaxX - 180);
  } else if (config.cornerAnchor === 'top-left') {
    maxX = Math.min(fullMaxX, fullMinX + 180);
  }

  return {
    currentX: b.x,
    currentY: b.y,
    minX,
    maxX,
    minY: wa.y,
    groundY: wa.y + wa.height - WIN_H + GROUND_PADDING,
    topY: wa.y + 4,
    workArea: wa,
  };
}

function getInitialPosition() {
  if (typeof config.x === 'number' && typeof config.y === 'number') {
    const display = screen.getDisplayNearestPoint({ x: config.x + WIN_W / 2, y: config.y + WIN_H / 2 });
    const wa = display.workArea;
    const clampedX = Math.max(wa.x - 80, Math.min(wa.x + wa.width - WIN_W + 80, config.x));
    const clampedY = Math.max(wa.y, Math.min(wa.y + wa.height - WIN_H + GROUND_PADDING, config.y));
    return { x: Math.round(clampedX), y: Math.round(clampedY) };
  }
  return getCornerPosition(config.cornerAnchor || 'top-right');
}

function broadcastConfig() {
  if (buddyWin && !buddyWin.isDestroyed()) {
    buddyWin.webContents.send('config-updated', config);
  }
  if (customizerWin && !customizerWin.isDestroyed()) {
    customizerWin.webContents.send('config-updated', config);
  }
  rebuildTrayMenu();
}

function updateConfig(partial) {
  config = { ...config, ...partial };
  saveConfigToDisk();
  if (buddyWin && !buddyWin.isDestroyed() && Object.prototype.hasOwnProperty.call(partial, 'alwaysOnTop')) {
    buddyWin.setAlwaysOnTop(!!config.alwaysOnTop, 'screen-saver');
  }
  if (Object.prototype.hasOwnProperty.call(partial, 'openAtLogin')) {
    applyLoginItemSetting(config.openAtLogin);
  }
  broadcastConfig();
  return config;
}

function sendBuddyCommand(cmd) {
  if (buddyWin && !buddyWin.isDestroyed()) {
    buddyWin.webContents.send('buddy-command', cmd);
  }
}

function snapBuddyToCorner(corner = config.cornerAnchor || 'top-right') {
  const gravityEnabled = corner === 'bottom-right';
  updateConfig({ cornerAnchor: corner, gravityEnabled });
  if (!buddyWin || buddyWin.isDestroyed()) return;
  const pos = getCornerPosition(corner);
  buddyWin.setBounds({ x: Math.round(pos.x), y: Math.round(pos.y), width: WIN_W, height: WIN_H });
  config.x = Math.round(pos.x);
  config.y = Math.round(pos.y);
  saveConfigToDisk();
  sendBuddyCommand({ type: 'landed' });
}

function resetBuddyToGround() {
  if (!buddyWin || buddyWin.isDestroyed()) return;
  const info = getBoundsInfoForWindow(buddyWin);
  if (!info) return;
  const targetY = (config.cornerAnchor || 'top-right').startsWith('top-') ? info.topY : info.groundY;
  const nextX = Math.max(info.minX, Math.min(info.maxX, info.currentX));
  buddyWin.setBounds({ x: Math.round(nextX), y: Math.round(targetY), width: WIN_W, height: WIN_H });
  config.x = Math.round(nextX);
  config.y = Math.round(targetY);
  saveConfigToDisk();
  sendBuddyCommand({ type: 'landed' });
}

function createDesktopShortcut() {
  return new Promise((resolve) => {
    const desktopDir = app.getPath('desktop');
    const shortcutPath = path.join(desktopDir, 'Pixel Bunny.lnk');
    const targetPath = path.resolve(__dirname, 'Launch-Pixel-Buddy.vbs');
    const workDir = path.resolve(__dirname);
    const script = [
      '$ws = New-Object -ComObject WScript.Shell;',
      `$s = $ws.CreateShortcut('${shortcutPath.replace(/'/g, "''")}');`,
      `$s.TargetPath = '${targetPath.replace(/'/g, "''")}';`,
      `$s.WorkingDirectory = '${workDir.replace(/'/g, "''")}';`,
      "$s.Description = 'Launch Pixel Buddy on Desktop';",
      '$s.Save();',
    ].join(' ');

    execFile('powershell.exe', ['-NoProfile', '-Command', script], (err) => {
      if (err) {
        resolve({ ok: false, error: err.message });
      } else {
        resolve({ ok: true, path: shortcutPath });
      }
    });
  });
}

function buildContextMenu() {
  return Menu.buildFromTemplate([
    {
      label: 'Pet Buddy',
      click: () => sendBuddyCommand({ type: 'pet' }),
    },
    {
      label: 'Toggle Sleep',
      click: () => sendBuddyCommand({ type: 'toggle-sleep' }),
    },
    { type: 'separator' },
    {
      label: 'Switch Character',
      submenu: [
        {
          label: 'Pip (Carrot Bunny)',
          type: 'radio',
          checked: config.petId === 'bunny',
          click: () => updateConfig({ petId: 'bunny', paletteId: 'classic', pixelScale: 4 }),
        },
        {
          label: 'Mochi (Pixel Cat)',
          type: 'radio',
          checked: config.petId === 'cat',
          click: () => updateConfig({ petId: 'cat', paletteId: 'ginger', pixelScale: 5 }),
        },
        {
          label: 'Bloop (Pixel Slime)',
          type: 'radio',
          checked: config.petId === 'slime',
          click: () => updateConfig({ petId: 'slime', paletteId: 'aqua', pixelScale: 5 }),
        },
        {
          label: 'Bit (Pixel Bot)',
          type: 'radio',
          checked: config.petId === 'robot',
          click: () => updateConfig({ petId: 'robot', paletteId: 'retro', pixelScale: 5 }),
        },
      ],
    },
    {
      label: 'Corner Position',
      submenu: [
        {
          label: 'Top-Right Corner',
          type: 'radio',
          checked: config.cornerAnchor === 'top-right',
          click: () => snapBuddyToCorner('top-right'),
        },
        {
          label: 'Top-Left Corner',
          type: 'radio',
          checked: config.cornerAnchor === 'top-left',
          click: () => snapBuddyToCorner('top-left'),
        },
        {
          label: 'Bottom Taskbar',
          type: 'radio',
          checked: config.cornerAnchor === 'bottom-right',
          click: () => snapBuddyToCorner('bottom-right'),
        },
      ],
    },
    {
      label: 'Customize Buddy...',
      click: () => openCustomizerWindow(),
    },
    { type: 'separator' },
    {
      label: 'Sound Effects (SFX)',
      type: 'checkbox',
      checked: !!config.soundEnabled,
      click: (item) => updateConfig({ soundEnabled: item.checked }),
    },
    {
      label: 'Auto-Walk',
      type: 'checkbox',
      checked: !!config.autoWalkEnabled,
      click: (item) => updateConfig({ autoWalkEnabled: item.checked }),
    },
    {
      label: 'Speech Bubbles',
      type: 'checkbox',
      checked: !!config.chatterEnabled,
      click: (item) => updateConfig({ chatterEnabled: item.checked }),
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: !!config.alwaysOnTop,
      click: (item) => updateConfig({ alwaysOnTop: item.checked }),
    },
    {
      label: 'Start with Windows (Auto-Launch)',
      type: 'checkbox',
      checked: !!config.openAtLogin,
      click: (item) => updateConfig({ openAtLogin: item.checked }),
    },
    {
      label: 'Snap Back to Corner',
      click: () => snapBuddyToCorner(config.cornerAnchor || 'top-right'),
    },
    { type: 'separator' },
    {
      label: 'Quit Pixel Buddy',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function rebuildTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(buildContextMenu());
}

function createTray() {
  const icon = nativeImage.createFromBuffer(createTrayPngBuffer(config.petId));
  tray = new Tray(icon);
  tray.setToolTip('Pixel Buddy');
  rebuildTrayMenu();
  tray.on('double-click', () => openCustomizerWindow());
}

function createBuddyWindow() {
  const pos = getInitialPosition();

  buddyWin = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: pos.x,
    y: pos.y,
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: !!config.alwaysOnTop,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (config.alwaysOnTop) {
    buddyWin.setAlwaysOnTop(true, 'screen-saver');
  }

  buddyWin.setIgnoreMouseEvents(true, { forward: true });
  buddyWin.loadFile(path.join(__dirname, 'renderer', 'buddy.html'));

  buddyWin.on('moved', () => {
    if (!buddyWin || buddyWin.isDestroyed()) return;
    const b = buddyWin.getBounds();
    config.x = b.x;
    config.y = b.y;
  });

  buddyWin.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      buddyWin.hide();
    } else {
      saveConfigToDisk();
    }
  });
}

function openCustomizerWindow() {
  if (customizerWin && !customizerWin.isDestroyed()) {
    customizerWin.show();
    customizerWin.focus();
    return;
  }

  customizerWin = new BrowserWindow({
    width: 460,
    height: 670,
    resizable: false,
    title: 'Customize Pixel Buddy',
    autoHideMenuBar: true,
    backgroundColor: '#181825',
    icon: nativeImage.createFromBuffer(createTrayPngBuffer(config.petId)),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  customizerWin.loadFile(path.join(__dirname, 'renderer', 'customizer.html'));
  customizerWin.on('closed', () => {
    customizerWin = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (buddyWin && !buddyWin.isDestroyed()) {
      buddyWin.show();
    }
    openCustomizerWindow();
  });

  app.whenReady().then(() => {
    loadConfig();
    applyLoginItemSetting(config.openAtLogin);
    createBuddyWindow();
    createTray();

    ipcMain.handle('get-config', () => config);
    ipcMain.handle('save-config', (_event, partial) => updateConfig(partial));
    ipcMain.handle('get-bounds-info', () => getBoundsInfoForWindow(buddyWin));
    ipcMain.handle('create-desktop-shortcut', () => createDesktopShortcut());

    ipcMain.on('set-ignore-mouse', (_event, ignore) => {
      if (!buddyWin || buddyWin.isDestroyed()) return;
      if (ignore) {
        buddyWin.setIgnoreMouseEvents(true, { forward: true });
      } else {
        buddyWin.setIgnoreMouseEvents(false);
      }
    });

    ipcMain.on('move-window', (_event, { x, y }) => {
      if (!buddyWin || buddyWin.isDestroyed()) return;
      buddyWin.setBounds({
        x: Math.round(x),
        y: Math.round(y),
        width: WIN_W,
        height: WIN_H,
      });
    });

    ipcMain.on('move-window-by', (_event, { dx, dy }) => {
      if (!buddyWin || buddyWin.isDestroyed()) return;
      const b = buddyWin.getBounds();
      buddyWin.setBounds({
        x: Math.round(b.x + dx),
        y: Math.round(b.y + dy),
        width: WIN_W,
        height: WIN_H,
      });
    });

    ipcMain.on('open-customizer', () => openCustomizerWindow());
    ipcMain.on('show-context-menu', () => {
      if (!buddyWin || buddyWin.isDestroyed()) return;
      buildContextMenu().popup({ window: buddyWin });
    });
    ipcMain.on('snap-to-corner', (_event, corner) => snapBuddyToCorner(corner));
    ipcMain.on('reset-to-ground', () => resetBuddyToGround());
    ipcMain.on('quit-app', () => {
      isQuitting = true;
      app.quit();
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    saveConfigToDisk();
  });

  app.on('window-all-closed', (e) => {
    if (!isQuitting) {
      e.preventDefault();
    }
  });
}
