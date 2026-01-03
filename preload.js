const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  readNote: (path) => ipcRenderer.invoke('read-note', path),
  saveNote: (data) => ipcRenderer.invoke('save-note', data),
  createNote: (data) => ipcRenderer.invoke('create-note', data),
  deleteNote: (path) => ipcRenderer.invoke('delete-note', path),
  getNotesRoot: () => ipcRenderer.invoke('get-notes-root'),
  
  // AI
  getAIModels: () => ipcRenderer.invoke('get-ai-models'),
  generateAINote: (data) => ipcRenderer.invoke('generate-ai-note', data),
  generateChatResponse: (data) => ipcRenderer.invoke('generate-chat-response', data),

  // Chat
  listChats: () => ipcRenderer.invoke('list-chats'),
  readChat: (id) => ipcRenderer.invoke('read-chat', id),
  saveChat: (data) => ipcRenderer.invoke('save-chat', data),
  deleteChat: (id) => ipcRenderer.invoke('delete-chat', id),

  // Billing / Usage
  getUsageSummary: (data) => ipcRenderer.invoke('get-usage-summary', data)
});
