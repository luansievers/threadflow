# ThreadFlow Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a visual chat interface where conversations with AI form a tree structure, allowing branching from any AI response.

**Architecture:** React app with React Flow for canvas, Zustand for state, Dexie for IndexedDB persistence. Custom nodes for messages, edges for connections. AI integrations via direct API calls.

**Tech Stack:** React 18, TypeScript, Vite, React Flow (@xyflow/react), Zustand, Dexie.js, shadcn/ui, Tailwind CSS

---

## Phase 1: Foundation

### Task 1.1: Project Setup

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tailwind.config.js`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `index.html`

**Step 1: Initialize Vite project**

```bash
npm create vite@latest . -- --template react-ts
```

**Step 2: Install dependencies**

```bash
npm install @xyflow/react zustand dexie tailwindcss postcss autoprefixer
npm install -D @types/node
```

**Step 3: Initialize Tailwind**

```bash
npx tailwindcss init -p
```

**Step 4: Configure tailwind.config.js**

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

**Step 5: Update src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 6: Run dev server to verify**

```bash
npm run dev
```

Expected: App running on localhost

**Step 7: Commit**

```bash
git add -A && git commit -m "chore: initialize vite project with react and tailwind"
```

---

### Task 1.2: Setup shadcn/ui

**Files:**
- Create: `components.json`
- Create: `src/lib/utils.ts`
- Modify: `tailwind.config.js`
- Modify: `tsconfig.json`

**Step 1: Initialize shadcn**

```bash
npx shadcn@latest init
```

Select: TypeScript, Default style, Slate base color, CSS variables, src/lib/utils.ts path

**Step 2: Add initial components**

```bash
npx shadcn@latest add button input dialog dropdown-menu command scroll-area
```

**Step 3: Verify imports work**

Update `src/App.tsx`:

```tsx
import { Button } from '@/components/ui/button'

function App() {
  return (
    <div className="p-4">
      <Button>Test</Button>
    </div>
  )
}

export default App
```

**Step 4: Run dev server**

```bash
npm run dev
```

Expected: Button renders correctly

**Step 5: Commit**

```bash
git add -A && git commit -m "chore: setup shadcn/ui with initial components"
```

---

### Task 1.3: Database Schema (Dexie)

**Files:**
- Create: `src/lib/db.ts`
- Create: `src/types/index.ts`

**Step 1: Create types file**

```typescript
// src/types/index.ts

export interface Conversation {
  id: string
  title: string
  createdAt: Date
  updatedAt: Date
}

export interface MessageNode {
  id: string
  conversationId: string
  parentId: string | null
  role: 'user' | 'assistant'
  content: string
  model?: string
  createdAt: Date
  position: { x: number; y: number }
}

export type AIModel = 'gpt-4o' | 'gpt-4-turbo' | 'claude-3-5-sonnet' | 'claude-3-opus'

export interface Settings {
  id: string
  openaiKey?: string
  anthropicKey?: string
  defaultModel: AIModel
  theme: 'light' | 'dark'
}
```

**Step 2: Create database file**

```typescript
// src/lib/db.ts

import Dexie, { type EntityTable } from 'dexie'
import type { Conversation, MessageNode, Settings } from '@/types'

const db = new Dexie('ThreadFlowDB') as Dexie & {
  conversations: EntityTable<Conversation, 'id'>
  messages: EntityTable<MessageNode, 'id'>
  settings: EntityTable<Settings, 'id'>
}

db.version(1).stores({
  conversations: 'id, createdAt, updatedAt',
  messages: 'id, conversationId, parentId, createdAt',
  settings: 'id',
})

export { db }
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add dexie database schema"
```

---

### Task 1.4: Zustand Store

**Files:**
- Create: `src/store/conversation-store.ts`
- Create: `src/store/ui-store.ts`

**Step 1: Create conversation store**

```typescript
// src/store/conversation-store.ts

import { create } from 'zustand'
import type { Conversation, MessageNode, AIModel } from '@/types'
import { db } from '@/lib/db'

interface ConversationState {
  conversations: Conversation[]
  currentConversationId: string | null
  nodes: MessageNode[]
  selectedNodeId: string | null
  selectedModel: AIModel
  isLoading: boolean

  // Actions
  loadConversations: () => Promise<void>
  createConversation: (title?: string) => Promise<string>
  selectConversation: (id: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>

  addMessage: (message: Omit<MessageNode, 'id' | 'createdAt'>) => Promise<MessageNode>
  selectNode: (id: string | null) => void
  setModel: (model: AIModel) => void
  setLoading: (loading: boolean) => void
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversations: [],
  currentConversationId: null,
  nodes: [],
  selectedNodeId: null,
  selectedModel: 'gpt-4o',
  isLoading: false,

  loadConversations: async () => {
    const conversations = await db.conversations.orderBy('updatedAt').reverse().toArray()
    set({ conversations })
  },

  createConversation: async (title = 'New Conversation') => {
    const id = crypto.randomUUID()
    const conversation: Conversation = {
      id,
      title,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    await db.conversations.add(conversation)
    set((state) => ({
      conversations: [conversation, ...state.conversations],
      currentConversationId: id,
      nodes: [],
      selectedNodeId: null,
    }))
    return id
  },

  selectConversation: async (id: string) => {
    const nodes = await db.messages.where('conversationId').equals(id).toArray()
    set({ currentConversationId: id, nodes, selectedNodeId: null })
  },

  deleteConversation: async (id: string) => {
    await db.conversations.delete(id)
    await db.messages.where('conversationId').equals(id).delete()
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== id),
      currentConversationId: state.currentConversationId === id ? null : state.currentConversationId,
      nodes: state.currentConversationId === id ? [] : state.nodes,
    }))
  },

  addMessage: async (message) => {
    const id = crypto.randomUUID()
    const newMessage: MessageNode = {
      ...message,
      id,
      createdAt: new Date(),
    }
    await db.messages.add(newMessage)

    // Update conversation timestamp
    await db.conversations.update(message.conversationId, {
      updatedAt: new Date(),
    })

    set((state) => ({
      nodes: [...state.nodes, newMessage],
      selectedNodeId: id,
    }))
    return newMessage
  },

  selectNode: (id) => set({ selectedNodeId: id }),
  setModel: (model) => set({ selectedModel: model }),
  setLoading: (loading) => set({ isLoading: loading }),
}))
```

**Step 2: Create UI store**

```typescript
// src/store/ui-store.ts

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIState {
  sidebarOpen: boolean
  theme: 'light' | 'dark'

  toggleSidebar: () => void
  setTheme: (theme: 'light' | 'dark') => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      theme: 'dark',

      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'threadflow-ui',
    }
  )
)
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add zustand stores for conversation and ui state"
```

---

### Task 1.5: Basic React Flow Canvas

**Files:**
- Create: `src/components/canvas/Canvas.tsx`
- Modify: `src/App.tsx`

**Step 1: Create Canvas component**

```tsx
// src/components/canvas/Canvas.tsx

