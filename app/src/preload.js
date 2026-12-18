'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('HELP', {
  loadAudio: () => ipcRenderer.invoke('help:audio'),
  quit: () => ipcRenderer.send('help:quit')
});
