const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  readNote: (path) => ipcRenderer.invoke('read-note', path),
  saveNote: (data) => ipcRenderer.invoke('save-note', data),
  createNote: (data) => ipcRenderer.invoke('create-note', data),
  deleteNote: (path) => ipcRenderer.invoke('delete-note', path),
  getNotesRoot: () => ipcRenderer.invoke('get-notes-root')
});
