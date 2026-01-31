import Dexie, { type EntityTable } from 'dexie'
import type { Conversation, MessageNode, Settings, Tag } from '@/types'

const db = new Dexie('ThreadFlowDB') as Dexie & {
  conversations: EntityTable<Conversation, 'id'>
  messages: EntityTable<MessageNode, 'id'>
  settings: EntityTable<Settings, 'id'>
  tags: EntityTable<Tag, 'id'>
}

// Version 1: Initial schema
db.version(1).stores({
  conversations: 'id, createdAt, updatedAt',
  messages: 'id, conversationId, parentId, createdAt',
  settings: 'id',
})

// Version 2: Add tags table and tagId to messages
db.version(2).stores({
  conversations: 'id, createdAt, updatedAt',
  messages: 'id, conversationId, parentId, createdAt, tagId',
  settings: 'id',
  tags: 'id, isDefault, createdAt',
})

export { db }
