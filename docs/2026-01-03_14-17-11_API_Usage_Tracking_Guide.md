# API Usage Tracking Guide - OpenAI & Grok (xAI)

**Documento gerado em:** 2026-01-03 14:17:11
**Objetivo:** Pesquisa sobre como rastrear uso, custos e billing das APIs OpenAI (GPT) e Grok (xAI)

---

## 📊 OpenAI API - Usage Tracking

### Dashboard Web

O OpenAI oferece um **Usage Dashboard** completo acessível em:
- **URL Principal:** https://platform.openai.com/account/usage
- **Scale Tier:** https://platform.openai.com/usage/scale-tier

#### Funcionalidades do Dashboard:
- **Visualizações:** Cost (custos) e Activity (atividade)
- **Período:** Mostra uso durante ciclos de billing mensais (atual e passados)
- **Granularidade:** Quebra por API keys, usuários, organizações (enterprise)
- **Tracking:** API keys criadas após 20 de dezembro de 2023 têm tracking automático

### Usage API (Acesso Programático)

OpenAI lançou uma **Usage API** que permite rastrear uso e custos programaticamente:

#### Endpoints Disponíveis:

**1. Completions Usage:**
```
GET https://api.openai.com/v1/organization/usage/completions
```

**2. Embeddings Usage:**
```
GET https://api.openai.com/v1/organization/usage/embeddings
```

**3. Costs Endpoint:**
- Fornece breakdown diário de gastos
- Reconcilia com a invoice de billing

#### Exemplo de Código (Node.js):

```javascript
const axios = require('axios');

async function getOpenAIUsage() {
  const OPENAI_ADMIN_KEY = 'YOUR_ADMIN_KEY'; // Necessita Admin Key

  const headers = {
    'Authorization': `Bearer ${OPENAI_ADMIN_KEY}`,
    'Content-Type': 'application/json'
  };

  const params = {
    start_time: Math.floor(Date.now() / 1000) - 86400 * 30, // Últimos 30 dias
    bucket_width: '1d' // Opções: 1m, 1h, 1d
  };

  let allData = [];
  let pageCursor = null;

  while (true) {
    if (pageCursor) {
      params.page = pageCursor;
    }

    const response = await axios.get(
      'https://api.openai.com/v1/organization/usage/completions',
      { headers, params }
    );

    if (response.status === 200) {
      allData = allData.concat(response.data.data || []);
      pageCursor = response.data.next_page;

      if (!pageCursor) break;
    } else {
      console.error(`Error: ${response.status}`);
      break;
    }
  }

  return allData;
}
```

#### Parâmetros da Query:

- **start_time:** Timestamp Unix (segundos) - início do período
- **end_time:** Timestamp Unix (segundos) - fim do período
- **bucket_width:** `1m`, `1h` ou `1d` (default: `1d`)
- **page:** Cursor para paginação

#### Agrupamento de Dados:

Você pode agrupar dados por:
- `project_id`
- `user_id`
- `api_key_id`
- `model`
- `batch`
- `service_tier`
- Combinações dos acima

### Controles de Billing

**Configurações disponíveis:**
1. **Usage Limits:** Definir limite de uso para parar requests automaticamente
2. **Email Notifications:** Configurar alertas por email quando atingir thresholds
3. **Billing Settings:** Acessar em https://platform.openai.com/account/billing

### Requisitos Importantes

⚠️ **Admin Key Necessária:**
Para usar os endpoints de Usage API, você precisa configurar uma **Admin Key** nas configurações da organização (não funciona com API keys regulares).

---

## 🚀 Grok (xAI) API - Usage Tracking

### xAI Console

A xAI oferece o **xAI Console** como hub centralizado:
- **URL:** https://console.x.ai
- **Funcionalidades:**
  - Criação e gerenciamento de API keys
  - Gerenciamento de equipes
  - **Usage Explorer** - Rastreamento de consumo
  - Comparação de modelos
  - Acesso à documentação

### Billing Dashboard

Acessível em: https://console.x.ai (seção Billing)

#### Recursos:
- **API Credits:** Visualizar créditos pré-pagos disponíveis
- **Monthly Invoices:** Ver faturas mensais
- **Usage Tracking:** Monitorar tokens cached vs. non-cached
- **Spending Limit:** Configurar limite de gastos

### Métodos de Billing

A xAI oferece **dois métodos** de pagamento:

#### 1. Prepaid Credits (Créditos Pré-pagos)
- Compra créditos antecipadamente
- Consumo deduzido dos créditos disponíveis
- Adicionar créditos em: console.x.ai → Billing → API Credits

#### 2. Monthly Invoiced Billing (Fatura Mensal)
- Gera invoice mensal baseada no consumo
- Ativado quando créditos pré-pagos acabam
- Cobrança no final de cada mês via método de pagamento padrão
- **Configuração de limite:** Default é $0 (para APIs continuarem, configure um valor)

### Management API (Acesso Programático)

A xAI oferece uma **Management API** para operações programáticas:

**Base URL:**
```
https://management-api.x.ai
```

