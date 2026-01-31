import { create } from 'zustand'
import type { Conversation, MessageNode, AIModel } from '@/types'
import { db } from '@/lib/db'

interface ConversationState {
  conversations: Conversation[]
  currentConversationId: string | null
  nodes: MessageNode[]
  selectedNodeId: string | null
  selectedModel: AIModel
  isLoading: boolean

  // Actions
  loadConversations: () => Promise<void>
  createConversation: (title?: string) => Promise<string>
  selectConversation: (id: string) => Promise<void>
  deleteConversation: (id: string) => Promise<void>
  renameConversation: (id: string, newTitle: string) => Promise<void>

  addMessage: (message: Omit<MessageNode, 'id' | 'createdAt'>) => Promise<MessageNode>
  selectNode: (id: string | null) => void
  setModel: (model: AIModel) => void
  setLoading: (loading: boolean) => void

  // Tag operations
  applyTag: (nodeId: string, tagId: string, applyToDescendants?: boolean) => Promise<string[]>
  removeTag: (nodeId: string, removeFromDescendants?: boolean) => Promise<string[]>
}

export const useConversationStore = create<ConversationState>((set) => ({
  conversations: [],
  currentConversationId: null,
  nodes: [],
  selectedNodeId: null,
  selectedModel: 'gpt-4o',
  isLoading: false,

  loadConversations: async () => {
    const conversations = await db.conversations.orderBy('updatedAt').reverse().toArray()
    set({ conversations })
  },

  createConversation: async (title = 'New Conversation') => {
    const id = crypto.randomUUID()
    const conversation: Conversation = {
      id,
      title,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    await db.conversations.add(conversation)
    set((state) => ({
      conversations: [conversation, ...state.conversations],
      currentConversationId: id,
      nodes: [],
      selectedNodeId: null,
    }))
    return id
  },

  selectConversation: async (id: string) => {
    const nodes = await db.messages.where('conversationId').equals(id).toArray()
    set({ currentConversationId: id, nodes, selectedNodeId: null })
  },

  deleteConversation: async (id: string) => {
    await db.conversations.delete(id)
    await db.messages.where('conversationId').equals(id).delete()
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== id),
      currentConversationId: state.currentConversationId === id ? null : state.currentConversationId,
      nodes: state.currentConversationId === id ? [] : state.nodes,
    }))
  },

  renameConversation: async (id: string, newTitle: string) => {
    const trimmed = newTitle.trim()
    if (!trimmed) return

    await db.conversations.update(id, {
      title: trimmed,
      updatedAt: new Date(),
    })

    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, title: trimmed, updatedAt: new Date() } : c
      ),
    }))
  },

  addMessage: async (message) => {
    const id = crypto.randomUUID()
    const newMessage: MessageNode = {
      ...message,
      id,
      createdAt: new Date(),
    }
    await db.messages.add(newMessage)

    // Update conversation timestamp
    await db.conversations.update(message.conversationId, {
      updatedAt: new Date(),
    })

    set((state) => ({
      nodes: [...state.nodes, newMessage],
      selectedNodeId: id,
    }))
    return newMessage
  },

  selectNode: (id) => set({ selectedNodeId: id }),
  setModel: (model) => set({ selectedModel: model }),
  setLoading: (loading) => set({ isLoading: loading }),

  applyTag: async (nodeId, tagId, applyToDescendants = false) => {
    if (!applyToDescendants) {
      await db.messages.update(nodeId, { tagId })
      set((state) => ({
        nodes: state.nodes.map((node) => (node.id === nodeId ? { ...node, tagId } : node)),
      }))
      return [nodeId]
    }

    // Get all descendant nodes
    const state = useConversationStore.getState()
    const getDescendants = (id: string): string[] => {
      const children = state.nodes.filter((n) => n.parentId === id)
      return [
        ...children.map((c) => c.id),
        ...children.flatMap((c) => getDescendants(c.id)),
      ]
    }

    const nodeIds = [nodeId, ...getDescendants(nodeId)]

    // Bulk update in database
    await Promise.all(nodeIds.map((id) => db.messages.update(id, { tagId })))

    // Update state
    set((state) => ({
      nodes: state.nodes.map((node) => (nodeIds.includes(node.id) ? { ...node, tagId } : node)),
    }))

    return nodeIds
  },

  removeTag: async (nodeId, removeFromDescendants = false) => {
    if (!removeFromDescendants) {
      await db.messages.update(nodeId, { tagId: null })
      set((state) => ({
        nodes: state.nodes.map((node) => (node.id === nodeId ? { ...node, tagId: null } : node)),
      }))
      return [nodeId]
    }

    // Get all descendant nodes
    const state = useConversationStore.getState()
    const getDescendants = (id: string): string[] => {
      const children = state.nodes.filter((n) => n.parentId === id)
      return [
        ...children.map((c) => c.id),
        ...children.flatMap((c) => getDescendants(c.id)),
      ]
    }

    const nodeIds = [nodeId, ...getDescendants(nodeId)]

    // Bulk update in database
    await Promise.all(nodeIds.map((id) => db.messages.update(id, { tagId: null })))

    // Update state
    set((state) => ({
      nodes: state.nodes.map((node) =>
        nodeIds.includes(node.id) ? { ...node, tagId: null } : node
      ),
    }))

    return nodeIds
  },
}))
