import { useState } from 'react'
import { Plus, Tag as TagIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTagStore } from '@/store/tag-store'
import { cn } from '@/lib/utils'

interface TagPickerProps {
  onSelectTag: (tagId: string, applyToDescendants: boolean) => void
  onCreateTag: () => void
  currentTagId?: string | null
}

export function TagPicker({ onSelectTag, onCreateTag, currentTagId }: TagPickerProps) {
  const { tags } = useTagStore()
  const [applyToDescendants, setApplyToDescendants] = useState(false)

  const defaultTags = tags.filter((tag) => tag.isDefault)
  const customTags = tags.filter((tag) => !tag.isDefault).sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="w-64 rounded-lg border bg-background p-2 shadow-lg">
      <div className="mb-2 flex items-center gap-2 border-b pb-2">
        <TagIcon className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">Select Tag</span>
      </div>

      <div className="max-h-64 space-y-1 overflow-y-auto">
        {defaultTags.length > 0 && (
          <>
            {defaultTags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => onSelectTag(tag.id, applyToDescendants)}
                className={cn(
                  'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
                  currentTagId === tag.id && 'bg-accent'
                )}
              >
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                <span>{tag.name}</span>
              </button>
            ))}
            {customTags.length > 0 && <div className="my-2 border-t" />}
          </>
        )}

        {customTags.map((tag) => (
          <button
            key={tag.id}
            onClick={() => onSelectTag(tag.id, applyToDescendants)}
            className={cn(
              'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
              currentTagId === tag.id && 'bg-accent'
            )}
          >
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: tag.color }}
            />
            <span>{tag.name}</span>
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-2 border-t pt-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={applyToDescendants}
            onChange={(e) => setApplyToDescendants(e.target.checked)}
            className="h-3 w-3"
          />
          Apply to descendants
        </label>

        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-xs"
          onClick={onCreateTag}
        >
          <Plus className="mr-1 h-3 w-3" />
          Create new tag
        </Button>
      </div>
    </div>
  )
}