#### Funcionalidades:
- Provisionar API keys
- Controle de acesso (ACLs)
- Operações de equipe (criar/listar/atualizar/deletar keys)
- **Monitoramento de billing:**
  - Saldo de créditos pré-pagos
  - Deduções de uso
  - Consumo em tempo real

#### Autenticação:

Você precisa de uma **Management Key** (diferente da API key normal) para usar esta API.

### Estrutura de Custos (2026)

**Tokens:**
- Custo por milhão de tokens: $0.20 a $3.00 (dependendo do modelo)
  - grok-code-fast-1: $0.20/M tokens
  - grok-3: $3.00/M tokens
  - Média mid-tier: ~$1.50-2.00/M tokens

**Server-Side Tools:**
- Web Search, X Search, Code Execution, Document Search: **$5 por 1.000 chamadas**

**Exemplo de Custo:**
- 10 milhões de tokens/mês com modelo mid-tier: ~$15-20

### Otimização de Custos

**Caching de Tokens:**
- xAI oferece cache de prompts repetidos
- Reduz custos em inputs repetitivos
- Monitorar cached vs. non-cached tokens no Usage Explorer

---

## 🔄 Comparação: OpenAI vs. Grok

| Aspecto | OpenAI | Grok (xAI) |
|---------|--------|------------|
| **Dashboard Web** | ✅ platform.openai.com/account/usage | ✅ console.x.ai |
| **API Programática** | ✅ Usage API + Costs endpoint | ✅ Management API |
| **Granularidade** | Por projeto, user, key, modelo | Por key, modelo, tool calls |
| **Billing Methods** | Invoice mensal | Prepaid Credits + Invoice |
| **Spending Limits** | ✅ Configurável | ✅ Configurável (default $0) |
| **Email Alerts** | ✅ Thresholds configuráveis | ⚠️ Não mencionado |
| **Paginação** | ✅ Cursor-based | ⚠️ Não documentado |
| **Admin Key** | ✅ Necessária para Usage API | ✅ Management Key necessária |

---

## 💡 Recomendações para Implementação

### Para OpenAI:
1. Criar Admin Key na organização
2. Usar **Costs endpoint** para reconciliar com billing
3. Implementar polling periódico (ex: diário)
4. Armazenar histórico localmente para analytics
5. Configurar usage limits e email alerts

### Para Grok:
1. Obter Management Key no console
2. Decidir método de billing (prepaid vs. invoice)
3. Configurar spending limit adequado
4. Monitorar cache efficiency para otimizar custos
5. Usar Management API para tracking programático

### Implementação Sugerida no Fast Notes:

**Arquivo:** `services/billing/usageTracker.js`

```javascript
class UsageTracker {
  constructor() {
    this.openaiAdminKey = process.env.OPENAI_ADMIN_KEY;
    this.grokManagementKey = process.env.GROK_MANAGEMENT_KEY;
  }

  async getOpenAIUsage(days = 30) {
    // Implementar chamada à Usage API
  }

  async getGrokUsage() {
    // Implementar chamada à Management API
  }

  async getTotalSpent() {
    const openai = await this.getOpenAIUsage();
    const grok = await this.getGrokUsage();

    return {
      openai: this.calculateCost(openai),
      grok: this.calculateCost(grok),
      total: /* soma */
    };
  }
}
```

**UI Sugerida:**
- Nova aba "Usage" no app
- Gráficos de uso por dia/semana/mês
- Breakdown por modelo
- Estimativa de custos
- Alertas quando próximo do limite

---

## 📚 Fontes e Referências

### OpenAI:
- [Usage API Reference](https://platform.openai.com/docs/api-reference/usage)
- [API Usage Dashboard Help](https://help.openai.com/en/articles/10478918-api-usage-dashboard)
- [How to use the Usage API - OpenAI Cookbook](https://cookbook.openai.com/examples/completions_usage_api)
- [Pricing](https://openai.com/api/pricing/)
- [OpenAI Developer Community - Usage Tracking](https://community.openai.com/t/introducing-the-usage-api-track-api-usage-and-costs-programmatically/1043058)

### Grok (xAI):
- [Models and Pricing](https://docs.x.ai/docs/models)
- [FAQ - xAI API Billing](https://docs.x.ai/docs/resources/faq-api/billing)
- [Manage Billing](https://docs.x.ai/docs/key-information/billing)
- [Management API](https://docs.x.ai/docs/management-api)
- [xAI Pricing Guide 2025](https://www.eesel.ai/blog/xai-pricing)
- [Grok API Pricing Calculator](https://costgoat.com/pricing/grok-api)

---

## ✅ Conclusão

**É POSSÍVEL** rastrear uso e custos em ambas APIs:

✅ **OpenAI:** Via dashboard web + Usage API programática
✅ **Grok:** Via xAI Console + Management API programática

Ambas oferecem:
- Tracking granular de uso
- Visualização de custos
- Configuração de limites
- Acesso programático via API

**Próximos Passos:**
1. Obter Admin Keys (OpenAI) e Management Key (Grok)
2. Implementar UsageTracker service
3. Criar UI de billing no Fast Notes
4. Configurar alertas de spending limits
