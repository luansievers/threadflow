import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SendHorizonal, X } from 'lucide-react'

interface InlineInputProps {
  position: { x: number; y: number }
  onSubmit: (content: string) => void
  onCancel: () => void
}

export function InlineInput({ position, onSubmit, onCancel }: InlineInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    const trimmed = value.trim()
    if (trimmed) {
      onSubmit(trimmed)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    } else if (e.key === 'Escape') {
      onCancel()
    }
  }

  return (
    <div
      className="absolute z-50 flex items-center gap-1 rounded-lg border bg-background p-2 shadow-lg"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, 10px)',
      }}
    >
      <Input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Branch from here..."
        className="w-64"
      />
      <Button size="icon" variant="ghost" onClick={handleSubmit} disabled={!value.trim()}>
        <SendHorizonal className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" onClick={onCancel}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
