import { db } from './db'
import type { Conversation, MessageNode } from '@/types'

export interface ExportData {
  version: 1
  exportedAt: string
  conversations: Array<{
    conversation: Conversation
    messages: MessageNode[]
  }>
}

export async function exportAllConversations(): Promise<string> {
  const conversations = await db.conversations.toArray()
  const data: ExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations: [],
  }

  for (const conv of conversations) {
    const messages = await db.messages.where('conversationId').equals(conv.id).toArray()
    data.conversations.push({ conversation: conv, messages })
  }

  return JSON.stringify(data, null, 2)
}

export async function exportConversation(conversationId: string): Promise<string> {
  const conversation = await db.conversations.get(conversationId)
  if (!conversation) throw new Error('Conversation not found')

  const messages = await db.messages.where('conversationId').equals(conversationId).toArray()

  const data: ExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations: [{ conversation, messages }],
  }

  return JSON.stringify(data, null, 2)
}

export async function importConversations(jsonString: string): Promise<number> {
  const data: ExportData = JSON.parse(jsonString)

  if (data.version !== 1) {
    throw new Error('Unsupported export version')
  }

  let imported = 0
  for (const { conversation, messages } of data.conversations) {
    // Generate new IDs to avoid conflicts
    const newConvId = crypto.randomUUID()
    const idMap = new Map<string, string>()

    await db.conversations.add({
      ...conversation,
      id: newConvId,
      createdAt: new Date(conversation.createdAt),
      updatedAt: new Date(conversation.updatedAt),
    })

    for (const msg of messages) {
      const newMsgId = crypto.randomUUID()
      idMap.set(msg.id, newMsgId)
    }

    for (const msg of messages) {
      await db.messages.add({
        ...msg,
        id: idMap.get(msg.id)!,
        conversationId: newConvId,
        parentId: msg.parentId ? idMap.get(msg.parentId) || null : null,
        createdAt: new Date(msg.createdAt),
      })
    }

    imported++
  }

  return imported
}

export function downloadJson(content: string, filename: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
