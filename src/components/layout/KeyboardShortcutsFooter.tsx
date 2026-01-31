import { getPlatformModKey } from '@/lib/utils'

interface Shortcut {
  label: string
  keys: string
}

export function KeyboardShortcutsFooter() {
  const modKey = getPlatformModKey()

  const shortcuts: Shortcut[] = [
    { label: 'New chat', keys: `${modKey}J` },
    { label: 'Toggle menu', keys: `${modKey}/` },
    { label: 'Search', keys: `${modKey}K` },
    { label: 'Add tag', keys: 'T' },
  ]

  return (
    <div className="border-t bg-muted/20 p-2">
      <div className="space-y-1.5">
        {shortcuts.map((shortcut) => (
          <div
            key={shortcut.keys}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <span className="text-muted-foreground">{shortcut.label}</span>
            <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium">
              {shortcut.keys}
            </kbd>
          </div>
        ))}
      </div>
    </div>
  )
}
