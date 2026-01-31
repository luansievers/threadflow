import { useEffect } from 'react'
import { useConversationStore } from '@/store/conversation-store'
import { useUIStore } from '@/store/ui-store'

export function useKeyboardShortcuts() {
  const { createConversation } = useConversationStore()
  const { toggleSidebar } = useUIStore()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + Shift + N: New conversation
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'N') {
        e.preventDefault()
        createConversation()
      }

      // Cmd/Ctrl + /: Toggle sidebar
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createConversation, toggleSidebar])
}
