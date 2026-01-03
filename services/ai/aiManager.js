const OpenAIProvider = require('./openaiProvider');
const GrokProvider = require('./grokProvider');

class AIManager {
  constructor() {
    this.providers = {};
    this.initializeProviders();
  }

  initializeProviders() {
    // Carrega a chave do ambiente (será carregado no main.js pelo dotenv)
    const openAIKey = process.env.OPENAI_API_KEY;
    this.providers['openai'] = new OpenAIProvider(openAIKey);
    
    const grokKey = process.env.GROK_API_KEY;
    this.providers['grok'] = new GrokProvider(grokKey);
  }

  // Permite recarregar chaves em tempo de execução se o usuário salvar no .env
  reloadKeys() {
    this.initializeProviders();
  }

  getAvailableModels() {
    let models = [];
    // Itera sobre todos os provedores e junta os modelos
    for (const [providerName, provider] of Object.entries(this.providers)) {
      const providerModels = provider.getModels().map(m => ({
        ...m,
        provider: providerName
      }));
      models = [...models, ...providerModels];
    }
    return models;
  }

  async generate(providerName, modelId, messagesOrPrompt) {
    const provider = this.providers[providerName];
    if (!provider) throw new Error(`Provedor ${providerName} não encontrado.`);

    return await provider.generate(messagesOrPrompt, modelId);
  }
}

module.exports = new AIManager();
