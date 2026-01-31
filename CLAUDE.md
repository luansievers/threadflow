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
- **Zustand**: State management (4 stores principais)
- **Dexie.js**: Wrapper do IndexedDB para persistência local
- **shadcn/ui + Tailwind CSS**: UI components e styling
- **@dnd-kit**: Drag-and-drop (reordenação de tags)

### Estrutura do Estado (Zustand)

**1. `conversation-store.ts`** - Estado das conversas e mensagens
- `conversations`: array de todas conversas
- `currentConversationId`: conversa ativa
- `nodes`: array de MessageNodes da conversa atual
- `selectedNodeId`: nodo selecionado no canvas
- Actions: criar/deletar conversa, adicionar mensagem, selecionar nodo, **applyTag/removeTag**

**2. `tag-store.ts`** - Sistema de tags (Annotations & Highlights)
- `tags`: array de todas tags (default + custom)
- Actions: loadTags, createTag, updateTag, deleteTag, reorderTags
- Tags default: Promising, Dead end, Needs review, Approved

**3. `ui-store.ts`** - Estado da UI
- `theme`: 'light' | 'dark'
- `sidebarOpen`: sidebar aberta/fechada

**4. `settings-store.ts`** - Configurações do usuário
- `openaiKey`, `anthropicKey`: API keys do usuário (salvas localmente)
- `defaultModel`: modelo de IA padrão

### Modelo de Dados (IndexedDB via Dexie)

**Schema Version 2** (atual)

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
  tagId?: string | null   // FK to tags (v2)
  createdAt: Date
  position: { x: number; y: number }
}
```

**Tabela `tags`:** (adicionada v2)
```typescript
{
  id: string              // UUID
  name: string            // "Promising", "Architecture", etc
  color: string           // hex color "#10b981"
  isDefault: boolean      // true for 4 predefined tags
  createdAt: Date
}
```

**Estrutura de árvore:** Cada message aponta pro `parentId`. Root nodes têm `parentId = null`. Branches são criados quando múltiplas mensagens têm o mesmo `parentId`.

### Sistema de Tags (Feature Principal)

**Conceito:** Tags permitem organizar visualmente nodos no canvas com badges coloridas e borders.

**Características:**
- **4 tags default** (não deletáveis): Promising, Dead end, Needs review, Approved
- **Custom tags ilimitadas**: criadas pelo usuário com color picker
- **Badge + border colorida** (2px) no nodo
- **Herança opcional**: aplicar tag ao nodo + todos descendentes (recursivo)
- **Cascade animation**: pulse amarelo (800ms) ao aplicar com herança
- **Auto text color**: white/black baseado em contraste WCAG AA (4.5:1)
- **Smart merge** no import/export: reusa tags existentes por name+color

**Keyboard shortcut:** `T` (abre TagPicker quando nodo selecionado)

**Componentes-chave:**
- `TagPicker.tsx`: dropdown com lista de tags + checkbox "Apply to descendants"
- `CreateTagDialog.tsx`: modal com color picker (16 presets + hex custom) + validações
- `MessageNode.tsx`: renderiza badge + border colorida
- `SettingsModal.tsx > Tags tab`: CRUD de tags + drag-to-reorder (@dnd-kit)

**Utilities:**
- `color-utils.ts`: getContrastRatio, getTextColorForBackground, findSimilarColor
- `seed-tags.ts`: seeding das 4 tags default (com guards contra duplicação)

### Fluxo de Mensagens

1. **User input** → `Canvas.tsx` → `sendMessageFromNode()`
2. Cria MessageNode (role: 'user') no DB
3. Chama `buildChatHistory()` para montar histórico do branch atual
4. Envia pro AI provider (`/lib/ai/openai.ts` ou `/lib/ai/anthropic.ts`)
5. Cria MessageNode (role: 'assistant') com resposta
6. React Flow re-renderiza canvas com novos nodos
7. Auto-layout aplica DFS para reorganizar posições

**Branching:** Usuário clica no botão "+" de um nodo assistant → abre inline input → nova mensagem user com aquele nodo como `parentId`

### Componentes Principais

**`Canvas.tsx`** (componente mais crítico)
- Wrapper do React Flow
- Gerencia estado local do canvas (nodes, edges, branchState, highlightedNodeIds)
- Converte MessageNodes (store) → Flow Nodes (React Flow)
- Lógica de envio de mensagens e branching
- **Lógica de tags**: handleTagClick, handleRemoveTag, handleSelectTag
- useAlertDialog para confirmações (não usar alert/confirm nativos)

**`MessageNode.tsx`**
- Custom node type do React Flow
- Renderiza mensagem user ou assistant
- **Badge colorido** no top-right (se tagId presente)
- **Border 2px** com cor da tag
- **Highlight animation** quando isHighlighted=true
- Botão "+" para criar branch (só em assistant nodes)

**`Sidebar.tsx`**
- Lista de conversas
- CRUD: criar, selecionar, deletar conversa

**`MessageInput.tsx`**
- Input fixo no bottom da tela
- Envia mensagem continuando do último nodo ou nodo selecionado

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

### Import/Export (`/lib/export.ts`)

**Export format version 2:**
```typescript
{
  version: 2,
  exportedAt: string,
  tags: Tag[],                    // Apenas tags usadas
  conversations: [{
    conversation: Conversation,
    messages: MessageNode[]
  }]
}
```

**Import:** Smart merge de tags (reusa por name+color), backward compatible com v1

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
- Components recebem callbacks, não manipulam store diretamente (exceto stores próprios como ui-store, tag-store)

### Dexie Patterns
Sempre use transações implícitas:
```typescript
await db.messages.add(newMessage)           // Adiciona
await db.messages.update(id, { position })  // Atualiza
await db.messages.where('conversationId').equals(id).toArray() // Query
```

**⚠️ Boolean queries:** Dexie não suporta `.equals(boolean)` em indexes. Use `.toArray()` + `.filter()`:
```typescript
// ❌ ERRADO
const tags = await db.tags.where('isDefault').equals(true).toArray()

