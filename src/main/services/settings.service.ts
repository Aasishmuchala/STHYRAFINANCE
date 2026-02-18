import { eq, and } from 'drizzle-orm'
import { getDb } from '../db'
import { settings, budgets, categories } from '../db/schema'
import { AppSettings, Budget, CreateBudgetDto } from '../../shared/types'

export const settingsService = {
  getSettings(): AppSettings {
    const db = getDb()
    const rows = db.select().from(settings).all()
    const map: Record<string, string> = {}
    for (const row of rows as any[]) {
      map[row.key] = row.value
    }
    return {
      currency: map.currency || 'INR',
      syncApiUrl: map.syncApiUrl || '',
      syncApiKey: map.syncApiKey || '',
      lastSyncAt: map.lastSyncAt || ''
    }
  },

  saveSettings(partial: Partial<AppSettings>): void {
    const db = getDb()
    for (const [key, value] of Object.entries(partial)) {
      if (value === undefined) continue
      db
        .insert(settings)
        .values({ key, value: String(value) })
        .onConflictDoUpdate({ target: settings.key, set: { value: String(value) } })
        .run()
    }
  },

  getSetting(key: string): string {
    const db = getDb()
    const row = db.select().from(settings).where(eq(settings.key, key)).get() as any
    return row?.value ?? ''
  },

  setSetting(key: string, value: string): void {
    const db = getDb()
    db
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run()
  }
}

export const budgetService = {
  findByMonth(month: string): Budget[] {
    const db = getDb()
    return db
      .select({
        id: budgets.id,
        categoryId: budgets.categoryId,
        categoryName: categories.name,
        month: budgets.month,
        amount: budgets.amount
      })
      .from(budgets)
      .leftJoin(categories, eq(budgets.categoryId, categories.id))
      .where(eq(budgets.month, month))
      .all() as Budget[]
  },

  upsert(dto: CreateBudgetDto): Budget {
    const db = getDb()
    db
      .insert(budgets)
      .values(dto)
      .onConflictDoUpdate({
        target: [budgets.categoryId, budgets.month],
        set: { amount: dto.amount }
      })
      .run()
    const row = db
      .select({
        id: budgets.id,
        categoryId: budgets.categoryId,
        categoryName: categories.name,
        month: budgets.month,
        amount: budgets.amount
      })
      .from(budgets)
      .leftJoin(categories, eq(budgets.categoryId, categories.id))
      .where(and(eq(budgets.categoryId, dto.categoryId), eq(budgets.month, dto.month)))
      .get()
    return row as Budget
  }
}