import { useCallback } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'default',
    position: { x: 0, y: 0 },
    data: { label: 'Hello' },
  },
]

const initialEdges: Edge[] = []

export function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
```

**Step 2: Update App.tsx**

```tsx
// src/App.tsx

import { Canvas } from '@/components/canvas/Canvas'

function App() {
  return (
    <div className="h-screen w-screen bg-background">
      <Canvas />
    </div>
  )
}

export default App
```

**Step 3: Run dev server**

```bash
npm run dev
```

Expected: React Flow canvas with controls and minimap

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add basic react flow canvas"
```

---

### Task 1.6: Custom Message Node

**Files:**
- Create: `src/components/canvas/MessageNode.tsx`
- Modify: `src/components/canvas/Canvas.tsx`

**Step 1: Create MessageNode component**

```tsx
// src/components/canvas/MessageNode.tsx

import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'

export interface MessageNodeData {
  role: 'user' | 'assistant'
  content: string
  model?: string
}

export const MessageNode = memo(function MessageNode({
  data,
  selected,
}: NodeProps<{ data: MessageNodeData }>) {
  const isUser = data.role === 'user'

  return (
    <div
      className={cn(
        'max-w-[400px] rounded-lg border p-3 shadow-sm',
        isUser
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-green-500 bg-green-500/10',
        selected && 'ring-2 ring-primary'
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-muted-foreground"
      />

      <div className="mb-1 flex items-center gap-2">
        <span className={cn(
          'text-xs font-medium',
          isUser ? 'text-blue-500' : 'text-green-500'
        )}>
          {isUser ? 'You' : 'AI'}
        </span>
        {data.model && (
          <span className="text-xs text-muted-foreground">
            {data.model}
          </span>
        )}
      </div>

      <p className="whitespace-pre-wrap text-sm">{data.content}</p>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-muted-foreground"
      />
    </div>
  )
})
```

**Step 2: Update Canvas to use custom node**

```tsx
// src/components/canvas/Canvas.tsx

import { useCallback } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode, type MessageNodeData } from './MessageNode'

const nodeTypes = {
  message: MessageNode,
}

const initialNodes: Node<{ data: MessageNodeData }>[] = [
  {
    id: '1',
    type: 'message',
    position: { x: 0, y: 0 },
    data: { role: 'user', content: 'Hello, how are you?' },
  },
  {
    id: '2',
    type: 'message',
    position: { x: 500, y: 0 },
    data: { role: 'assistant', content: 'I am doing well, thank you!', model: 'gpt-4o' },
  },
]

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
]

export function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
```

**Step 3: Run dev server**

```bash
npm run dev
```

Expected: Custom styled message nodes with user/assistant differentiation

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add custom message node component"
```

---

### Task 1.7: Message Input Component

**Files:**
- Create: `src/components/chat/MessageInput.tsx`

**Step 1: Create MessageInput component**

```tsx
// src/components/chat/MessageInput.tsx

import { useState, useCallback, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SendHorizonal } from 'lucide-react'

interface MessageInputProps {
  onSend: (content: string) => void
  disabled?: boolean
  placeholder?: string
}

export function MessageInput({
  onSend,
  disabled = false,
  placeholder = 'Type a message...',
}: MessageInputProps) {
  const [value, setValue] = useState('')

  const handleSend = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }, [value, disabled, onSend])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  return (
    <div className="flex items-center gap-2 border-t bg-background p-4">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1"
      />
      <Button
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        size="icon"
      >
        <SendHorizonal className="h-4 w-4" />
      </Button>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: add message input component"
```

---

### Task 1.8: OpenAI Integration

**Files:**
- Create: `src/lib/ai/openai.ts`
- Create: `src/lib/ai/index.ts`

**Step 1: Create OpenAI service**

```typescript
// src/lib/ai/openai.ts

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface OpenAIResponse {
  content: string
  model: string
}

export async function sendOpenAIMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: string = 'gpt-4o'
): Promise<OpenAIResponse> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'OpenAI API error')
  }

  const data = await response.json()
  return {
    content: data.choices[0].message.content,
    model: data.model,
  }
}
```

**Step 2: Create AI service index**

```typescript
// src/lib/ai/index.ts

import { sendOpenAIMessage, type ChatMessage } from './openai'
import type { AIModel, MessageNode } from '@/types'

export interface AIService {
  sendMessage: (
    messages: ChatMessage[],
    apiKey: string,
    model: AIModel
  ) => Promise<{ content: string; model: string }>
}

