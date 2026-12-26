// The few things the game may ask of the desktop.
const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  save: (k, s) => r.send('save', k, s), load: k => r.sendSync('load', k), log: s => r.send('log', s), quit: () => r.send('quit'),
  full: on => r.send('full', on), isFull: () => r.sendSync('isfull'), onFull: f => r.on('full', (e, v) => f(v)), folder: () => r.send('folder'), awake: on => r.send('awake', !!on)
});
