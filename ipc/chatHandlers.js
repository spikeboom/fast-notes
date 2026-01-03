const fs = require('fs/promises');
const path = require('path');

class ChatHandlers {
  constructor(notesRoot) {
    this.chatsDir = path.join(notesRoot, '_chats');
    this.ensureDir();
  }

  async ensureDir() {
    try {
      await fs.access(this.chatsDir);
    } catch {
      await fs.mkdir(this.chatsDir, { recursive: true });
    }
  }

  async listChats() {
    await this.ensureDir();
    try {
      const files = await fs.readdir(this.chatsDir);
      const chats = await Promise.all(
        files
          .filter(f => f.endsWith('.json'))
          .map(async file => {
            try {
              const content = await fs.readFile(path.join(this.chatsDir, file), 'utf-8');
              const data = JSON.parse(content);
              return {
                id: data.id,
                title: data.title,
                model: data.model,
                provider: data.provider,
                createdAt: data.createdAt,
                fileName: file
              };
            } catch (e) {
              return null;
            }
          })
      );
      return chats.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
    } catch (e) {
      console.error('Erro ao listar chats:', e);
      return [];
    }
  }

  async readChat(id) {
    // Procura o arquivo pelo ID (ou poderíamos usar o ID como nome do arquivo)
    const files = await fs.readdir(this.chatsDir);
    const file = files.find(f => f.includes(id));
    if (!file) throw new Error('Chat não encontrado');
    
    const content = await fs.readFile(path.join(this.chatsDir, file), 'utf-8');
    return JSON.parse(content);
  }

  async saveChat(chatData) {
    await this.ensureDir();
    const fileName = `chat-${chatData.id}.json`;
    const fullPath = path.join(this.chatsDir, fileName);
    await fs.writeFile(fullPath, JSON.stringify(chatData, null, 2), 'utf-8');
    return { success: true, id: chatData.id };
  }

  async deleteChat(id) {
    const fileName = `chat-${id}.json`;
    const fullPath = path.join(this.chatsDir, fileName);
    try {
      await fs.unlink(fullPath);
      return { success: true };
    } catch (e) {
      console.error('Erro ao deletar chat:', e);
      throw e;
    }
  }
}

module.exports = ChatHandlers;
