import { useEffect } from 'react'
import { Canvas } from '@/components/canvas/Canvas'
import { Header } from '@/components/layout/Header'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'
import { cn } from '@/lib/utils'

function App() {
  const { loadConversations } = useConversationStore()
  const { theme } = useUIStore()

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className={cn('flex h-screen flex-col bg-background text-foreground')}>
      <Header />
      <main className="flex-1 overflow-hidden">
        <Canvas />
      </main>
    </div>
  )
}

export default App
