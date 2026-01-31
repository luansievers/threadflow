# Annotations & Highlights - Design Document

**Date:** 2026-01-31
**Feature:** Visual organization system for ThreadFlow nodes using tags
**Goal:** Help users organize and identify important branches in complex conversation trees

---

## Overview

Add a tagging system that allows users to mark nodes with colored labels (tags) for visual organization. Users can quickly identify promising branches, dead ends, alternatives that need review, or approved solutions while navigating the canvas.

**Key decisions:**
- Hybrid approach: predefined tags + user-created custom tags
- One tag per node (keeps visual clean)
- Badge + colored border for visibility
- Global tags shared across all conversations
- Optional inheritance to descendants

---

## 1. Data Model & Storage

### New IndexedDB Table: `tags`

```typescript
interface Tag {
  id: string              // UUID
  name: string            // "Promising", "Architecture", etc
  color: string           // hex color "#10b981"
  isDefault: boolean      // true for predefined tags
  createdAt: Date
}
```

### Modify existing `messages` table:

```typescript
interface Message {
  // ... existing fields
  tagId: string | null    // FK to tags table
}
```

### Predefined tags (seeded on first load):

| Name | Color | Hex |
|------|-------|-----|
| Promising | Green | `#10b981` |
| Dead end | Red | `#ef4444` |
| Needs review | Yellow | `#f59e0b` |
| Approved | Blue | `#3b82f6` |

### New Zustand Store: `tag-store.ts`

```typescript
interface TagStore {
  tags: Tag[]                           // all tags (default + custom)
  loadTags: () => Promise<void>
  createTag: (name: string, color: string) => Promise<Tag>
  updateTag: (id: string, updates: Partial<Tag>) => Promise<void>
  deleteTag: (id: string) => Promise<void>
}
```

**Rationale:** Normalized structure allows tag reuse across nodes, easy CRUD in Settings, and maintains global tag library.

---

## 2. UI Components & Visual Design

### Modified: `MessageNode.tsx`

Add badge and colored border when node has tag:

```typescript
const tag = tags.find(t => t.id === data.tagId)

return (
  <div
    className={cn("message-node", tag && "border-2")}
    style={{ borderColor: tag?.color }}
  >
    {tag && (
      <Badge
        color={tag.color}
        onClick={(e) => {
          e.stopPropagation()
          openTagPicker()
        }}
      >
        {tag.name}
        <X size={12} onClick={(e) => {
          e.stopPropagation()
          removeTag()
        }} />
      </Badge>
    )}
    {/* ... rest of node */}
  </div>
)
```

**Visual specs:**
- Badge positioned top-right corner of node
- Border width: 2px
- Badge background: tag color
- Badge text: white (with contrast check)
- X icon: appears on hover, 12px size

### New Component: `TagPicker.tsx`

Dropdown that opens when:
- Clicking "Add tag" in context menu
- Clicking existing badge

**Structure:**
```
┌─ Select Tag ───────────────┐
│ ● Promising                │
│ ● Dead end                 │
│ ● Needs review             │
│ ● Approved                 │
│ ────────────────────       │
│ ● Architecture             │
│ ● Performance              │
│ ────────────────────       │
│ ☐ Apply to descendants     │
│                            │
│ + Create new tag           │
└────────────────────────────┘
```

- Default tags listed first
- Custom tags alphabetically sorted
- Each item: colored circle + name
- Checkbox for inheritance (only when adding/changing tag)
- Footer: "+ Create new tag" button

### New Component: `CreateTagDialog.tsx`

Modal for creating custom tags:

```
┌─ Create Tag ───────────────┐
│                            │
│ Tag name                   │
│ [                        ] │
│                            │
│ Color                      │
│ [Color picker grid]        │
│                            │
│        [Cancel] [Create]   │
└────────────────────────────┘
```

**Color picker:**
- Grid of 16 common colors
- Custom color input (hex)
- Contrast warning if readability issues

### Modified: `ContextMenu.tsx`

Add tag-related options (position after existing options):

```typescript
{
  label: "Add tag",
  icon: <Tag size={16} />,
  onClick: () => openTagPicker(nodeId),
  show: !node.tagId  // only if no tag
},
{
  label: "Change tag",
  icon: <Tag size={16} />,
  onClick: () => openTagPicker(nodeId),
  show: !!node.tagId  // only if has tag
},
{
  label: "Remove tag",
  icon: <X size={16} />,
  onClick: () => removeTag(nodeId),
  show: !!node.tagId  // only if has tag
}
```

---

## 3. Tag Management (Settings)

### New Settings Section: "Tags"

Add "Tags" tab to Settings modal (alongside API Keys, Preferences).

**Layout:**

```
┌─ Tags ─────────────────────────────────────┐
│                                             │
│ Default Tags                                │
│ ┌─────────────────────────────────────────┐│
│ │ ● Promising          [Edit] [🔒]        ││
│ │ ● Dead end           [Edit] [🔒]        ││
│ │ ● Needs review       [Edit] [🔒]        ││
│ │ ● Approved           [Edit] [🔒]        ││
│ └─────────────────────────────────────────┘│
│                                             │
│ Custom Tags                  [+ New Tag]    │
│ ┌─────────────────────────────────────────┐│
│ │ ● Architecture       [Edit] [Delete]    ││
│ │ ● Performance        [Edit] [Delete]    ││
│ └─────────────────────────────────────────┘│
│                                             │
└─────────────────────────────────────────────┘
```

