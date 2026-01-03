const OpenAI = require('openai');
const AIProvider = require('./baseProvider');

class OpenAIProvider extends AIProvider {
  constructor(apiKey) {
    super(apiKey);
    if (apiKey) {
      this.client = new OpenAI({ apiKey: apiKey });
    }
  }

  getModels() {
    return [
      {
        id: 'gpt-5.2',
        name: 'GPT-5.2',
        description: 'Modelo flagship mais avançado (2026)',
        costInput: 5.00,
        costOutput: 15.00
      },
      {
        id: 'gpt-5.1',
        name: 'GPT-5.1',
        description: 'Rápido e poderoso',
        costInput: 4.00,
        costOutput: 12.00
      },
      {
        id: 'gpt-5-mini',
        name: 'GPT-5 Mini',
        description: 'Versão eficiente do GPT-5',
        costInput: 1.00,
        costOutput: 3.00
      },
      {
        id: 'gpt-4.1',
        name: 'GPT-4.1',
        description: 'Melhorado com 1M tokens de contexto',
        costInput: 3.00,
        costOutput: 9.00
      },
      {
        id: 'gpt-4.1-mini',
        name: 'GPT-4.1 Mini',
        description: 'Versão eficiente do GPT-4.1',
        costInput: 0.80,
        costOutput: 2.40
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        description: 'Econômico e rápido (legacy)',
        costInput: 0.15,
        costOutput: 0.60
      }
    ];
  }

  async generate(messagesOrPrompt, modelId) {
    if (!this.client) {
      throw new Error('OpenAI API Key não configurada.');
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
      console.error('Erro na OpenAI:', error);
      throw error;
    }
  }
}

module.exports = OpenAIProvider;
