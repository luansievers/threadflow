import { db } from './db'
import type { Conversation, MessageNode, Tag } from '@/types'

export interface ExportData {
  version: 2
  exportedAt: string
  tags: Tag[]
  conversations: Array<{
    conversation: Conversation
    messages: MessageNode[]
  }>
}

export async function exportAllConversations(): Promise<string> {
  const conversations = await db.conversations.toArray()
  const allMessages: MessageNode[] = []

  const data: ExportData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    tags: [],
    conversations: [],
  }

  for (const conv of conversations) {
    const messages = await db.messages.where('conversationId').equals(conv.id).toArray()
    allMessages.push(...messages)
    data.conversations.push({ conversation: conv, messages })
  }

  // Collect unique tag IDs used in messages
  const usedTagIds = new Set(
    allMessages
      .map((m) => m.tagId)
      .filter((id): id is string => id != null)
  )

  // Export only tags that are actually used
  if (usedTagIds.size > 0) {
    const tags = await db.tags.bulkGet([...usedTagIds])
    data.tags = tags.filter((t): t is Tag => t != null)
  }

  return JSON.stringify(data, null, 2)
}

export async function exportConversation(conversationId: string): Promise<string> {
  const conversation = await db.conversations.get(conversationId)
  if (!conversation) throw new Error('Conversation not found')

  const messages = await db.messages.where('conversationId').equals(conversationId).toArray()

  const data: ExportData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    tags: [],
    conversations: [{ conversation, messages }],
  }

  // Collect unique tag IDs used in messages
  const usedTagIds = new Set(
    messages
      .map((m) => m.tagId)
      .filter((id): id is string => id != null)
  )

  // Export only tags that are actually used
  if (usedTagIds.size > 0) {
    const tags = await db.tags.bulkGet([...usedTagIds])
    data.tags = tags.filter((t): t is Tag => t != null)
  }

  return JSON.stringify(data, null, 2)
}

interface LegacyExportData {
  version: 1
  exportedAt: string
  conversations: Array<{
    conversation: Conversation
    messages: MessageNode[]
  }>
}

export async function importConversations(jsonString: string): Promise<number> {
  const data = JSON.parse(jsonString) as ExportData | LegacyExportData

  if (data.version !== 1 && data.version !== 2) {
    throw new Error('Unsupported export version')
  }

  // Handle legacy version 1 (no tags)
  const exportData: ExportData = data.version === 1
    ? { ...data, tags: [], version: 2 }
    : data

  // Smart merge tags: reuse existing if same name+color, else create new
  const tagIdMap = new Map<string, string>()

  if (exportData.tags && exportData.tags.length > 0) {
    const existingTags = await db.tags.toArray()

    for (const importedTag of exportData.tags) {
      const existingMatch = existingTags.find(
        (t) => t.name === importedTag.name && t.color === importedTag.color
      )

      if (existingMatch) {
        // Reuse existing tag
        tagIdMap.set(importedTag.id, existingMatch.id)
      } else {
        // Create new tag
        const newTagId = crypto.randomUUID()
        await db.tags.add({
          ...importedTag,
          id: newTagId,
          createdAt: new Date(importedTag.createdAt),
        })
        tagIdMap.set(importedTag.id, newTagId)
      }
    }
  }

  let imported = 0
  for (const { conversation, messages } of exportData.conversations) {
    // Generate new IDs to avoid conflicts
    const newConvId = crypto.randomUUID()
    const msgIdMap = new Map<string, string>()

    await db.conversations.add({
      ...conversation,
      id: newConvId,
      createdAt: new Date(conversation.createdAt),
      updatedAt: new Date(conversation.updatedAt),
    })

    for (const msg of messages) {
      const newMsgId = crypto.randomUUID()
      msgIdMap.set(msg.id, newMsgId)
    }

    for (const msg of messages) {
      await db.messages.add({
        ...msg,
        id: msgIdMap.get(msg.id)!,
        conversationId: newConvId,
        parentId: msg.parentId ? msgIdMap.get(msg.parentId) || null : null,
        tagId: msg.tagId ? tagIdMap.get(msg.tagId) || null : null,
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