**Functionality:**

- **Default tags:** Can edit name/color, cannot delete (🔒)
- **Custom tags:** Full CRUD (create, edit, delete)
- **Edit inline:** Click [Edit] → fields become editable inline
- **Drag to reorder:** Custom tags can be reordered (affects TagPicker order)
- **Delete confirmation:** If tag is in use, show dialog:
  - "This tag is used in X nodes. Remove tag from all nodes?"
  - Options: Cancel / Remove from nodes
  - Better UX: offer "Replace with..." → select different tag

---

## 4. Tag Application Logic

### Apply tag to node:

```typescript
async function applyTag(
  nodeId: string,
  tagId: string,
  applyToDescendants: boolean = false
) {
  if (!applyToDescendants) {
    // Simple case: update only target node
    await db.messages.update(nodeId, { tagId })
    return
  }

  // With inheritance: get all descendants
  const descendants = await getDescendantNodes(nodeId)
  const updates = [nodeId, ...descendants.map(n => n.id)]

  // Batch update for performance
  await db.messages.bulkUpdate(
    updates.map(id => ({ key: id, changes: { tagId } }))
  )
}
```

### Remove tag:

```typescript
async function removeTag(
  nodeId: string,
  removeFromDescendants: boolean = false
) {
  const targets = removeFromDescendants
    ? [nodeId, ...(await getDescendantNodes(nodeId)).map(n => n.id)]
    : [nodeId]

  await db.messages.bulkUpdate(
    targets.map(id => ({ key: id, changes: { tagId: null } }))
  )
}
```

### Helper: `getDescendantNodes()`

Recursive DFS to traverse tree:

```typescript
function getDescendantNodes(nodeId: string): MessageNode[] {
  const children = nodes.filter(n => n.parentId === nodeId)
  return [
    ...children,
    ...children.flatMap(c => getDescendantNodes(c.id))
  ]
}
```

**Performance optimization:**
- Cache result during batch operation
- Use single Dexie transaction for bulk updates

### UX for inheritance:

- **Applying tag:** TagPicker shows "Apply to descendants" checkbox
- **Removing tag:** If node has children, confirm dialog:
  - "Remove tag from this node only or including descendants?"
  - Options: This node only / Include descendants / Cancel

---

## 5. Edge Cases & Polish

### Edge cases:

**1. Delete tag in use**
- Settings → Delete custom tag used in N nodes
- Confirmation: "Tag 'Architecture' is used in 12 nodes. Remove?"
- If confirmed: set `tagId = null` in all those nodes
- Better UX: offer "Replace with..." → select different tag before deletion

**2. Color conflict**
- User creates custom tag with color very similar to existing tag
- Soft warning: "Similar to 'Promising'. Choose different color?"
- Does not block creation, just suggests

**3. Tag on deleted node**
- Normal cascade: deleting node removes association
- Tag remains in `tags` table for reuse

**4. Import/Export**
- **Export conversation:** Include array of Tag objects used in conversation
- **Import conversation:** Smart merge
  - Tags with same name+color: reuse existing ID
  - New tags: create as custom tags
  - Prevents tag duplication across imports

### Polish & UX improvements:

**Keyboard shortcut:**
- Select node + press `T` → open TagPicker
- Add to `useKeyboardShortcuts.ts` and `KeyboardShortcutsFooter.tsx`

**Visual feedback:**
- When applying tag with inheritance, brief cascade animation
- Highlight affected descendants for 500ms

**Empty state:**
- Node without tag shows subtle hint on hover: "Right-click → Add tag"

**Accessibility:**
- Color picker warns if contrast is too low
- Badge text must be readable in both light/dark modes
- Use WCAG AA standard (4.5:1 contrast ratio)

**Performance:**
- Tags loaded once at app init
- `getDescendantNodes()` caches result during batch operations
- Bulk updates use single Dexie transaction

---

## Implementation Checklist

### Phase 1: Data & Store
- [ ] Create `tags` table in Dexie schema
- [ ] Add `tagId` field to `messages` table
- [ ] Seed predefined tags on first load
- [ ] Create `tag-store.ts` with CRUD actions
- [ ] Write migration for existing databases

### Phase 2: Core UI
- [ ] Modify `MessageNode.tsx` - add badge and border
- [ ] Create `TagPicker.tsx` component
- [ ] Create `CreateTagDialog.tsx` component
- [ ] Update `ContextMenu.tsx` - add tag options
- [ ] Implement tag application logic

### Phase 3: Settings
- [ ] Add "Tags" tab to Settings modal
- [ ] Implement tag list with edit/delete
- [ ] Add reorder functionality (drag-drop)
- [ ] Implement delete confirmation with usage count

### Phase 4: Polish
- [ ] Add keyboard shortcut (`T`)
- [ ] Implement inheritance animation
- [ ] Add color conflict detection
- [ ] Improve import/export with tag merging
- [ ] Add accessibility checks (contrast)
- [ ] Update documentation

### Phase 5: Testing
- [ ] Test tag CRUD operations
- [ ] Test inheritance (apply/remove)
- [ ] Test import/export with tags
- [ ] Test performance with many tagged nodes
- [ ] Test light/dark mode contrast
- [ ] Test keyboard shortcuts

---

## Open Questions

None - design fully specified.
