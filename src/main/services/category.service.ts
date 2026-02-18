import { eq } from 'drizzle-orm'
import { getDb } from '../db'
import { categories } from '../db/schema'
import { Category, CreateCategoryDto } from '../../shared/types'

export const categoryService = {
  findAll(): Category[] {
    const db = getDb()
    return db.select().from(categories).all() as Category[]
  },

  create(dto: CreateCategoryDto): Category {
    const db = getDb()
    return db.insert(categories).values(dto).returning().get() as Category
  },

  update(id: number, dto: Partial<CreateCategoryDto>): Category {
    const db = getDb()
    return db
      .update(categories)
      .set(dto as any)
      .where(eq(categories.id, id))
      .returning()
      .get() as Category
  },

  delete(id: number): void {
    const db = getDb()
    db.delete(categories).where(eq(categories.id, id)).run()
  }
}
