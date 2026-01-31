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
