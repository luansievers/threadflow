import { useState } from 'react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useConversationStore } from '@/store/conversation-store'
import { MessageSquare } from 'lucide-react'

interface SearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchModal({ open, onOpenChange }: SearchModalProps) {
  const { conversations, nodes, selectConversation, selectNode } = useConversationStore()
  const [search, setSearch] = useState('')

  // Filter nodes by content
  const filteredNodes = nodes.filter((node) =>
    node.content.toLowerCase().includes(search.toLowerCase())
  )

  // Filter conversations by title
  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelectConversation = (id: string) => {
    selectConversation(id)
    onOpenChange(false)
  }

  const handleSelectNode = (id: string) => {
    selectNode(id)
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search conversations and messages..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {filteredConversations.length > 0 && (
          <CommandGroup heading="Conversations">
            {filteredConversations.map((conv) => (
              <CommandItem
                key={conv.id}
                onSelect={() => handleSelectConversation(conv.id)}
              >
                <MessageSquare className="mr-2 h-4 w-4" />
                {conv.title}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredNodes.length > 0 && search.length > 0 && (
          <CommandGroup heading="Messages">
            {filteredNodes.slice(0, 10).map((node) => (
              <CommandItem
                key={node.id}
                onSelect={() => handleSelectNode(node.id)}
              >
                <span className="mr-2 text-xs text-muted-foreground">
                  {node.role === 'user' ? 'You' : 'AI'}:
                </span>
                <span className="truncate">{node.content.slice(0, 100)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
