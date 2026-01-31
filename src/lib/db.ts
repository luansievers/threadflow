import Dexie, { type EntityTable } from 'dexie'
import type { Conversation, MessageNode, Settings } from '@/types'

const db = new Dexie('ThreadFlowDB') as Dexie & {
  conversations: EntityTable<Conversation, 'id'>
  messages: EntityTable<MessageNode, 'id'>
  settings: EntityTable<Settings, 'id'>
}

db.version(1).stores({
  conversations: 'id, createdAt, updatedAt',
  messages: 'id, conversationId, parentId, createdAt',
  settings: 'id',
})

export { db }
