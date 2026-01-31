import { SettingsModal } from '@/components/settings/SettingsModal'
import { ModelSelector } from '@/components/canvas/ModelSelector'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { PanelLeftClose, PanelLeft } from 'lucide-react'
import { useUIStore } from '@/store/ui-store'

export function Header() {
  const { sidebarOpen, toggleSidebar } = useUIStore()

  return (
    <header className="flex h-14 items-center justify-between border-b px-4">
      <div className="flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={toggleSidebar}>
                {sidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeft className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle sidebar (Cmd+/)</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <h1 className="text-lg font-semibold">ThreadFlow</h1>
      </div>
      <div className="flex items-center gap-2">
        <ModelSelector />
        <SettingsModal />
      </div>
    </header>
  )
}
