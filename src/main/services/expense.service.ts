import { eq, and, like, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { transactions, categories } from '../db/schema'
import {
  Transaction,
  CreateTransactionDto,
  TransactionFilter
} from '../../shared/types'

export const expenseService = {
  findMany(filter: TransactionFilter = {}): Transaction[] {
    const db = getDb()
    let query = db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        type: transactions.type,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        description: transactions.description,
        notes: transactions.notes,
        isRecurring: transactions.isRecurring,
        createdAt: transactions.createdAt
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))

    const conditions: ReturnType<typeof eq>[] = []

    if (filter.type) {
      conditions.push(eq(transactions.type, filter.type) as any)
    }
    if (filter.categoryId) {
      conditions.push(eq(transactions.categoryId, filter.categoryId) as any)
    }
    if (filter.month) {
      conditions.push(like(transactions.date, `${filter.month}%`) as any)
    }
    if (filter.search) {
      conditions.push(like(transactions.description, `%${filter.search}%`) as any)
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any
    }

    let finalQuery = query.orderBy(sql`${transactions.date} DESC`) as any
    if (filter.limit) {
      finalQuery = finalQuery.limit(filter.limit)
    }
    return finalQuery.all() as Transaction[]
  },

  create(dto: CreateTransactionDto): Transaction {
    const db = getDb()
    const result = db
      .insert(transactions)
      .values({
        date: dto.date,
        amount: dto.amount,
        type: dto.type,
        categoryId: dto.categoryId,
        description: dto.description,
        notes: dto.notes
      })
      .returning()
      .get()
    return result as Transaction
  },

  update(id: number, dto: Partial<CreateTransactionDto>): Transaction {
    const db = getDb()
    const result = db
      .update(transactions)
      .set(dto as any)
      .where(eq(transactions.id, id))
      .returning()
      .get()
    return result as Transaction
  },

  delete(id: number): void {
    const db = getDb()
    db.delete(transactions).where(eq(transactions.id, id)).run()
  },

  getMonthlySummary(): { month: string; income: number; expenses: number }[] {
    const db = getDb()
    return db
      .select({
        month: sql<string>`strftime('%Y-%m', ${transactions.date})`,
        income: sql<number>`SUM(CASE WHEN ${transactions.type} = 'income' THEN ${transactions.amount} ELSE 0 END)`,
        expenses: sql<number>`SUM(CASE WHEN ${transactions.type} = 'expense' THEN ${transactions.amount} ELSE 0 END)`
      })
      .from(transactions)
      .groupBy(sql`strftime('%Y-%m', ${transactions.date})`)
      .orderBy(sql`strftime('%Y-%m', ${transactions.date}) DESC`)
      .limit(12)
      .all() as { month: string; income: number; expenses: number }[]
  },

  getCategoryBreakdown(month: string): { categoryId: number; categoryName: string; color: string; total: number }[] {
    const db = getDb()
    return db
      .select({
        categoryId: categories.id,
        categoryName: categories.name,
        color: categories.color,
        total: sql<number>`SUM(${transactions.amount})`
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(eq(transactions.type, 'expense'), like(transactions.date, `${month}%`) as any))
      .groupBy(categories.id)
      .all() as { categoryId: number; categoryName: string; color: string; total: number }[]
  }
}
