'use strict';
/*
 * HELP – main process
 * Teljesen szimulált élmény: az app csak egy saját, keret nélküli ablakot nyit.
 * Nem nyúl a rendszerhez, nem blokkolja a billentyűzetet, ESC / Cmd+Q mindig kilép.
 */
const { app, BrowserWindow, Menu, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

app.setName('HELP');
// A zene az indításkor azonnal elindulhasson (nincs szükség kattintásra).
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;

function quitNow() {
  try { if (win && !win.isDestroyed()) { win.setSimpleFullScreen(false); win.destroy(); } } catch (_) {}
  app.exit(0);
}

function createWindow() {
  const d = screen.getPrimaryDisplay();
  win = new BrowserWindow({
    x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
    show: false,
    frame: false,              // nincs ablakkeret, nincs piros/sárga/zöld gomb
    hasShadow: false,
    backgroundColor: '#000000',
    resizable: false,
    movable: false,
    minimizable: true,
    fullscreenable: true,
    title: 'HELP',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,   // a zene és az animáció ne akadjon, ha elveszti a fókuszt
      spellcheck: false
    }
  });

  win.once('ready-to-show', () => {
    // "Simple fullscreen": azonnal, Space-váltás animáció nélkül teljes képernyő, Dock + menüsor elrejtve.
    win.setSimpleFullScreen(true);
    win.show();
    win.focus();
  });

  // ESC: mindig kilép – a main folyamatban kezeljük, így akkor is működik, ha a megjelenítő lefagyna.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape') {
      event.preventDefault();
      quitNow();
    }
  });

  // Biztonsági háló: ha a megjelenítő összeomlik, kilépünk, nem maradunk fekete képernyőn.
  win.webContents.on('render-process-gone', quitNow);
  win.on('closed', () => { win = null; app.exit(0); });

  // Külső navigáció tiltása – az app teljesen zárt.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

function buildMenu() {
  // Láthatatlan (a teljes képernyőn nincs menüsor), de a Cmd+Q és Cmd+W gyorsbillentyűk működnek.
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'HELP', submenu: [{ label: 'Quit HELP', accelerator: 'Command+Q', click: quitNow }] }
  ]));
}

ipcMain.handle('help:audio', () => {
  const p = path.join(__dirname, '..', 'assets', 'music.mp3');
  return fs.readFileSync(p); // Buffer -> Uint8Array a rendererben
});
ipcMain.on('help:quit', quitNow);

app.whenReady().then(() => { buildMenu(); createWindow(); });
app.on('window-all-closed', quitNow);
app.on('before-quit', () => { try { win && win.setSimpleFullScreen(false); } catch (_) {} });
