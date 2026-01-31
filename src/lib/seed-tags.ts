import { db } from '@/lib/db'
import type { Tag } from '@/types'

const DEFAULT_TAGS: Omit<Tag, 'id' | 'createdAt'>[] = [
  { name: 'Promising', color: '#10b981', isDefault: true },
  { name: 'Dead end', color: '#ef4444', isDefault: true },
  { name: 'Needs review', color: '#f59e0b', isDefault: true },
  { name: 'Approved', color: '#3b82f6', isDefault: true },
]

export async function seedDefaultTags(): Promise<void> {
  try {
    const allTags = await db.tags.toArray()
    const existingDefaultTags = allTags.filter((tag) => tag.isDefault)

    if (existingDefaultTags.length === 0) {
      const tagsToInsert: Tag[] = DEFAULT_TAGS.map((tag) => ({
        ...tag,
        id: crypto.randomUUID(),
        createdAt: new Date(),
      }))

      await db.tags.bulkAdd(tagsToInsert)
      console.log('Default tags seeded successfully')
    }
  } catch (error) {
    console.error('Error seeding default tags:', error)
  }
}
