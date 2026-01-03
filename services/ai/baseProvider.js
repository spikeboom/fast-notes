// Classe base para garantir que futuros provedores (Grok, Claude, etc) sigam o mesmo padrão
class AIProvider {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  getModels() {
    throw new Error('Method not implemented');
  }

  async generate(messagesOrPrompt, modelId) {
    throw new Error('Method not implemented');
  }
}

module.exports = AIProvider;
