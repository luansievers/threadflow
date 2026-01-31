import { useEffect, useRef } from 'react'
import { Canvas } from '@/components/canvas/Canvas'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { SearchModal } from '@/components/search/SearchModal'
import { useConversationStore } from '@/store/conversation-store'
import { useTagStore } from '@/store/tag-store'
import { useUIStore } from '@/store/ui-store'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { AlertDialogProvider } from '@/hooks/useAlertDialog'
import { seedDefaultTags } from '@/lib/seed-tags'
import { cn } from '@/lib/utils'

function App() {
  const { loadConversations } = useConversationStore()
  const { loadTags } = useTagStore()
  const { theme, sidebarOpen } = useUIStore()
  const { searchOpen, setSearchOpen } = useKeyboardShortcuts()
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    const initializeApp = async () => {
      await seedDefaultTags()
      await Promise.all([loadConversations(), loadTags()])
    }
    initializeApp()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />
      <AlertDialogProvider />
    </div>
  )
}

export default App