export function buildChatHistory(
  nodes: MessageNode[],
  targetNodeId: string
): ChatMessage[] {
  const messages: ChatMessage[] = []

  // Build path from root to target node
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const path: MessageNode[] = []

  let current = nodeMap.get(targetNodeId)
  while (current) {
    path.unshift(current)
    current = current.parentId ? nodeMap.get(current.parentId) : undefined
  }

  for (const node of path) {
    messages.push({
      role: node.role,
      content: node.content,
    })
  }

  return messages
}

export async function sendAIMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: AIModel
): Promise<{ content: string; model: string }> {
  if (model.startsWith('gpt')) {
    return sendOpenAIMessage(messages, apiKey, model)
  }

  throw new Error(`Unsupported model: ${model}`)
}

export type { ChatMessage }
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add openai integration"
```

---

### Task 1.9: Settings Store and Modal

**Files:**
- Create: `src/store/settings-store.ts`
- Create: `src/components/settings/SettingsModal.tsx`

**Step 1: Create settings store**

```typescript
// src/store/settings-store.ts

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AIModel } from '@/types'

interface SettingsState {
  openaiKey: string
  anthropicKey: string
  defaultModel: AIModel

  setOpenAIKey: (key: string) => void
  setAnthropicKey: (key: string) => void
  setDefaultModel: (model: AIModel) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      openaiKey: '',
      anthropicKey: '',
      defaultModel: 'gpt-4o',

      setOpenAIKey: (key) => set({ openaiKey: key }),
      setAnthropicKey: (key) => set({ anthropicKey: key }),
      setDefaultModel: (model) => set({ defaultModel: model }),
    }),
    {
      name: 'threadflow-settings',
    }
  )
)
```

**Step 2: Create settings modal**

```tsx
// src/components/settings/SettingsModal.tsx

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings } from 'lucide-react'
import { useSettingsStore } from '@/store/settings-store'

