const OpenAI = require('openai');
const AIProvider = require('./baseProvider');

class GrokProvider extends AIProvider {
  constructor(apiKey) {
    super(apiKey);
    if (apiKey) {
      this.client = new OpenAI({ 
        apiKey: apiKey,
        baseURL: 'https://api.x.ai/v1'
      });
    }
  }

  getModels() {
    return [
      {
        id: 'grok-4-1-fast',
        name: 'Grok 4.1 Fast',
        description: 'Flagship com reasoning - 2M tokens (2026)',
        costInput: 5.00,
        costOutput: 15.00
      },
      {
        id: 'grok-4-1-fast-non-reasoning',
        name: 'Grok 4.1 Fast Non-Reasoning',
        description: 'Rápido sem reasoning - 2M tokens',
        costInput: 3.00,
        costOutput: 10.00
      },
      {
        id: 'grok-4-07-09',
        name: 'Grok 4',
        description: 'Estável - 256K tokens',
        costInput: 4.00,
        costOutput: 12.00
      },
      {
        id: 'grok-code-fast-1',
        name: 'Grok Code Fast',
        description: 'Otimizado para código - 256K tokens',
        costInput: 3.50,
        costOutput: 10.50
      },
      {
        id: 'grok-3-beta',
        name: 'Grok 3 Beta',
        description: 'Grok 3 via API - 131K tokens',
        costInput: 2.50,
        costOutput: 8.00
      },
      {
        id: 'grok-3-mini-beta',
        name: 'Grok 3 Mini Beta',
        description: 'Versão mini do Grok 3 - 131K tokens',
        costInput: 1.00,
        costOutput: 3.00
      },
      {
        id: 'grok-2-1212',
        name: 'Grok 2 (Legacy)',
        description: 'Modelo legacy de 2024',
        costInput: 2.00,
        costOutput: 10.00
      }
    ];
  }

  async generate(messagesOrPrompt, modelId) {
    if (!this.client) {
      throw new Error('Grok API Key não configurada. Adicione GROK_API_KEY no .env');
    }

    try {
      // Suporta tanto array de mensagens (chat) quanto string simples (notas)
      const messages = Array.isArray(messagesOrPrompt)
        ? messagesOrPrompt
        : [{ role: 'user', content: messagesOrPrompt }];

      const completion = await this.client.chat.completions.create({
        messages: messages,
        model: modelId,
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Erro na Grok API:', error);
      // Se for 404, sugere que o modelo pode ter mudado
      if (error.status === 404) {
          throw new Error(`Modelo ${modelId} não encontrado ou sem acesso. Verifique sua conta no x.ai`);
      }
      throw error;
    }
  }
}

module.exports = GrokProvider;