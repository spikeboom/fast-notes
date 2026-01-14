# Fast Notes

Uma aplicação desktop de notas rápidas e hierárquicas com integração de IA, construída com Electron, React e Vite.

## Sobre o Projeto

Fast Notes é uma ferramenta de produtividade que combina um sistema de notas hierárquico com capacidades de inteligência artificial. O app permite criar, organizar e expandir suas notas usando assistentes de IA como OpenAI (GPT) e Grok (xAI).

### Funcionalidades

- **Notas Hierárquicas**: Organize suas notas em estrutura de pastas aninhadas, navegando facilmente entre níveis
- **Editor com Markdown**: Suporte completo a Markdown com renderização em tempo real
- **Extração de Conteúdo**: Selecione texto e extraia para uma sub-nota (cortar ou copiar)
- **Geração com IA**: Crie novas notas usando prompts de IA com contexto opcional da nota atual
- **Chat com IA**: Interface de chat completa com histórico de conversas persistente
- **Múltiplos Provedores**: Suporte a OpenAI (GPT-4, GPT-3.5) e Grok (xAI)
- **Monitoramento de Uso**: Dashboard de billing para acompanhar gastos com as APIs de IA
- **Auto-save**: Salvamento automático com debounce

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, Framer Motion
- **Desktop**: Electron 26
- **Build**: Vite 4
- **Markdown**: react-markdown, remark-gfm
- **IA**: OpenAI SDK, xAI/Grok API

## Instalação

### Pré-requisitos

- Node.js 18+
- npm ou yarn

### Setup

1. Clone o repositório:
```bash
git clone https://github.com/spikeboom/fast-notes.git
cd fast-notes
```

2. Instale as dependências:
```bash
npm install
```

3. Configure as variáveis de ambiente criando um arquivo `.env` na raiz:
```env
# OpenAI
OPENAI_API_KEY=sua_chave_openai
OPENAI_ADMIN_KEY=sua_chave_admin_openai  # opcional, para billing
OPENAI_ORG_ID=sua_org_id                  # opcional

# Grok (xAI)
GROK_API_KEY=sua_chave_grok
GROK_MANAGEMENT_KEY=sua_chave_management  # opcional, para billing
GROK_TEAM_ID=seu_team_id                  # opcional, para billing
```

4. Execute em modo de desenvolvimento:
```bash
npm run dev
```

## Scripts Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Inicia Vite + Electron em modo desenvolvimento |
| `npm run dev:vite` | Inicia apenas o servidor Vite |
| `npm run dev:electron` | Inicia apenas o Electron |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |

## Estrutura do Projeto

```
fast-notes/
├── src/
│   ├── components/      # Componentes React reutilizáveis
│   │   └── Sidebar.jsx
│   ├── views/           # Views principais da aplicação
│   │   ├── NotesView.jsx    # Sistema de notas hierárquicas
│   │   ├── ChatView.jsx     # Interface de chat com IA
│   │   └── UsageView.jsx    # Dashboard de billing
│   ├── App.jsx          # Componente raiz
│   ├── main.jsx         # Entry point React
│   └── index.css        # Estilos globais (Tailwind)
├── services/
│   ├── ai/              # Provedores de IA
│   │   ├── aiManager.js
│   │   ├── baseProvider.js
│   │   ├── openaiProvider.js
│   │   └── grokProvider.js
│   └── billing/         # Serviços de billing
│       └── usageService.js
├── ipc/                 # Handlers IPC do Electron
├── main.js              # Entry point Electron
├── preload.js           # Preload script (context bridge)
└── vite.config.mjs      # Configuração Vite
```

## Como Usar

### Notas

1. **Criar nota**: Clique em "Nova Nota" ou no card vazio
2. **Navegar**: Use os breadcrumbs ou clique nas sub-notas
3. **Editar**: Alterne entre modo visualização e edição
4. **Extrair**: Selecione texto e escolha "Extrair" ou "Copiar" para criar sub-nota
5. **IA Magic**: Use o botão "AI Magic" para gerar conteúdo com IA

### Chat

1. Selecione o modelo desejado (OpenAI ou Grok)
2. Digite sua mensagem e envie
3. O histórico é salvo automaticamente
4. Edite mensagens anteriores para regenerar respostas

### Uso & Billing

Acompanhe seus gastos com as APIs de IA em tempo real no dashboard de uso.

## Armazenamento

As notas são salvas localmente em:
- **Windows**: `%APPDATA%/fast-notes/my-fast-notes/`
- **macOS**: `~/Library/Application Support/fast-notes/my-fast-notes/`
- **Linux**: `~/.config/fast-notes/my-fast-notes/`

## Licença

Este projeto é privado.
