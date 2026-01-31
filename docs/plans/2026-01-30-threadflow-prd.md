# ThreadFlow - PRD

## Visão Geral

**Problema:** Chats com IA são lineares. Quando você quer explorar uma ideia diferente a partir de uma resposta anterior, precisa editar a mensagem e perde o contexto da conversa original. Não dá pra ver as diferentes "trilhas" de pensamento lado a lado.

**Solução:** Canvas visual onde cada mensagem é um nodo. A conversa flui da esquerda pra direita. A qualquer momento, você pode voltar a uma resposta da IA e criar um novo branch - uma nova linha de raciocínio que coexiste visualmente com as outras.

**Público:** Desenvolvedores, escritores, pesquisadores - pessoas que usam IA para explorar ideias e precisam comparar diferentes abordagens.

**Diferencial:** Visualização explícita da árvore de conversas + capacidade de comparar branches lado a lado.

---

## Stack Técnica

- **Frontend:** React + TypeScript + Vite
- **Canvas:** React Flow (xyflow)
- **UI:** shadcn/ui + Tailwind CSS
- **State:** Zustand
- **Storage:** IndexedDB (Dexie.js)

---

## Estrutura de Dados

```typescript
interface Conversation {
  id: string
  title: string
  createdAt: Date
  updatedAt: Date
  rootNodeId: string
}

interface Node {
  id: string
  conversationId: string
  parentId: string | null  // null = root
  role: 'user' | 'assistant'
  content: string
  model?: string  // qual IA respondeu
  createdAt: Date
  position: { x: number, y: number }
}
```

**Fluxo de dados:**
1. Usuário digita → cria Node (role: user) conectado ao nodo atual
2. Envia pra IA selecionada → cria Node (role: assistant) com resposta
3. Branching: usuário clica em nodo assistant antigo → cria novo Node user como filho dele

---

## Funcionalidades

### Core
- Canvas infinito com pan/zoom
- Criar conversa nova
- Enviar mensagem → receber resposta da IA
- Visualizar nodos conectados (user ↔ assistant)
- Criar branch clicando em nodo assistant anterior
- Persistir conversas no IndexedDB

### Integrações de IA
- OpenAI (GPT-4o, GPT-4-turbo)
- Anthropic (Claude 3.5 Sonnet, Claude 3 Opus)
- Selector de modelo na UI
- Usuário configura próprias API keys (salvas localmente)

### Gestão de conversas
- Lista de conversas (sidebar)
- Renomear/deletar conversa
- Exportar conversa (JSON)
- Importar conversa

### UX/Polish
- Tema claro/escuro
- Busca dentro da conversa (filtra nodos)
- Atalhos de teclado: Enter (enviar), Cmd+N (nova conversa), Cmd+K (busca), Cmd+/ (toggle sidebar)
- Auto-layout opcional (organiza nodos automaticamente)

---

## Interface

```
┌─────────────────────────────────────────────────────┐
│ [Logo]  [Busca Cmd+K]           [Modelo ▼] [Config] │
├────────┬────────────────────────────────────────────┤
│        │                                            │
│ Conv 1 │         CANVAS (React Flow)                │
│ Conv 2 │                                            │
│ Conv 3 │    [User] ──→ [AI] ──→ [User] ──→ [AI]    │
│        │                  ↘                         │
│ + Nova │                   [User] ──→ [AI]          │
│        │                                            │
├────────┴────────────────────────────────────────────┤
│ [Input de mensagem]                        [Enviar] │
└─────────────────────────────────────────────────────┘
```

### Componentes
- `<Canvas />` - wrapper do React Flow
- `<MessageNode />` - nodo customizado (user ou assistant)
- `<Sidebar />` - lista de conversas
- `<MessageInput />` - input fixo no bottom
- `<InlineInput />` - aparece ao criar branch
- `<ModelSelector />` - dropdown de modelos
- `<Settings />` - modal para API keys e preferências
- `<SearchModal />` - busca Cmd+K

### Interações do nodo
- Hover: mostra botão "+" para criar branch (só em nodos assistant)
- Click no "+": abre InlineInput abaixo do nodo
- Click no nodo: seleciona/destaca o branch inteiro

---

## Fases de Desenvolvimento

### Fase 1 - Fundação
- Setup projeto (Vite + React + TypeScript + Tailwind + shadcn)
- React Flow básico com nodos customizados
- Uma IA hardcoded (OpenAI)
- Fluxo linear: enviar → receber → renderizar
- Salvar no IndexedDB

### Fase 2 - Branching
- Criar branch de qualquer nodo assistant
- Contexto correto por branch (histórico até aquele ponto)
- Navegação visual entre branches

### Fase 3 - Multi-modelo
- Selector de modelo
- Integração Anthropic
- Config de API keys
- Salvar preferência por conversa ou global

### Fase 4 - Gestão
- Sidebar com lista de conversas
- CRUD conversas (criar, renomear, deletar)
- Exportar/importar JSON

### Fase 5 - Polish
- Tema claro/escuro
- Busca (Cmd+K)
- Atalhos de teclado
- Auto-layout
- Animações/transições

---

## Expansão Futura (pós-MVP)

- Sync na nuvem (multi-dispositivo)
- Compartilhar conversas
- Mais provedores de IA (Gemini, Mistral, local via Ollama)
