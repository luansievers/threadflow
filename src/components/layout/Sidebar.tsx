import { useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Plus, MessageSquare, Trash2 } from 'lucide-react'
import { useConversationStore } from '@/store/conversation-store'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const {
    conversations,
    currentConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
  } = useConversationStore()

  const handleNew = useCallback(async () => {
    await createConversation()
  }, [createConversation])

  const handleDelete = useCallback(
    async (e: React.MouseEvent, id: string) => {
      e.stopPropagation()
      if (confirm('Delete this conversation?')) {
        await deleteConversation(id)
      }
    },
    [deleteConversation]
  )

  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/30">
      <div className="p-2">
        <Button onClick={handleNew} className="w-full" variant="outline">
          <Plus className="mr-2 h-4 w-4" />
          New Conversation
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-1 p-2">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={cn(
                'group flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                conv.id === currentConversationId && 'bg-muted'
              )}
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{conv.title}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                onClick={(e) => handleDelete(e, conv.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </button>
          ))}

          {conversations.length === 0 && (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              No conversations yet
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
