import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'

export interface MessageNodeData {
  role: 'user' | 'assistant'
  content: string
  model?: string
}

type MessageNodeProps = NodeProps & {
  data: MessageNodeData
}

export const MessageNode = memo(function MessageNode({
  data,
  selected,
}: MessageNodeProps) {
  const isUser = data.role === 'user'

  return (
    <div
      className={cn(
        'max-w-[400px] rounded-lg border p-3 shadow-sm',
        isUser
          ? 'border-blue-500 bg-blue-500/10'
          : 'border-green-500 bg-green-500/10',
        selected && 'ring-2 ring-primary'
      )}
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
    </div>
  )
})
