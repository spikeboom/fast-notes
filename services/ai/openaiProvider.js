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
        id: 'gpt-4o', 
        name: 'GPT-4o', 
        description: 'Mais inteligente e rápido', 
        costInput: 2.50, 
        costOutput: 10.00 
      },
      { 
        id: 'gpt-4o-mini', 
        name: 'GPT-4o Mini', 
        description: 'Rápido e econômico', 
        costInput: 0.15, 
        costOutput: 0.60 
      },
      { 
        id: 'gpt-3.5-turbo', 
        name: 'GPT-3.5 Turbo', 
        description: 'Modelo clássico', 
        costInput: 0.50, 
        costOutput: 1.50 
      }
    ];
  }

  async generate(prompt, modelId) {
    if (!this.client) {
      throw new Error('OpenAI API Key não configurada.');
    }

    try {
      const completion = await this.client.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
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
