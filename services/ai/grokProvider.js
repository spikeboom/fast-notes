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
        id: 'grok-2-1212', 
        name: 'Grok 2 (Estável)', 
        description: 'Modelo Grok 2 padrão', 
        costInput: 2.00, 
        costOutput: 10.00 
      },
      { 
        id: 'grok-3', 
        name: 'Grok 3', 
        description: 'Modelo avançado de raciocínio', 
        costInput: 3.00, 
        costOutput: 15.00 
      },
      { 
        id: 'grok-4', 
        name: 'Grok 4', 
        description: 'O modelo mais recente e poderoso', 
        costInput: 5.00, 
        costOutput: 20.00 
      },
      { 
        id: 'grok-beta', 
        name: 'Grok Beta', 
        description: 'Modelo beta clássico', 
        costInput: 5.00, 
        costOutput: 15.00 
      }
    ];
  }

  async generate(prompt, modelId) {
    if (!this.client) {
      throw new Error('Grok API Key não configurada. Adicione GROK_API_KEY no .env');
    }

    try {
      const completion = await this.client.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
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