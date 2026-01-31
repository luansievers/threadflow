# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Context

**ThreadFlow** is a visual AI chat application that enables non-linear conversation exploration. Unlike traditional chats, each message is a node on a canvas, allowing users to create "branches" from any AI response to explore different reasoning paths.

**Key concept:** The conversation is a tree, not a list. You can go back to any response and create a new line of thought, keeping all branches visible side by side.

---

## Essential Commands

```bash
# Development
npm run dev          # Start dev server (Vite)
npm run build        # Production build (TypeScript + Vite)
npm run lint         # ESLint
npm run preview      # Preview production build
```

---

## High-Level Architecture

### Main Stack
- **React 19** + **TypeScript** + **Vite** (build tool)
- **React Flow (@xyflow/react)**: Infinite canvas with nodes and edges
- **Zustand**: State management (4 main stores)
- **Dexie.js**: IndexedDB wrapper for local persistence
- **shadcn/ui + Tailwind CSS**: UI components and styling
- **@dnd-kit**: Drag-and-drop (tag reordering)

### State Structure (Zustand)

**1. `conversation-store.ts`** - Conversations and messages state
- `conversations`: array of all conversations
- `currentConversationId`: active conversation
- `nodes`: array of MessageNodes from current conversation
- `selectedNodeId`: selected node on canvas
- Actions: create/delete conversation, add message, select node, **applyTag/removeTag**

**2. `tag-store.ts`** - Tags system (Annotations & Highlights)
- `tags`: array of all tags (default + custom)
- Actions: loadTags, createTag, updateTag, deleteTag, reorderTags
- Default tags: Promising, Dead end, Needs review, Approved

**3. `ui-store.ts`** - UI state
- `theme`: 'light' | 'dark'
- `sidebarOpen`: sidebar open/closed

**4. `settings-store.ts`** - User settings
- `openaiKey`, `anthropicKey`: user API keys (stored locally)
- `defaultModel`: default AI model

### Data Model (IndexedDB via Dexie)

**Schema Version 2** (current)

**`conversations` table:**
```typescript
{
  id: string              // UUID
  title: string
  createdAt: Date
  updatedAt: Date
}
```

**`messages` table:**
```typescript
{
  id: string              // UUID
  conversationId: string  // FK
  parentId: string | null // null = root node
  role: 'user' | 'assistant'
  content: string
  model?: string          // which AI responded
  tagId?: string | null   // FK to tags (v2)
  createdAt: Date
  position: { x: number; y: number }
}
```

**`tags` table:** (added in v2)
```typescript
{
  id: string              // UUID
  name: string            // "Promising", "Architecture", etc
  color: string           // hex color "#10b981"
  isDefault: boolean      // true for 4 predefined tags
  createdAt: Date
}
```

**Tree structure:** Each message points to its `parentId`. Root nodes have `parentId = null`. Branches are created when multiple messages share the same `parentId`.

### Tags System (Main Feature)

**Concept:** Tags allow visual organization of nodes on canvas with colored badges and borders.

**Features:**
- **4 default tags** (non-deletable): Promising, Dead end, Needs review, Approved
- **Unlimited custom tags**: created by user with color picker
- **Badge + colored border** (2px) on node
- **Optional inheritance**: apply tag to node + all descendants (recursive)
- **Cascade animation**: yellow pulse (800ms) when applying with inheritance
- **Auto text color**: white/black based on WCAG AA contrast (4.5:1)
- **Smart merge** on import/export: reuses existing tags by name+color

**Keyboard shortcut:** `T` (opens TagPicker when node selected)

**Key components:**
- `TagPicker.tsx`: dropdown with tag list + "Apply to descendants" checkbox
- `CreateTagDialog.tsx`: modal with color picker (16 presets + custom hex) + validations
- `MessageNode.tsx`: renders badge + colored border
- `SettingsModal.tsx > Tags tab`: tag CRUD + drag-to-reorder (@dnd-kit)

**Utilities:**
- `color-utils.ts`: getContrastRatio, getTextColorForBackground, findSimilarColor
- `seed-tags.ts`: seeding of 4 default tags (with duplication guards)

### Message Flow

1. **User input** → `Canvas.tsx` → `sendMessageFromNode()`
2. Creates MessageNode (role: 'user') in DB
3. Calls `buildChatHistory()` to build current branch history
4. Sends to AI provider (`/lib/ai/openai.ts` or `/lib/ai/anthropic.ts`)
5. Creates MessageNode (role: 'assistant') with response
6. React Flow re-renders canvas with new nodes
7. Auto-layout applies DFS to reorganize positions

**Branching:** User clicks "+" button on assistant node → opens inline input → new user message with that node as `parentId`

### Main Components

