import { memo, useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface MessageNodeData {
  role: 'user' | 'assistant'
  content: string
  model?: string
  onSelect?: () => void
}

type MessageNodeProps = NodeProps & {
  data: MessageNodeData
}

export const MessageNode = memo(function MessageNode({
  data,
  selected,
}: MessageNodeProps) {
  const [hovered, setHovered] = useState(false)
  const isUser = data.role === 'user'
  const isAssistant = data.role === 'assistant'

  return (
    <div
      className={cn(
        'relative max-w-[400px] rounded-lg border p-3 shadow-sm transition-all',
        isUser
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-green-500 bg-green-500/10',
        selected && 'ring-4 ring-primary ring-offset-2 shadow-lg shadow-primary/50'
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-muted-foreground"
      />

      <div className="mb-1 flex items-center gap-2">
        <span className={cn(
          'text-xs font-medium',
          isUser ? 'text-blue-500' : 'text-green-500'
        )}>
          {isUser ? 'You' : 'AI'}
        </span>
        {data.model && (
          <span className="text-xs text-muted-foreground">
            {data.model}
          </span>
        )}
      </div>

      <p className="whitespace-pre-wrap text-sm">{data.content}</p>

      <Handle
        type="source"
        position={Position.Right}
        className="!bg-muted-foreground"
      />

      {isAssistant && hovered && data.onSelect && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute -bottom-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full"
          onClick={(e) => {
            e.stopPropagation()
            data.onSelect?.()
          }}
        >
          <Plus className="h-3 w-3" />
        </Button>
      )}
    </div>
  )
})
