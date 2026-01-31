import { useEffect, useState } from 'react'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'

export function useKeyboardShortcuts() {
  const { createConversation } = useConversationStore()
  const { toggleSidebar } = useUIStore()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + J: New conversation
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault()
        createConversation()
      }

      // Cmd/Ctrl + /: Toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        toggleSidebar()
      }

      // Cmd/Ctrl + K: Open search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createConversation, toggleSidebar])

  return { searchOpen, setSearchOpen }
}