**`Canvas.tsx`** (most critical component)
- React Flow wrapper
- Manages local canvas state (nodes, edges, branchState, highlightedNodeIds)
- Converts MessageNodes (store) → Flow Nodes (React Flow)
- Message sending and branching logic
- **Tags logic**: handleTagClick, handleRemoveTag, handleSelectTag
- useAlertDialog for confirmations (don't use native alert/confirm)

**`MessageNode.tsx`**
- Custom React Flow node type
- Renders user or assistant message
- **Colored badge** at top-right (if tagId present)
- **2px border** with tag color
- **Highlight animation** when isHighlighted=true
- "+" button to create branch (only on assistant nodes)

**`Sidebar.tsx`**
- Conversation list
- CRUD: create, select, delete conversation

**`MessageInput.tsx`**
- Fixed input at bottom of screen
- Sends message continuing from last node or selected node

### AI Integrations

**`/lib/ai/index.ts`** - AI façade
- `buildChatHistory()`: builds message array from root to target node (walks tree via parentId)
- `sendAIMessage()`: dispatches to OpenAI or Anthropic based on model

**Supported models:**
- OpenAI: `gpt-4o`, `gpt-4-turbo`
- Anthropic: `claude-3-5-sonnet`, `claude-3-opus`

API keys are stored locally (IndexedDB) and managed by user.

### Auto-Layout (`/lib/layout.ts`)

Automatic layout algorithm to organize nodes in tree:
- **DFS (Depth-First Search)** to calculate positions
- Parents centered between children
- Configurable gaps (horizontal: 150px, vertical: 50px)

### Import/Export (`/lib/export.ts`)

**Export format version 2:**
```typescript
{
  version: 2,
  exportedAt: string,
  tags: Tag[],                    // Only used tags
  conversations: [{
    conversation: Conversation,
    messages: MessageNode[]
  }]
}
```

**Import:** Smart tag merge (reuses by name+color), backward compatible with v1

---

## Code Patterns

### Path Aliases
`@/*` → `./src/*` (configured in vite.config.ts and tsconfig.json)

Always use absolute imports:
```typescript
import { useConversationStore } from '@/store/conversation-store'
import { MessageNode } from '@/components/canvas/MessageNode'
```

### React Flow Node Types
Custom nodes are registered in `Canvas.tsx`:
```typescript
const nodeTypes = { message: MessageNode }
```

### State vs. Props
- **Canvas.tsx**: "single source of truth" for message logic
- Components receive callbacks, don't manipulate store directly (except own stores like ui-store, tag-store)

### Dexie Patterns
Always use implicit transactions:
```typescript
await db.messages.add(newMessage)           // Add
await db.messages.update(id, { position })  // Update
await db.messages.where('conversationId').equals(id).toArray() // Query
```

**⚠️ Boolean queries:** Dexie doesn't support `.equals(boolean)` on indexes. Use `.toArray()` + `.filter()`:
```typescript
// ❌ WRONG
const tags = await db.tags.where('isDefault').equals(true).toArray()

// ✅ CORRECT
const allTags = await db.tags.toArray()
const defaultTags = allTags.filter(t => t.isDefault)
```

### AlertDialog Pattern

**Never use native `alert()` or `confirm()`.** Always use `useAlertDialog` hook:

```typescript
import { useAlertDialog } from '@/hooks/useAlertDialog'

const { alert, confirm } = useAlertDialog()

// Simple alert
alert('Title', 'Description')

// Confirmation with 2 actions
confirm(
  'Title',
  'Description',
  onConfirm,              // Primary action (right button)
  'Confirm Text',
  'Cancel Text',
  onCancel                // Secondary action (left button) - optional
)
```

Provider is already in `App.tsx` (`<AlertDialogProvider />`).

### Color Utilities

For working with tag colors, use `color-utils.ts`:

```typescript
import {
  getContrastRatio,           // WCAG contrast ratio between 2 colors
  getTextColorForBackground,  // Returns '#ffffff' or '#000000'
  meetsWCAGAA,                // Check if ≥4.5:1
  findSimilarColor            // Detects conflicts (<50 distance)
} from '@/lib/color-utils'

// Auto-determine text color
const textColor = getTextColorForBackground('#3b82f6') // → '#ffffff'

// Validate contrast
if (!meetsWCAGAA(bgColor, textColor)) {
  console.warn('Low contrast!')
}

// Detect similar colors
const similarTag = findSimilarColor('#10b982', existingTags)
if (similarTag) alert(`Similar to ${similarTag}`)
```

### React StrictMode Guards

App uses StrictMode in dev (double render). For single-run initializations:

```typescript
const initialized = useRef(false)

useEffect(() => {
  if (initialized.current) return
  initialized.current = true

  // ... initialization
}, [])  // Empty array
```

**seedDefaultTags** has internal mutex (no external guard needed).

---

## Keyboard Shortcuts

Defined in `useKeyboardShortcuts.ts` + canvas local:
- **Cmd/Ctrl + J**: New conversation
- **Cmd/Ctrl + /**: Toggle sidebar
- **Cmd/Ctrl + K**: Open search (SearchModal)
- **T**: Open TagPicker (when node selected)

When adding new shortcuts, also update `KeyboardShortcutsFooter.tsx`.

---

## Themes

Theme toggle managed by `ui-store`. Tailwind classes use `dark:` prefix.

Theme switch applies `.dark` class on `<html>`:
```typescript
document.documentElement.classList.toggle('dark', theme === 'dark')
```

**Tags are theme-aware:** Text color adjusts automatically (white/black) based on luminance.

---

## Debugging Tips

### View message structure in console:
```typescript
const nodes = useConversationStore((s) => s.nodes)
console.table(nodes.map(n => ({ id: n.id, parentId: n.parentId, role: n.role, tagId: n.tagId })))
```

### View IndexedDB state:
Open DevTools → Application → IndexedDB → ThreadFlowDB

### Clear database (for testing):
```javascript
// DevTools console
indexedDB.deleteDatabase('ThreadFlowDB')
location.reload()
```

See also: `CLEAR_DB.md` (complete guide)

### View loaded tags:
```typescript
const { tags } = useTagStore()
console.table(tags)
```

### Test branching without AI:
Comment out `sendAIMessage()` call in `Canvas.tsx` and create mock assistant node.

---

## Additional Documentation

- **`docs/plans/2026-01-31-annotations-highlights-design.md`**: Complete tags system design
- **`docs/TESTING.md`**: Tags system testing checklist
- **`CLEAR_DB.md`**: How to clear IndexedDB and test duplications
