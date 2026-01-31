import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTagStore } from '@/store/tag-store'
import { getContrastRatio, meetsWCAGAA, findSimilarColor } from '@/lib/color-utils'

interface CreateTagDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onTagCreated?: (tagId: string) => void
}

const PRESET_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#eab308', // yellow
  '#84cc16', // lime
  '#22c55e', // green
  '#10b981', // emerald
  '#14b8a6', // teal
  '#06b6d4', // cyan
  '#0ea5e9', // sky
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#d946ef', // fuchsia
  '#ec4899', // pink
]

export function CreateTagDialog({ open, onOpenChange, onTagCreated }: CreateTagDialogProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [customColor, setCustomColor] = useState('')
  const { createTag, tags } = useTagStore()

  const handleCreate = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) return

    const finalColor = customColor || color
    const tag = await createTag(trimmedName, finalColor)
    onTagCreated?.(tag.id)
    handleClose()
  }

  const handleClose = () => {
    setName('')
    setColor(PRESET_COLORS[0])
    setCustomColor('')
    onOpenChange(false)
  }

  const nameExists = tags.some((tag) => tag.name.toLowerCase() === name.trim().toLowerCase())
  const isValidHex = customColor ? /^#[0-9A-F]{6}$/i.test(customColor) : true
  const finalColor = customColor || color
  const showContrastWarning = isValidHex && !meetsWCAGAA(finalColor, '#ffffff')
  const contrastRatio = isValidHex ? getContrastRatio(finalColor, '#ffffff') : 0
  const similarTag = isValidHex ? findSimilarColor(finalColor, tags) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Tag</DialogTitle>
          <DialogDescription>Add a custom tag to organize your conversation nodes</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="tag-name">Tag name</Label>
            <Input
              id="tag-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Architecture"
              autoFocus
            />
            {nameExists && (
              <p className="text-xs text-destructive">A tag with this name already exists</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="grid grid-cols-8 gap-2">
              {PRESET_COLORS.map((presetColor) => (
                <button
                  key={presetColor}
                  type="button"
                  className="h-8 w-8 rounded border-2 transition-all hover:scale-110"
                  style={{
                    backgroundColor: presetColor,
                    borderColor: color === presetColor && !customColor ? '#000' : 'transparent',
                  }}
                  onClick={() => {
                    setColor(presetColor)
                    setCustomColor('')
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="custom-color">Custom color (hex)</Label>
            <div className="flex gap-2">
              <Input
                id="custom-color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                placeholder="#3b82f6"
                maxLength={7}
              />
              {customColor && isValidHex && (
                <div
                  className="h-10 w-10 rounded border"
                  style={{ backgroundColor: customColor }}
                />
              )}
            </div>
            {customColor && !isValidHex && (
              <p className="text-xs text-destructive">Invalid hex color format</p>
            )}
            {showContrastWarning && (
              <p className="text-xs text-yellow-600">
                Low contrast ({contrastRatio.toFixed(1)}:1). WCAG AA requires 4.5:1. White text may be
                hard to read.
              </p>
            )}
            {similarTag && (
              <p className="text-xs text-yellow-600">
                Similar to "{similarTag}". Consider choosing a different color.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!name.trim() || nameExists || (!!customColor && !isValidHex)}
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

