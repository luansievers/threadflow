export interface Conversation {
  id: string
  title: string
  createdAt: Date
  updatedAt: Date
}

export interface MessageNode {
  id: string
  conversationId: string
  parentId: string | null
  role: 'user' | 'assistant'
  content: string
  model?: string
  tagId?: string | null
  createdAt: Date
  position: { x: number; y: number }
}

export interface Tag {
  id: string
  name: string
  color: string
  isDefault: boolean
  createdAt: Date
}

export type AIModel = 'gpt-4o' | 'gpt-4-turbo' | 'claude-3-5-sonnet' | 'claude-3-opus'

export interface Settings {
  id: string
  openaiKey?: string
  anthropicKey?: string
  defaultModel: AIModel
  theme: 'light' | 'dark'
}
