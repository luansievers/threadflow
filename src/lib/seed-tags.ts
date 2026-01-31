import { db } from '@/lib/db'
import type { Tag } from '@/types'

const DEFAULT_TAGS: Omit<Tag, 'id' | 'createdAt'>[] = [
  { name: 'Promising', color: '#10b981', isDefault: true },
  { name: 'Dead end', color: '#ef4444', isDefault: true },
  { name: 'Needs review', color: '#f59e0b', isDefault: true },
  { name: 'Approved', color: '#3b82f6', isDefault: true },
]

let seeding = false
let seeded = false

export async function seedDefaultTags(): Promise<void> {
  // Prevent concurrent executions
  if (seeding || seeded) return
  seeding = true

  try {
    const allTags = await db.tags.toArray()
    const existingDefaultTags = allTags.filter((tag) => tag.isDefault)

    // Check if we have all default tags by name
    const existingNames = new Set(existingDefaultTags.map((t) => t.name))
    const missingTags = DEFAULT_TAGS.filter((tag) => !existingNames.has(tag.name))

    if (missingTags.length > 0) {
      const tagsToInsert: Tag[] = missingTags.map((tag) => ({
        ...tag,
        id: crypto.randomUUID(),
        createdAt: new Date(),
      }))

      await db.tags.bulkAdd(tagsToInsert)
      console.log(`Seeded ${tagsToInsert.length} default tags`)
    }

    seeded = true
  } catch (error) {
    console.error('Error seeding default tags:', error)
  } finally {
    seeding = false
  }
}
