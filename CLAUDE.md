# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Contexto do Projeto

**ThreadFlow** é uma aplicação de chat visual com IA que permite exploração não-linear de conversas. Diferente de chats tradicionais, cada mensagem é um nodo em um canvas, permitindo criar "branches" (ramificações) a partir de qualquer resposta da IA para explorar diferentes caminhos de raciocínio.

**Conceito-chave:** A conversa é uma árvore, não uma lista. Você pode voltar a qualquer resposta e criar uma nova linha de pensamento, mantendo todos os branches visíveis lado a lado.

---

## Comandos Essenciais

```bash
# Desenvolvimento
npm run dev          # Inicia dev server (Vite)
npm run build        # Build de produção (TypeScript + Vite)
npm run lint         # ESLint
npm run preview      # Preview da build de produção
```

---

## Arquitetura de Alto Nível

### Stack Principal
- **React 19** + **TypeScript** + **Vite** (build tool)
- **React Flow (@xyflow/react)**: Canvas infinito com nodos e edges
- **Zustand**: State management (3 stores principais)
- **Dexie.js**: Wrapper do IndexedDB para persistência local
- **shadcn/ui + Tailwind CSS**: UI components e styling

### Estrutura do Estado (Zustand)

**1. `conversation-store.ts`** - Estado das conversas e mensagens
- `conversations`: array de todas conversas
- `currentConversationId`: conversa ativa
- `nodes`: array de MessageNodes da conversa atual
- `selectedNodeId`: nodo selecionado no canvas
- Actions: criar/deletar conversa, adicionar mensagem, selecionar nodo

**2. `ui-store.ts`** - Estado da UI
- `theme`: 'light' | 'dark'
- `sidebarOpen`: sidebar aberta/fechada
- Actions: toggle sidebar, trocar tema

**3. `settings-store.ts`** - Configurações do usuário
- `openaiKey`, `anthropicKey`: API keys do usuário (salvas localmente)
- `defaultModel`: modelo de IA padrão

### Modelo de Dados (IndexedDB via Dexie)

**Tabela `conversations`:**
```typescript
{
  id: string              // UUID
  title: string
  createdAt: Date
  updatedAt: Date
}
```

**Tabela `messages`:**
```typescript
{
  id: string              // UUID
  conversationId: string  // FK
  parentId: string | null // null = root node
  role: 'user' | 'assistant'
  content: string
  model?: string          // qual IA respondeu
  createdAt: Date
  position: { x: number; y: number }
}
```

**Estrutura de árvore:** Cada message aponta pro `parentId`. Root nodes têm `parentId = null`. Branches são criados quando múltiplas mensagens têm o mesmo `parentId`.

### Fluxo de Mensagens

1. **User input** → `Canvas.tsx` → `sendMessageFromNode()`
2. Cria MessageNode (role: 'user') no DB
3. Chama `buildChatHistory()` para montar histórico do branch atual
4. Envia pro AI provider (`/lib/ai/openai.ts` ou `/lib/ai/anthropic.ts`)
5. Cria MessageNode (role: 'assistant') com resposta
6. React Flow re-renderiza canvas com novos nodos

**Branching:** Usuário clica no botão "+" de um nodo assistant → abre `InlineInput` → nova mensagem user com aquele nodo como `parentId`

### Componentes Principais

**`Canvas.tsx`** (componente mais crítico)
- Wrapper do React Flow
- Gerencia estado local do canvas (nodes, edges, branchState)
- Converte MessageNodes (store) → Flow Nodes (React Flow)
- Lógica de envio de mensagens e branching
- Auto-layout button

**`MessageNode.tsx`**
- Custom node type do React Flow
- Renderiza mensagem user ou assistant
- Botão "+" para criar branch (só em assistant nodes)

**`Sidebar.tsx`**
- Lista de conversas
- CRUD: criar, selecionar, deletar conversa

