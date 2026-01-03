const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs/promises');
require('dotenv').config(); // Carrega variáveis de ambiente
const aiManager = require('./services/ai/aiManager');
const ChatHandlers = require('./ipc/chatHandlers');
const { getUsageSummary } = require('./services/billing/usageService');

// Em CommonJS, __dirname já existe globalmente
const NOTES_ROOT = path.join(app.getPath('userData'), 'my-fast-notes');
const chatHandlers = new ChatHandlers(NOTES_ROOT);

async function ensureRoot() {
  try {
    await fs.access(NOTES_ROOT);
  } catch {
    await fs.mkdir(NOTES_ROOT, { recursive: true });
    await fs.writeFile(path.join(NOTES_ROOT, 'content.txt'), 'Bem-vindo ao seu Mural de Notas! Clique em uma nota abaixo ou comece a escrever aqui.');
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Em desenvolvimento, carrega o servidor do Vite
  // Nota: Precisamos esperar o Vite subir, mas para simplificar vamos assumir que o usuário roda 'npm run dev' separado ou usamos uma espera simples se falhar.
  // Para este setup simples, vamos carregar direto.
  if (!app.isPackaged) {
    win.loadURL('http://localhost:3000');
    // Abre o DevTools apenas se quiser debug
    // win.webContents.openDevTools();
  } else {
    // Em produção
    win.loadFile(path.join(__dirname, 'dist/index.html'));
  }
}

app.whenReady().then(async () => {
  await ensureRoot();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// --- IPC HANDLERS ---

ipcMain.handle('get-notes-root', () => NOTES_ROOT);

ipcMain.handle('read-note', async (event, relativePath = '') => {
  const fullPath = path.join(NOTES_ROOT, relativePath);
  
  // Lê conteúdo do texto
  let content = '';
  try {
    content = await fs.readFile(path.join(fullPath, 'content.txt'), 'utf-8');
  } catch (e) {
    content = '';
  }

  // Lista sub-pastas (sub-notas)
  let entries = [];
  try {
      entries = await fs.readdir(fullPath, { withFileTypes: true });
  } catch (e) {
      // Se a pasta não existir (ex: foi apagada externamente), retorna vazio
      entries = [];
  }

  const subNotes = await Promise.all(
    entries
      .filter(dirent => dirent.isDirectory())
      .map(async dirent => {
        const subNotePath = path.join(fullPath, dirent.name);
        let subContent = '';
        try {
          // Pega uma prévia do conteúdo
          subContent = await fs.readFile(path.join(subNotePath, 'content.txt'), 'utf-8');
        } catch {}
        return {
          name: dirent.name,
          preview: subContent.slice(0, 100),
          path: path.join(relativePath, dirent.name)
        };
      })
  );

  return { content, subNotes, currentPath: relativePath };
});

ipcMain.handle('save-note', async (event, { relativePath, content }) => {
  const fullPath = path.join(NOTES_ROOT, relativePath);
  // Garante que a pasta existe antes de salvar o arquivo
  await fs.mkdir(fullPath, { recursive: true });
  await fs.writeFile(path.join(fullPath, 'content.txt'), content, 'utf-8');
  return { success: true };
});

ipcMain.handle('create-note', async (event, { parentPath, name }) => {
  // Sanitiza o nome para evitar caracteres inválidos no Windows
  const safeName = name.replace(/[<>:"/\\|?*]/g, '-').trim();
  if (!safeName) throw new Error("Nome inválido");

  const fullPath = path.join(NOTES_ROOT, parentPath, safeName);
  await fs.mkdir(fullPath, { recursive: true });
  await fs.writeFile(path.join(fullPath, 'content.txt'), '', 'utf-8');
  return { success: true, path: path.join(parentPath, safeName) };
});

ipcMain.handle('delete-note', async (event, relativePath) => {
  const fullPath = path.join(NOTES_ROOT, relativePath);
  await fs.rm(fullPath, { recursive: true, force: true });
  return { success: true };
});

// --- AI HANDLERS ---

ipcMain.handle('get-ai-models', () => {
  return aiManager.getAvailableModels();
});

ipcMain.handle('generate-ai-note', async (event, { parentPath, prompt, provider, modelId, onlyText = false }) => {
  try {
    // 1. Gera o conteúdo via IA
    const content = await aiManager.generate(provider, modelId, prompt);

    if (onlyText) return content;

    // 2. Cria um título baseado no prompt...
    // Remove caracteres inválidos E quebras de linha/controle
    const safePrompt = prompt.slice(0, 30).replace(/[\r\n\t]/g, ' ').replace(/[<>:"/\\|?*]/g, '').trim();
    const safeName = `AI - ${safePrompt || 'Nova Nota'}`;
    const fileName = `${safeName}-${Date.now()}`; // Timestamp para evitar colisão

    // 3. Salva como uma nova nota
    const fullPath = path.join(NOTES_ROOT, parentPath, fileName);
    await fs.mkdir(fullPath, { recursive: true });

    // Adiciona o prompt original no topo para contexto
    const fullContent = `> Prompt: ${prompt}\n\n${content}`;
    await fs.writeFile(path.join(fullPath, 'content.txt'), fullContent, 'utf-8');

    return { success: true, path: path.join(parentPath, fileName) };
  } catch (error) {
    console.error("Erro na geração de IA:", error);
    throw new Error(error.message);
  }
});

// Handler específico para chat com histórico de mensagens
ipcMain.handle('generate-chat-response', async (event, { messages, provider, modelId }) => {
  try {
    const content = await aiManager.generate(provider, modelId, messages);
    return content;
  } catch (error) {
    console.error("Erro na geração do chat:", error);
    throw new Error(error.message);
  }
});

ipcMain.handle('list-chats', () => chatHandlers.listChats());
ipcMain.handle('read-chat', (event, id) => chatHandlers.readChat(id));
ipcMain.handle('save-chat', (event, data) => chatHandlers.saveChat(data));
ipcMain.handle('delete-chat', (event, id) => chatHandlers.deleteChat(id));

// --- BILLING / USAGE ---
ipcMain.handle('get-usage-summary', async (event, { days, provider } = {}) => {
  return getUsageSummary({ days: days || 30, provider });
});