export function SettingsModal() {
  const { openaiKey, anthropicKey, setOpenAIKey, setAnthropicKey } = useSettingsStore()
  const [localOpenAI, setLocalOpenAI] = useState(openaiKey)
  const [localAnthropic, setLocalAnthropic] = useState(anthropicKey)
  const [open, setOpen] = useState(false)

  const handleSave = () => {
    setOpenAIKey(localOpenAI)
    setAnthropicKey(localAnthropic)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">OpenAI API Key</label>
            <Input
              type="password"
              value={localOpenAI}
              onChange={(e) => setLocalOpenAI(e.target.value)}
              placeholder="sk-..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Anthropic API Key</label>
            <Input
              type="password"
              value={localAnthropic}
              onChange={(e) => setLocalAnthropic(e.target.value)}
              placeholder="sk-ant-..."
            />
          </div>
          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add settings store and modal"
```

---

### Task 1.10: Wire Everything Together

**Files:**
- Create: `src/components/layout/Header.tsx`
- Create: `src/components/canvas/ModelSelector.tsx`
- Modify: `src/components/canvas/Canvas.tsx`
- Modify: `src/App.tsx`

**Step 1: Create Header component**

```tsx
// src/components/layout/Header.tsx

import { SettingsModal } from '@/components/settings/SettingsModal'
import { ModelSelector } from '@/components/canvas/ModelSelector'

export function Header() {
  return (
    <header className="flex h-14 items-center justify-between border-b px-4">
      <h1 className="text-lg font-semibold">ThreadFlow</h1>
      <div className="flex items-center gap-2">
        <ModelSelector />
        <SettingsModal />
      </div>
    </header>
  )
}
```

**Step 2: Create ModelSelector component**

```tsx
// src/components/canvas/ModelSelector.tsx

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { ChevronDown } from 'lucide-react'
import { useConversationStore } from '@/store/conversation-store'
import type { AIModel } from '@/types'

const models: { value: AIModel; label: string }[] = [
  { value: 'gpt-4o', label: 'GPT-4o' },
  { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
  { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
  { value: 'claude-3-opus', label: 'Claude 3 Opus' },
]

export function ModelSelector() {
  const { selectedModel, setModel } = useConversationStore()
  const currentModel = models.find((m) => m.value === selectedModel)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          {currentModel?.label}
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {models.map((model) => (
          <DropdownMenuItem
            key={model.value}
            onClick={() => setModel(model.value)}
          >
            {model.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

**Step 3: Update Canvas with real data and message sending**

```tsx
// src/components/canvas/Canvas.tsx

import { useCallback, useMemo, useEffect } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode, type MessageNodeData } from './MessageNode'
import { MessageInput } from '@/components/chat/MessageInput'
import { useConversationStore } from '@/store/conversation-store'
import { useSettingsStore } from '@/store/settings-store'
import { sendAIMessage, buildChatHistory } from '@/lib/ai'

const nodeTypes = {
  message: MessageNode,
}

export function Canvas() {
  const {
    nodes: messageNodes,
    currentConversationId,
    selectedNodeId,
    selectedModel,
    isLoading,
    addMessage,
    selectNode,
    setLoading,
    createConversation,
  } = useConversationStore()

  const { openaiKey } = useSettingsStore()

  // Convert message nodes to React Flow nodes
  const flowNodes = useMemo<Node<{ data: MessageNodeData }>[]>(() => {
    return messageNodes.map((node) => ({
      id: node.id,
      type: 'message',
      position: node.position,
      data: {
        role: node.role,
        content: node.content,
        model: node.model,
      },
      selected: node.id === selectedNodeId,
    }))
  }, [messageNodes, selectedNodeId])

  // Build edges from parent relationships
  const flowEdges = useMemo<Edge[]>(() => {
    return messageNodes
      .filter((node) => node.parentId)
      .map((node) => ({
        id: `e-${node.parentId}-${node.id}`,
        source: node.parentId!,
        target: node.id,
      }))
  }, [messageNodes])

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges)

  // Sync flow state with store
  useEffect(() => {
    setNodes(flowNodes)
    setEdges(flowEdges)
  }, [flowNodes, flowEdges, setNodes, setEdges])

  const handleSend = useCallback(async (content: string) => {
    if (!openaiKey) {
      alert('Please set your OpenAI API key in settings')
      return
    }

    let conversationId = currentConversationId
    if (!conversationId) {
      conversationId = await createConversation()
    }

    // Find the last node to get position
    const lastNode = messageNodes[messageNodes.length - 1]
    const newX = lastNode ? lastNode.position.x + 500 : 0
    const newY = lastNode ? lastNode.position.y : 0

    // Add user message
    const userMessage = await addMessage({
      conversationId,
      parentId: selectedNodeId || (lastNode?.id ?? null),
      role: 'user',
      content,
      position: { x: newX, y: newY },
    })

    setLoading(true)

    try {
      // Build chat history and send to AI
      const history = buildChatHistory([...messageNodes, userMessage], userMessage.id)
      const response = await sendAIMessage(history, openaiKey, selectedModel)

      // Add AI response
      await addMessage({
        conversationId,
        parentId: userMessage.id,
        role: 'assistant',
        content: response.content,
        model: response.model,
        position: { x: newX + 500, y: newY },
      })
    } catch (error) {
      console.error('AI Error:', error)
      alert(error instanceof Error ? error.message : 'Failed to get AI response')
    } finally {
      setLoading(false)
    }
  }, [
    openaiKey,
    currentConversationId,
    messageNodes,
    selectedNodeId,
    selectedModel,
    addMessage,
    createConversation,
    setLoading,
  ])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
      <MessageInput
        onSend={handleSend}
        disabled={isLoading}
        placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
      />
    </div>
  )
}
```

**Step 4: Update App.tsx**

```tsx
// src/App.tsx

import { useEffect } from 'react'
import { Canvas } from '@/components/canvas/Canvas'
import { Header } from '@/components/layout/Header'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { cn } from '@/lib/utils'

function App() {
  const { loadConversations } = useConversationStore()
  const { theme } = useUIStore()

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className={cn('flex h-screen flex-col bg-background text-foreground')}>
      <Header />
      <main className="flex-1 overflow-hidden">
        <Canvas />
      </main>
    </div>
  )
}

export default App
```

**Step 5: Add lucide-react**

```bash
npm install lucide-react
```

**Step 6: Run dev server and test**

```bash
npm run dev
```

Expected: Full flow works - set API key, type message, get AI response, see nodes on canvas

**Step 7: Commit**

```bash
git add -A && git commit -m "feat: wire canvas, input, and AI integration together"
```

---

## Phase 2: Branching

### Task 2.1: Branch Button on Assistant Nodes

**Files:**
- Modify: `src/components/canvas/MessageNode.tsx`

**Step 1: Add branch button to assistant nodes**

```tsx
// src/components/canvas/MessageNode.tsx

import { memo, useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface MessageNodeData {
  role: 'user' | 'assistant'
  content: string
  model?: string
  onBranch?: () => void
}

export const MessageNode = memo(function MessageNode({
  data,
  selected,
}: NodeProps<{ data: MessageNodeData }>) {
  const [hovered, setHovered] = useState(false)
  const isUser = data.role === 'user'
  const isAssistant = data.role === 'assistant'

  return (
    <div
      className={cn(
        'relative max-w-[400px] rounded-lg border p-3 shadow-sm',
        isUser
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-green-500 bg-green-500/10',
        selected && 'ring-2 ring-primary'
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-muted-foreground"
      />

      <div className="mb-1 flex items-center gap-2">
        <span className={cn(
          'text-xs font-medium',
          isUser ? 'text-blue-500' : 'text-green-500'
        )}>
          {isUser ? 'You' : 'AI'}
        </span>
        {data.model && (
          <span className="text-xs text-muted-foreground">
            {data.model}
          </span>
        )}
      </div>

      <p className="whitespace-pre-wrap text-sm">{data.content}</p>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-muted-foreground"
      />

      {isAssistant && hovered && data.onBranch && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute -bottom-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full"
          onClick={(e) => {
            e.stopPropagation()
            data.onBranch?.()
          }}
        >
          <Plus className="h-3 w-3" />
        </Button>
      )}
    </div>
  )
})
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: add branch button to assistant nodes"
```

---

### Task 2.2: Inline Input for Branching

**Files:**
- Create: `src/components/canvas/InlineInput.tsx`
- Modify: `src/components/canvas/Canvas.tsx`

**Step 1: Create InlineInput component**

```tsx
// src/components/canvas/InlineInput.tsx

import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SendHorizonal, X } from 'lucide-react'

interface InlineInputProps {
  position: { x: number; y: number }
  onSubmit: (content: string) => void
  onCancel: () => void
}

export function InlineInput({ position, onSubmit, onCancel }: InlineInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    const trimmed = value.trim()
    if (trimmed) {
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    } else if (e.key === 'Escape') {
      onCancel()
    }
  }

  return (
    <div
      className="absolute z-50 flex items-center gap-1 rounded-lg border bg-background p-2 shadow-lg"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, 10px)',
      }}
    >
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Branch from here..."
        className="w-64"
      />
      <Button size="icon" variant="ghost" onClick={handleSubmit} disabled={!value.trim()}>
        <SendHorizonal className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" onClick={onCancel}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
```

**Step 2: Update Canvas with branching logic**

```tsx
// src/components/canvas/Canvas.tsx

import { useCallback, useMemo, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { MessageNode, type MessageNodeData } from './MessageNode'
import { MessageInput } from '@/components/chat/MessageInput'
import { InlineInput } from './InlineInput'
import { useConversationStore } from '@/store/conversation-store'
import { useSettingsStore } from '@/store/settings-store'
import { sendAIMessage, buildChatHistory } from '@/lib/ai'

const nodeTypes = {
  message: MessageNode,
}

interface BranchState {
  nodeId: string
  position: { x: number; y: number }
}

function CanvasInner() {
  const {
    nodes: messageNodes,
    currentConversationId,
    selectedNodeId,
    selectedModel,
    isLoading,
    addMessage,
    selectNode,
    setLoading,
    createConversation,
  } = useConversationStore()

  const { openaiKey } = useSettingsStore()
  const { screenToFlowPosition } = useReactFlow()
  const [branchState, setBranchState] = useState<BranchState | null>(null)

  // Calculate next position for a child node
  const getChildPosition = useCallback((parentId: string) => {
    const parent = messageNodes.find((n) => n.id === parentId)
    if (!parent) return { x: 0, y: 0 }

    // Count existing children to offset Y
    const siblings = messageNodes.filter((n) => n.parentId === parentId)
    const yOffset = siblings.length * 150

    return {
      x: parent.position.x + 500,
      y: parent.position.y + yOffset,
    }
  }, [messageNodes])

  // Convert message nodes to React Flow nodes
  const flowNodes = useMemo<Node<{ data: MessageNodeData }>[]>(() => {
    return messageNodes.map((node) => ({
      id: node.id,
      type: 'message',
      position: node.position,
      data: {
        role: node.role,
        content: node.content,
        model: node.model,
        onBranch: node.role === 'assistant'
          ? () => {
              const pos = getChildPosition(node.id)
              setBranchState({ nodeId: node.id, position: pos })
            }
          : undefined,
      },
      selected: node.id === selectedNodeId,
    }))
  }, [messageNodes, selectedNodeId, getChildPosition])

  // Build edges from parent relationships
  const flowEdges = useMemo<Edge[]>(() => {
    return messageNodes
      .filter((node) => node.parentId)
      .map((node) => ({
        id: `e-${node.parentId}-${node.id}`,
        source: node.parentId!,
        target: node.id,
      }))
  }, [messageNodes])

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges)

  // Sync flow state with store
  useEffect(() => {
    setNodes(flowNodes)
    setEdges(flowEdges)
  }, [flowNodes, flowEdges, setNodes, setEdges])

  const sendMessageFromNode = useCallback(async (
    content: string,
    parentNodeId: string | null,
    position: { x: number; y: number }
  ) => {
    if (!openaiKey) {
      alert('Please set your OpenAI API key in settings')
      return
    }

    let conversationId = currentConversationId
    if (!conversationId) {
      conversationId = await createConversation()
    }

    // Add user message
    const userMessage = await addMessage({
      conversationId,
      parentId: parentNodeId,
      role: 'user',
      content,
      position,
    })

    setLoading(true)

    try {
      // Build chat history and send to AI
      const history = buildChatHistory([...messageNodes, userMessage], userMessage.id)
      const response = await sendAIMessage(history, openaiKey, selectedModel)

      // Add AI response
      await addMessage({
        conversationId,
        parentId: userMessage.id,
        role: 'assistant',
        content: response.content,
        model: response.model,
        position: { x: position.x + 500, y: position.y },
      })
    } catch (error) {
      console.error('AI Error:', error)
      alert(error instanceof Error ? error.message : 'Failed to get AI response')
    } finally {
      setLoading(false)
    }
  }, [
    openaiKey,
    currentConversationId,
    messageNodes,
    selectedModel,
    addMessage,
    createConversation,
    setLoading,
  ])

  const handleSend = useCallback(async (content: string) => {
    // Find the last assistant node or use selected node
    const lastAssistant = [...messageNodes]
      .reverse()
      .find((n) => n.role === 'assistant')

    const parentId = selectedNodeId || lastAssistant?.id || null
    const position = parentId
      ? getChildPosition(parentId)
      : { x: 0, y: 0 }

    await sendMessageFromNode(content, parentId, position)
  }, [messageNodes, selectedNodeId, getChildPosition, sendMessageFromNode])

  const handleBranchSubmit = useCallback(async (content: string) => {
    if (!branchState) return
    await sendMessageFromNode(content, branchState.nodeId, branchState.position)
    setBranchState(null)
  }, [branchState, sendMessageFromNode])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  return (
    <div className="relative flex h-full flex-col">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>

      {branchState && (
        <InlineInput
          position={branchState.position}
          onSubmit={handleBranchSubmit}
          onCancel={() => setBranchState(null)}
        />
      )}

      <MessageInput
        onSend={handleSend}
        disabled={isLoading}
        placeholder={isLoading ? 'Waiting for response...' : 'Type a message...'}
      />
    </div>
  )
}

export function Canvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
```

**Step 3: Run dev server and test branching**

```bash
npm run dev
```

Expected: Hover over assistant node shows "+" button, clicking opens inline input, submitting creates a new branch

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: implement conversation branching from any assistant node"
```

---

## Phase 3: Multi-Model (Anthropic)

### Task 3.1: Add Anthropic Integration

**Files:**
- Create: `src/lib/ai/anthropic.ts`
- Modify: `src/lib/ai/index.ts`

**Step 1: Create Anthropic service**

```typescript
// src/lib/ai/anthropic.ts

import type { ChatMessage } from './openai'

export interface AnthropicResponse {
  content: string
  model: string
}

export async function sendAnthropicMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: string = 'claude-3-5-sonnet-20241022'
): Promise<AnthropicResponse> {
  // Map model names
  const modelMap: Record<string, string> = {
    'claude-3-5-sonnet': 'claude-3-5-sonnet-20241022',
    'claude-3-opus': 'claude-3-opus-20240229',
  }

  const anthropicModel = modelMap[model] || model

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: anthropicModel,
      max_tokens: 4096,
      messages: messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      })),
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Anthropic API error')
  }

  const data = await response.json()
  return {
    content: data.content[0].text,
    model: data.model,
  }
}
```

**Step 2: Update AI index to support Anthropic**

```typescript
// src/lib/ai/index.ts

import { sendOpenAIMessage, type ChatMessage } from './openai'
import { sendAnthropicMessage } from './anthropic'
import type { AIModel, MessageNode } from '@/types'

export function buildChatHistory(
  nodes: MessageNode[],
  targetNodeId: string
): ChatMessage[] {
  const messages: ChatMessage[] = []

  // Build path from root to target node
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const path: MessageNode[] = []

  let current = nodeMap.get(targetNodeId)
  while (current) {
    path.unshift(current)
    current = current.parentId ? nodeMap.get(current.parentId) : undefined
  }

  for (const node of path) {
    messages.push({
      role: node.role,
      content: node.content,
    })
  }

  return messages
}

export async function sendAIMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: AIModel
): Promise<{ content: string; model: string }> {
  if (model.startsWith('gpt')) {
    return sendOpenAIMessage(messages, apiKey, model)
  }

  if (model.startsWith('claude')) {
    return sendAnthropicMessage(messages, apiKey, model)
  }

  throw new Error(`Unsupported model: ${model}`)
}

export type { ChatMessage }
```

**Step 3: Update Canvas to use correct API key**

```tsx
// In src/components/canvas/Canvas.tsx, update the sendMessageFromNode function:

const sendMessageFromNode = useCallback(async (
  content: string,
  parentNodeId: string | null,
  position: { x: number; y: number }
) => {
  const apiKey = selectedModel.startsWith('claude')
    ? anthropicKey
    : openaiKey

  if (!apiKey) {
    alert(`Please set your ${selectedModel.startsWith('claude') ? 'Anthropic' : 'OpenAI'} API key in settings`)
    return
  }

  // ... rest of the function uses apiKey
}, [openaiKey, anthropicKey, /* ... other deps */])
```

Also add `anthropicKey` to imports from settings store:
```tsx
const { openaiKey, anthropicKey } = useSettingsStore()
```

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add anthropic claude integration"
```

---

## Phase 4: Conversation Management (Sidebar)

### Task 4.1: Create Sidebar Component

**Files:**
- Create: `src/components/layout/Sidebar.tsx`
- Modify: `src/App.tsx`

**Step 1: Create Sidebar component**

```tsx
// src/components/layout/Sidebar.tsx

import { useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Plus, MessageSquare, Trash2 } from 'lucide-react'
import { useConversationStore } from '@/store/conversation-store'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const {
    conversations,
    currentConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
  } = useConversationStore()

  const handleNew = useCallback(async () => {
    await createConversation()
  }, [createConversation])

  const handleDelete = useCallback(
    async (e: React.MouseEvent, id: string) => {
      e.stopPropagation()
      if (confirm('Delete this conversation?')) {
        await deleteConversation(id)
      }
    },
    [deleteConversation]
  )

  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/30">
      <div className="p-2">
        <Button onClick={handleNew} className="w-full" variant="outline">
          <Plus className="mr-2 h-4 w-4" />
          New Conversation
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-1 p-2">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={cn(
                'group flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                conv.id === currentConversationId && 'bg-muted'
              )}
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{conv.title}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                onClick={(e) => handleDelete(e, conv.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </button>
          ))}

          {conversations.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              No conversations yet
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
```

**Step 2: Update App.tsx with sidebar**

```tsx
// src/App.tsx

import { useEffect } from 'react'
import { Canvas } from '@/components/canvas/Canvas'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { cn } from '@/lib/utils'

function App() {
  const { loadConversations } = useConversationStore()
  const { theme, sidebarOpen } = useUIStore()

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className={cn('flex h-screen flex-col bg-background text-foreground')}>
      <Header />
      <div className="flex flex-1 overflow-hidden">
        {sidebarOpen && <Sidebar />}
        <main className="flex-1 overflow-hidden">
          <Canvas />
        </main>
      </div>
    </div>
  )
}

export default App
```

**Step 3: Add sidebar toggle to Header**

```tsx
// src/components/layout/Header.tsx

import { SettingsModal } from '@/components/settings/SettingsModal'
import { ModelSelector } from '@/components/canvas/ModelSelector'
import { Button } from '@/components/ui/button'
import { PanelLeftClose, PanelLeft } from 'lucide-react'
import { useUIStore } from '@/store/ui-store'

export function Header() {
  const { sidebarOpen, toggleSidebar } = useUIStore()

  return (
    <header className="flex h-14 items-center justify-between border-b px-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={toggleSidebar}>
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeft className="h-4 w-4" />
          )}
        </Button>
        <h1 className="text-lg font-semibold">ThreadFlow</h1>
      </div>
      <div className="flex items-center gap-2">
        <ModelSelector />
        <SettingsModal />
      </div>
    </header>
  )
}
```

**Step 4: Run and test**

```bash
npm run dev
```

Expected: Sidebar with conversation list, create/delete/switch conversations

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: add sidebar with conversation management"
```

---

### Task 4.2: Export/Import Conversations

**Files:**
- Create: `src/lib/export.ts`
- Modify: `src/components/settings/SettingsModal.tsx`

**Step 1: Create export utilities**

```typescript
// src/lib/export.ts

import { db } from './db'
import type { Conversation, MessageNode } from '@/types'

export interface ExportData {
  version: 1
  exportedAt: string
  conversations: Array<{
    conversation: Conversation
    messages: MessageNode[]
  }>
}

export async function exportAllConversations(): Promise<string> {
  const conversations = await db.conversations.toArray()
  const data: ExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations: [],
  }

  for (const conv of conversations) {
    const messages = await db.messages.where('conversationId').equals(conv.id).toArray()
    data.conversations.push({ conversation: conv, messages })
  }

  return JSON.stringify(data, null, 2)
}

export async function exportConversation(conversationId: string): Promise<string> {
  const conversation = await db.conversations.get(conversationId)
  if (!conversation) throw new Error('Conversation not found')

  const messages = await db.messages.where('conversationId').equals(conversationId).toArray()

  const data: ExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations: [{ conversation, messages }],
  }

  return JSON.stringify(data, null, 2)
}

export async function importConversations(jsonString: string): Promise<number> {
  const data: ExportData = JSON.parse(jsonString)

  if (data.version !== 1) {
    throw new Error('Unsupported export version')
  }

  let imported = 0
  for (const { conversation, messages } of data.conversations) {
    // Generate new IDs to avoid conflicts
    const newConvId = crypto.randomUUID()
    const idMap = new Map<string, string>()

    await db.conversations.add({
      ...conversation,
      id: newConvId,
      createdAt: new Date(conversation.createdAt),
      updatedAt: new Date(conversation.updatedAt),
    })

    for (const msg of messages) {
      const newMsgId = crypto.randomUUID()
      idMap.set(msg.id, newMsgId)
    }

    for (const msg of messages) {
      await db.messages.add({
        ...msg,
        id: idMap.get(msg.id)!,
        conversationId: newConvId,
        parentId: msg.parentId ? idMap.get(msg.parentId) || null : null,
        createdAt: new Date(msg.createdAt),
      })
    }

    imported++
  }

  return imported
}

export function downloadJson(content: string, filename: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
```

**Step 2: Update SettingsModal with export/import**

```tsx
// src/components/settings/SettingsModal.tsx

import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings, Download, Upload } from 'lucide-react'
import { useSettingsStore } from '@/store/settings-store'
import { useConversationStore } from '@/store/conversation-store'
import { exportAllConversations, importConversations, downloadJson } from '@/lib/export'

export function SettingsModal() {
  const { openaiKey, anthropicKey, setOpenAIKey, setAnthropicKey } = useSettingsStore()
  const { loadConversations } = useConversationStore()
  const [localOpenAI, setLocalOpenAI] = useState(openaiKey)
  const [localAnthropic, setLocalAnthropic] = useState(anthropicKey)
  const [open, setOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSave = () => {
    setOpenAIKey(localOpenAI)
    setAnthropicKey(localAnthropic)
    setOpen(false)
  }

  const handleExport = async () => {
    try {
      const data = await exportAllConversations()
      downloadJson(data, `threadflow-export-${Date.now()}.json`)
    } catch (error) {
      alert('Failed to export')
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const count = await importConversations(text)
      await loadConversations()
      alert(`Imported ${count} conversation(s)`)
    } catch (error) {
      alert('Failed to import: invalid file')
    }

    e.target.value = ''
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">OpenAI API Key</label>
            <Input
              type="password"
              value={localOpenAI}
              onChange={(e) => setLocalOpenAI(e.target.value)}
              placeholder="sk-..."
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Anthropic API Key</label>
            <Input
              type="password"
              value={localAnthropic}
              onChange={(e) => setLocalAnthropic(e.target.value)}
              placeholder="sk-ant-..."
            />
          </div>

          <div className="flex gap-2 border-t pt-4">
            <Button variant="outline" onClick={handleExport} className="flex-1">
              <Download className="mr-2 h-4 w-4" />
              Export All
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1">
              <Upload className="mr-2 h-4 w-4" />
              Import
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add export/import functionality for conversations"
```

---

## Phase 5: Polish

### Task 5.1: Theme Toggle

**Files:**
- Modify: `src/components/settings/SettingsModal.tsx`

**Step 1: Add theme toggle**

Add to SettingsModal after API keys section:

```tsx
import { useUIStore } from '@/store/ui-store'

// Inside component:
const { theme, setTheme } = useUIStore()

// Add this JSX after API keys, before export/import:
<div className="space-y-2">
  <label className="text-sm font-medium">Theme</label>
  <div className="flex gap-2">
    <Button
      variant={theme === 'light' ? 'default' : 'outline'}
      onClick={() => setTheme('light')}
      className="flex-1"
    >
      Light
    </Button>
    <Button
      variant={theme === 'dark' ? 'default' : 'outline'}
      onClick={() => setTheme('dark')}
      className="flex-1"
    >
      Dark
    </Button>
  </div>
</div>
```

**Step 2: Commit**

```bash
git add -A && git commit -m "feat: add theme toggle"
```

---

### Task 5.2: Keyboard Shortcuts

**Files:**
- Create: `src/hooks/useKeyboardShortcuts.ts`
- Modify: `src/App.tsx`

**Step 1: Create keyboard shortcuts hook**

```typescript
// src/hooks/useKeyboardShortcuts.ts

import { useEffect } from 'react'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'

export function useKeyboardShortcuts() {
  const { createConversation } = useConversationStore()
  const { toggleSidebar } = useUIStore()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + N: New conversation
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault()
        createConversation()
      }

      // Cmd/Ctrl + /: Toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createConversation, toggleSidebar])
}
```

**Step 2: Add hook to App**

```tsx
// In src/App.tsx, add:
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'

// Inside App component:
useKeyboardShortcuts()
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add keyboard shortcuts (Cmd+N, Cmd+/)"
```

---

### Task 5.3: Search with Cmd+K

**Files:**
- Create: `src/components/search/SearchModal.tsx`
- Modify: `src/hooks/useKeyboardShortcuts.ts`
- Modify: `src/App.tsx`

**Step 1: Create SearchModal**

```tsx
// src/components/search/SearchModal.tsx

import { useState, useEffect } from 'react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useConversationStore } from '@/store/conversation-store'
import { MessageSquare } from 'lucide-react'

interface SearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchModal({ open, onOpenChange }: SearchModalProps) {
  const { conversations, nodes, selectConversation, selectNode } = useConversationStore()
  const [search, setSearch] = useState('')

  // Filter nodes by content
  const filteredNodes = nodes.filter((node) =>
    node.content.toLowerCase().includes(search.toLowerCase())
  )

  // Filter conversations by title
  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelectConversation = (id: string) => {
    selectConversation(id)
    onOpenChange(false)
  }

  const handleSelectNode = (id: string) => {
    selectNode(id)
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search conversations and messages..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {filteredConversations.length > 0 && (
          <CommandGroup heading="Conversations">
            {filteredConversations.map((conv) => (
              <CommandItem
                key={conv.id}
                onSelect={() => handleSelectConversation(conv.id)}
              >
                <MessageSquare className="mr-2 h-4 w-4" />
                {conv.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredNodes.length > 0 && search.length > 0 && (
          <CommandGroup heading="Messages">
            {filteredNodes.slice(0, 10).map((node) => (
              <CommandItem
                key={node.id}
                onSelect={() => handleSelectNode(node.id)}
              >
                <span className="mr-2 text-xs text-muted-foreground">
                  {node.role === 'user' ? 'You' : 'AI'}:
                </span>
                <span className="truncate">{node.content.slice(0, 100)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
```

**Step 2: Update keyboard shortcuts**

```typescript
// src/hooks/useKeyboardShortcuts.ts

import { useEffect, useState } from 'react'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'

export function useKeyboardShortcuts() {
  const { createConversation } = useConversationStore()
  const { toggleSidebar } = useUIStore()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + N: New conversation
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault()
        createConversation()
      }

      // Cmd/Ctrl + /: Toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        toggleSidebar()
      }

      // Cmd/Ctrl + K: Open search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createConversation, toggleSidebar])

  return { searchOpen, setSearchOpen }
}
```

**Step 3: Add SearchModal to App**

```tsx
// src/App.tsx

import { SearchModal } from '@/components/search/SearchModal'

// Inside App component:
const { searchOpen, setSearchOpen } = useKeyboardShortcuts()

// Add before closing </div>:
<SearchModal open={searchOpen} onOpenChange={setSearchOpen} />
```

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: add search modal with Cmd+K"
```

---

### Task 5.4: Auto-Layout

**Files:**
- Create: `src/lib/layout.ts`
- Modify: `src/components/canvas/Canvas.tsx`

**Step 1: Create layout utility**

```typescript
// src/lib/layout.ts

import type { MessageNode } from '@/types'

const NODE_WIDTH = 400
const NODE_HEIGHT = 150
const HORIZONTAL_GAP = 150
const VERTICAL_GAP = 50

interface LayoutNode extends MessageNode {
  children: LayoutNode[]
  depth: number
  index: number
}

export function autoLayout(nodes: MessageNode[]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()

  if (nodes.length === 0) return positions

  // Build tree structure
  const nodeMap = new Map<string, LayoutNode>()
  const roots: LayoutNode[] = []

  for (const node of nodes) {
    nodeMap.set(node.id, { ...node, children: [], depth: 0, index: 0 })
  }

  for (const node of nodes) {
    const layoutNode = nodeMap.get(node.id)!
    if (node.parentId) {
      const parent = nodeMap.get(node.parentId)
      if (parent) {
        layoutNode.depth = parent.depth + 1
        parent.children.push(layoutNode)
      }
    } else {
      roots.push(layoutNode)
    }
  }

  // Calculate positions using DFS
  let currentY = 0

  function layoutSubtree(node: LayoutNode): number {
    const startY = currentY

    if (node.children.length === 0) {
      positions.set(node.id, {
        x: node.depth * (NODE_WIDTH + HORIZONTAL_GAP),
        y: currentY,
      })
      currentY += NODE_HEIGHT + VERTICAL_GAP
      return startY
    }

    let minChildY = Infinity
    let maxChildY = -Infinity

    for (const child of node.children) {
      const childY = layoutSubtree(child)
      minChildY = Math.min(minChildY, childY)
      maxChildY = Math.max(maxChildY, childY)
    }

    // Center parent between children
    const centerY = (minChildY + maxChildY) / 2

    positions.set(node.id, {
      x: node.depth * (NODE_WIDTH + HORIZONTAL_GAP),
      y: centerY,
    })

    return centerY
  }

  for (const root of roots) {
    layoutSubtree(root)
  }

  return positions
}
```

**Step 2: Add auto-layout button to Canvas**

In Canvas.tsx, add a button and handler:

```tsx
import { autoLayout } from '@/lib/layout'

// Inside CanvasInner component:
const handleAutoLayout = useCallback(async () => {
  const positions = autoLayout(messageNodes)

  // Update positions in database
  for (const [id, pos] of positions) {
    await db.messages.update(id, { position: pos })
  }

  // Reload to refresh view
  if (currentConversationId) {
    await selectConversation(currentConversationId)
  }
}, [messageNodes, currentConversationId, selectConversation])

// Add button to Controls area or header
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: add auto-layout for conversation tree"
```

---

## Final: Verify and Clean Up

### Task Final: Test and Commit

**Step 1: Run full test**

```bash
npm run dev
```

Test all features:
- Create conversation
- Send messages
- Branch from assistant nodes
- Switch models (OpenAI/Anthropic)
- Toggle theme
- Use keyboard shortcuts
- Search with Cmd+K
- Export/import
- Auto-layout

**Step 2: Build for production**

```bash
npm run build
```

Expected: Build succeeds without errors

**Step 3: Final commit**

```bash
git add -A && git commit -m "chore: complete threadflow mvp"
```

---

## Summary

**Phase 1 (Foundation):** 10 tasks - Project setup, shadcn, database, stores, canvas, custom nodes, input, AI integration, settings, wiring

**Phase 2 (Branching):** 2 tasks - Branch button, inline input with branching logic

**Phase 3 (Multi-model):** 1 task - Anthropic integration

**Phase 4 (Management):** 2 tasks - Sidebar, export/import

**Phase 5 (Polish):** 4 tasks - Theme toggle, keyboard shortcuts, search, auto-layout

**Total:** 19 tasks