**`MessageInput.tsx`**
- Input fixo no bottom da tela
- Envia mensagem continuando do último nodo ou nodo selecionado

**`InlineInput.tsx`**
- Input posicionado no canvas ao criar branch
- Aparece quando user clica "+" em nodo assistant

### Integrações de IA

**`/lib/ai/index.ts`** - Façade para AIs
- `buildChatHistory()`: constrói array de mensagens do root até target node (caminha pela árvore via parentId)
- `sendAIMessage()`: despacha pra OpenAI ou Anthropic conforme modelo

**Modelos suportados:**
- OpenAI: `gpt-4o`, `gpt-4-turbo`
- Anthropic: `claude-3-5-sonnet`, `claude-3-opus`

API keys são armazenadas localmente (IndexedDB) e gerenciadas pelo usuário.

### Auto-Layout (`/lib/layout.ts`)

Algoritmo de layout automático para organizar nodos na árvore:
- **DFS (Depth-First Search)** pra calcular posições
- Parents centralizados entre children
- Gaps configuráveis (horizontal: 150px, vertical: 50px)

---

## Padrões de Código

### Path Aliases
`@/*` → `./src/*` (configurado em vite.config.ts e tsconfig.json)

Sempre use imports absolutos:
```typescript
import { useConversationStore } from '@/store/conversation-store'
import { MessageNode } from '@/components/canvas/MessageNode'
```

### React Flow Node Types
Nodos customizados são registrados em `Canvas.tsx`:
```typescript
const nodeTypes = { message: MessageNode }
```

### Estado vs. Props
- **Canvas.tsx**: "single source of truth" pra lógica de mensagens
- Components recebem callbacks, não manipulam store diretamente (exceto stores próprios como ui-store)

### Dexie Patterns
Sempre use transações implícitas:
```typescript
await db.messages.add(newMessage)           // Adiciona
await db.messages.update(id, { position })  // Atualiza
await db.messages.where('conversationId').equals(id).toArray() // Query
```

---

## Keyboard Shortcuts

Definidos em `useKeyboardShortcuts.ts`:
- **Cmd/Ctrl + J**: Nova conversa
- **Cmd/Ctrl + /**: Toggle sidebar
- **Cmd/Ctrl + K**: Abrir busca (SearchModal)

Ao adicionar novos shortcuts, atualizar também `KeyboardShortcutsFooter.tsx`.

---

## Temas

Theme toggle gerenciado por `ui-store`. Classes Tailwind usam `dark:` prefix.

Troca de tema aplica classe `.dark` no `<html>`:
```typescript
document.documentElement.classList.toggle('dark', theme === 'dark')
```

---

## Debugging Tips

### Ver estrutura de mensagens no console:
```typescript
const nodes = useConversationStore((s) => s.nodes)
console.table(nodes.map(n => ({ id: n.id, parentId: n.parentId, role: n.role })))
```

### Ver estado do IndexedDB:
Abra DevTools → Application → IndexedDB → ThreadFlowDB

### Testar branching sem IA:
Comente chamada `sendAIMessage()` em `Canvas.tsx` e crie nodo assistant mock.

---

## Comunicação com o Usuário

Conforme instruções do CLAUDE.md na raiz:
- **Idioma:** Português (Brasil) para comunicação
- **Código:** SEMPRE em inglês (funções, variáveis, comentários, mensagens)
- **Estilo:** Conciso e direto
- Priorize significado sobre literalidade
- Se ambíguo, explique interpretação antes de responder

---

## Browser Automation

Use `agent-browser` para automação web:
```bash
agent-browser open <url>
agent-browser snapshot -i
agent-browser click @e1
agent-browser fill @e2 "texto"
```

---

## Tarefas Pendentes

Referência: `./docs/plans/2026-01-30-threadflow-implementation.md`

PRD completo: `./docs/plans/2026-01-30-threadflow-prd.md`