// ✅ CORRETO
const allTags = await db.tags.toArray()
const defaultTags = allTags.filter(t => t.isDefault)
```

### AlertDialog Pattern

**Nunca use `alert()` ou `confirm()` nativos.** Sempre use `useAlertDialog` hook:

```typescript
import { useAlertDialog } from '@/hooks/useAlertDialog'

const { alert, confirm } = useAlertDialog()

// Alert simples
alert('Title', 'Description')

// Confirmação com 2 ações
confirm(
  'Title',
  'Description',
  onConfirm,              // Primary action (botão direito)
  'Confirm Text',
  'Cancel Text',
  onCancel                // Secondary action (botão esquerdo) - opcional
)
```

Provider já está em `App.tsx` (`<AlertDialogProvider />`).

### Color Utilities

Para trabalhar com cores de tags, use `color-utils.ts`:

```typescript
import {
  getContrastRatio,           // WCAG contrast ratio entre 2 cores
  getTextColorForBackground,  // Retorna '#ffffff' ou '#000000'
  meetsWCAGAA,                // Check se ≥4.5:1
  findSimilarColor            // Detecta conflitos (<50 distance)
} from '@/lib/color-utils'

// Auto-determinar cor de texto
const textColor = getTextColorForBackground('#3b82f6') // → '#ffffff'

// Validar contraste
if (!meetsWCAGAA(bgColor, textColor)) {
  console.warn('Low contrast!')
}

// Detectar cores similares
const similarTag = findSimilarColor('#10b982', existingTags)
if (similarTag) alert(`Similar to ${similarTag}`)
```

### React StrictMode Guards

App usa StrictMode em dev (double render). Para inicializações únicas:

```typescript
const initialized = useRef(false)

useEffect(() => {
  if (initialized.current) return
  initialized.current = true

  // ... initialization
}, [])  // Empty array
```

**seedDefaultTags** tem mutex interno (não precisa guard externo).

---

## Keyboard Shortcuts

Definidos em `useKeyboardShortcuts.ts` + canvas local:
- **Cmd/Ctrl + J**: Nova conversa
- **Cmd/Ctrl + /**: Toggle sidebar
- **Cmd/Ctrl + K**: Abrir busca (SearchModal)
- **T**: Abrir TagPicker (quando nodo selecionado)

Ao adicionar novos shortcuts, atualizar também `KeyboardShortcutsFooter.tsx`.

---

## Temas

Theme toggle gerenciado por `ui-store`. Classes Tailwind usam `dark:` prefix.

Troca de tema aplica classe `.dark` no `<html>`:
```typescript
document.documentElement.classList.toggle('dark', theme === 'dark')
```

**Tags são theme-aware:** Text color ajusta automaticamente (white/black) baseado em luminance.

---

## Debugging Tips

### Ver estrutura de mensagens no console:
```typescript
const nodes = useConversationStore((s) => s.nodes)
console.table(nodes.map(n => ({ id: n.id, parentId: n.parentId, role: n.role, tagId: n.tagId })))
```

### Ver estado do IndexedDB:
Abra DevTools → Application → IndexedDB → ThreadFlowDB

### Limpar database (para testes):
```javascript
// DevTools console
indexedDB.deleteDatabase('ThreadFlowDB')
location.reload()
```

Ver também: `CLEAR_DB.md` (guia completo)

### Ver tags carregadas:
```typescript
const { tags } = useTagStore()
console.table(tags)
```

### Testar branching sem IA:
Comente chamada `sendAIMessage()` em `Canvas.tsx` e crie nodo assistant mock.

---

## Documentação Adicional

- **`docs/plans/2026-01-31-annotations-highlights-design.md`**: Design completo do sistema de tags
- **`docs/TESTING.md`**: Checklist de testes do sistema de tags
- **`CLEAR_DB.md`**: Como limpar IndexedDB e testar duplicações

---

## Comunicação com o Usuário

Conforme instruções do CLAUDE.md global:
- **Idioma:** Português (Brasil) para comunicação
- **Código:** SEMPRE em inglês (funções, variáveis, comentários, mensagens)
- **Estilo:** Conciso e direto
