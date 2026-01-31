import { sendOpenAIMessage, type ChatMessage } from './openai'
import type { AIModel, MessageNode } from '@/types'

export interface AIService {
  sendMessage: (
    messages: ChatMessage[],
    apiKey: string,
    model: AIModel
  ) => Promise<{ content: string; model: string }>
}

export function buildChatHistory(
  nodes: MessageNode[],
  targetNodeId: string
): ChatMessage[] {
  const messages: ChatMessage[] = []

  // Build path from root to target node
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))
  const path: MessageNode[] = []

  let current = nodeMap.get(targetNodeId)
  while (current) {
    path.unshift(current)
    current = current.parentId ? nodeMap.get(current.parentId) : undefined
  }

  for (const node of path) {
    messages.push({
      role: node.role,
      content: node.content,
    })
  }

  return messages
}

export async function sendAIMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: AIModel
): Promise<{ content: string; model: string }> {
  if (model.startsWith('gpt')) {
    return sendOpenAIMessage(messages, apiKey, model)
  }

  throw new Error(`Unsupported model: ${model}`)
}

export type { ChatMessage }
