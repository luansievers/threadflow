import { memo, useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { cn } from '@/lib/utils'
import { Plus, SendHorizonal, X as XIcon, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useTagStore } from '@/store/tag-store'
import { getTextColorForBackground } from '@/lib/color-utils'

export interface MessageNodeData {
  role: 'user' | 'assistant'
  content: string
  model?: string
  tagId?: string | null
  isWaitingResponse?: boolean
  isHighlighted?: boolean
  onSelect?: () => void
  onBranch?: (content: string) => void
  onCancelBranch?: () => void
  onRemoveTag?: () => void
  onTagClick?: () => void
  showBranchInput?: boolean
}

type MessageNodeProps = NodeProps & {
  data: MessageNodeData
}

export const MessageNode = memo(function MessageNode({
  data,
  selected,
}: MessageNodeProps) {
  const [hovered, setHovered] = useState(false)
  const [branchInput, setBranchInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const { tags } = useTagStore()

  const isUser = data.role === 'user'
  const isAssistant = data.role === 'assistant'
  const tag = data.tagId ? tags.find((t) => t.id === data.tagId) : null

  useEffect(() => {
    if (data.showBranchInput) {
      inputRef.current?.focus()
    }
  }, [data.showBranchInput])

  const handleBranchSubmit = () => {
    const trimmed = branchInput.trim()
    if (trimmed && data.onBranch) {
      data.onBranch(trimmed)
      setBranchInput('')
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleBranchSubmit()
    } else if (e.key === 'Escape') {
      data.onCancelBranch?.()
      setBranchInput('')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'relative max-w-[400px] rounded-lg p-3 shadow-sm transition-all',
          tag ? 'border-2' : 'border',
          isUser
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-green-500 bg-green-500/10',
          selected && 'ring-4 ring-primary ring-offset-2 shadow-lg shadow-primary/50',
          data.isHighlighted && 'animate-pulse ring-2 ring-yellow-400'
        )}
        style={tag ? { borderColor: tag.color } : undefined}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <Handle
          type="target"
          position={Position.Left}
          className="!bg-muted-foreground"
        />

        {tag && (
          <Badge
            className="group absolute -top-2 right-2 cursor-pointer border-none px-2 py-0.5 text-xs transition-all hover:opacity-80"
            style={{
              backgroundColor: tag.color,
              color: getTextColorForBackground(tag.color),
            }}
            onClick={(e) => {
              e.stopPropagation()
              data.onTagClick?.()
            }}
          >
            {tag.name}
            <button
              className="ml-1 inline-flex items-center opacity-70 hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation()
                data.onRemoveTag?.()
              }}
            >
              <XIcon className="h-3 w-3" />
            </button>
          </Badge>
        )}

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

        {data.isWaitingResponse && (
          <div className="absolute -right-3 top-1/2 -translate-y-1/2">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          </div>
        )}

        {isAssistant && hovered && !data.showBranchInput && data.onSelect && (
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

      {data.showBranchInput && (
        <div className="flex items-center gap-1 rounded-lg border bg-background p-2 shadow-lg">
          <Input
            ref={inputRef}
            value={branchInput}
            onChange={(e) => setBranchInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Branch from here..."
            className="w-64"
          />
          <Button
            size="icon"
            variant="ghost"
            onClick={handleBranchSubmit}
            disabled={!branchInput.trim()}
          >
            <SendHorizonal className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              data.onCancelBranch?.()
              setBranchInput('')
            }}
          >
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
})
