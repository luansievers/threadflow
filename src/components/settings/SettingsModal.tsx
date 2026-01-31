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
import { Settings, Download, Upload, Tag as TagIcon, Pencil, Trash2, GripVertical } from 'lucide-react'
import { useSettingsStore } from '@/store/settings-store'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { useTagStore } from '@/store/tag-store'
import { useAlertDialog } from '@/hooks/useAlertDialog'
import { exportAllConversations, importConversations, downloadJson } from '@/lib/export'
import { CreateTagDialog } from '@/components/tags/CreateTagDialog'
import { db } from '@/lib/db'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Tag } from '@/types'

interface SortableTagItemProps {
  tag: Tag
  isEditing: boolean
  editName: string
  editColor: string
  onEditStart: () => void
  onEditSave: () => void
  onEditCancel: () => void
  onEditNameChange: (name: string) => void
  onEditColorChange: (color: string) => void
  onDelete: () => void
}

function SortableTagItem({
  tag,
  isEditing,
  editName,
  editColor,
  onEditStart,
  onEditSave,
  onEditCancel,
  onEditNameChange,
  onEditColorChange,
  onDelete,
}: SortableTagItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: tag.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 rounded p-2 hover:bg-accent"
    >
      {isEditing ? (
        <>
          <div className="flex flex-1 items-center gap-2">
            <input
              type="color"
              value={editColor}
              onChange={(e) => onEditColorChange(e.target.value)}
              className="h-6 w-6 cursor-pointer rounded"
            />
            <Input
              value={editName}
              onChange={(e) => onEditNameChange(e.target.value)}
              className="h-7 flex-1 text-sm"
              autoFocus
            />
          </div>
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onEditSave}>
              ✓
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onEditCancel}>
              ✕
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-1 items-center gap-2">
            <button
              {...attributes}
              {...listeners}
              className="cursor-grab touch-none active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </button>
            <div className="h-4 w-4 rounded-full" style={{ backgroundColor: tag.color }} />
            <span className="text-sm">{tag.name}</span>
          </div>
          <div className="flex gap-1">
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onEditStart}>
              <Pencil className="h-3 w-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onDelete}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

export function SettingsModal() {
  const { openaiKey, anthropicKey, setOpenAIKey, setAnthropicKey } = useSettingsStore()
  const { loadConversations } = useConversationStore()
  const { theme, setTheme } = useUIStore()
  const { tags, deleteTag, updateTag, reorderTags } = useTagStore()
  const { alert, confirm } = useAlertDialog()
  const [localOpenAI, setLocalOpenAI] = useState(openaiKey)
  const [localAnthropic, setLocalAnthropic] = useState(anthropicKey)
  const [open, setOpen] = useState(false)
  const [createTagDialogOpen, setCreateTagDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'general' | 'tags'>('general')
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const customTags = tags.filter((tag) => !tag.isDefault)

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalOpenAI(openaiKey)
      setLocalAnthropic(anthropicKey)
    }
    setOpen(newOpen)
  }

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
      alert('Export Failed', 'Could not export conversations. Please try again.')
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const count = await importConversations(text)
      await loadConversations()
      alert('Import Successful', `Imported ${count} conversation(s) successfully.`)
    } catch (error) {
      alert('Import Failed', 'Invalid file format. Please select a valid export file.')
    }

    e.target.value = ''
  }

  const handleEditTag = (tagId: string) => {
    const tag = tags.find((t) => t.id === tagId)
    if (!tag) return
    setEditingTagId(tagId)
    setEditName(tag.name)
    setEditColor(tag.color)
  }

  const handleSaveTagEdit = async (tagId: string) => {
    if (!editName.trim()) return
    await updateTag(tagId, { name: editName.trim(), color: editColor })
    setEditingTagId(null)
  }

  const handleCancelTagEdit = () => {
    setEditingTagId(null)
    setEditName('')
    setEditColor('')
  }

  const handleDeleteTag = async (tagId: string, tagName: string) => {
    // Check usage count
    const usageCount = await db.messages.where('tagId').equals(tagId).count()

    if (usageCount > 0) {
      confirm(
        'Delete Tag',
        `Tag "${tagName}" is used in ${usageCount} node${usageCount === 1 ? '' : 's'}. Delete tag and remove from all nodes?`,
        async () => {
          await db.messages.where('tagId').equals(tagId).modify({ tagId: null })
          await deleteTag(tagId)
        },
        'Delete',
        'Cancel'
      )
    } else {
      confirm(
        'Delete Tag',
        `Delete tag "${tagName}"?`,
        async () => {
          await deleteTag(tagId)
        },
        'Delete',
        'Cancel'
      )
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = customTags.findIndex((tag) => tag.id === active.id)
      const newIndex = customTags.findIndex((tag) => tag.id === over.id)

      const defaultTags = tags.filter((tag) => tag.isDefault)
      const reorderedCustomTags = arrayMove(customTags, oldIndex, newIndex)

      reorderTags([...defaultTags, ...reorderedCustomTags])
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 border-b">
          <Button
            variant={activeTab === 'general' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('general')}
          >
            General
          </Button>
          <Button
            variant={activeTab === 'tags' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('tags')}
          >
            <TagIcon className="mr-1 h-3 w-3" />
            Tags
          </Button>
        </div>

        {activeTab === 'general' && (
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
        )}

        {activeTab === 'tags' && (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Default Tags</h3>
              </div>
              <div className="space-y-1 rounded-lg border p-2">
                {tags
                  .filter((tag) => tag.isDefault)
                  .map((tag) => (
                    <div
                      key={tag.id}
                      className="flex items-center justify-between rounded p-2 hover:bg-accent"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: tag.color }}
                        />
                        <span className="text-sm">{tag.name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">🔒</div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Custom Tags</h3>
                <Button size="sm" onClick={() => setCreateTagDialogOpen(true)}>
                  <TagIcon className="mr-1 h-3 w-3" />
                  New Tag
                </Button>
              </div>
              <div className="space-y-1 rounded-lg border p-2">
                {customTags.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No custom tags yet
                  </p>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={customTags.map((t) => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {customTags.map((tag) => (
                        <SortableTagItem
                          key={tag.id}
                          tag={tag}
                          isEditing={editingTagId === tag.id}
                          editName={editName}
                          editColor={editColor}
                          onEditStart={() => handleEditTag(tag.id)}
                          onEditSave={() => handleSaveTagEdit(tag.id)}
                          onEditCancel={handleCancelTagEdit}
                          onEditNameChange={setEditName}
                          onEditColorChange={setEditColor}
                          onDelete={() => handleDeleteTag(tag.id, tag.name)}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                )}
              </div>
            </div>
          </div>
        )}

        <CreateTagDialog
          open={createTagDialogOpen}
          onOpenChange={setCreateTagDialogOpen}
        />
      </DialogContent>
    </Dialog>
  )
}
