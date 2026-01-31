import { create } from 'zustand'
import type { Tag } from '@/types'
import { db } from '@/lib/db'

interface TagState {
  tags: Tag[]

  // Actions
  loadTags: () => Promise<void>
  createTag: (name: string, color: string) => Promise<Tag>
  updateTag: (id: string, updates: Partial<Omit<Tag, 'id' | 'createdAt'>>) => Promise<void>
  deleteTag: (id: string) => Promise<void>
  reorderTags: (newOrder: Tag[]) => void
}

export const useTagStore = create<TagState>((set) => ({
  tags: [],

  loadTags: async () => {
    const tags = await db.tags.orderBy('createdAt').toArray()
    set({ tags })
  },

  createTag: async (name: string, color: string) => {
    const id = crypto.randomUUID()
    const tag: Tag = {
      id,
      name,
      color,
      isDefault: false,
      createdAt: new Date(),
    }
    await db.tags.add(tag)
    set((state) => ({
      tags: [...state.tags, tag],
    }))
    return tag
  },

  updateTag: async (id: string, updates: Partial<Omit<Tag, 'id' | 'createdAt'>>) => {
    await db.tags.update(id, updates)
    set((state) => ({
      tags: state.tags.map((tag) => (tag.id === id ? { ...tag, ...updates } : tag)),
    }))
  },

  deleteTag: async (id: string) => {
    await db.tags.delete(id)
    set((state) => ({
      tags: state.tags.filter((tag) => tag.id !== id),
    }))
  },

  reorderTags: (newOrder: Tag[]) => {
    set({ tags: newOrder })
  },
}))
