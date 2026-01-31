import { useEffect } from 'react'
import { Canvas } from '@/components/canvas/Canvas'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { SearchModal } from '@/components/search/SearchModal'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { cn } from '@/lib/utils'

function App() {
  const { loadConversations } = useConversationStore()
  const { theme, sidebarOpen } = useUIStore()
  const { searchOpen, setSearchOpen } = useKeyboardShortcuts()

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
      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}

export default App
