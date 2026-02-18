import { eq, lte, and } from 'drizzle-orm'
import { getDb } from '../db'
import { recurringTransactions, transactions } from '../db/schema'
import {
  RecurringTransaction,
  CreateRecurringDto,
  RecurringFrequency
} from '../../shared/types'
import dayjs from 'dayjs'

function calcNextRunAt(current: string, frequency: RecurringFrequency): string {
  const d = dayjs(current)
  switch (frequency) {
    case 'daily':
      return d.add(1, 'day').format('YYYY-MM-DD')
    case 'weekly':
      return d.add(1, 'week').format('YYYY-MM-DD')
    case 'monthly':
      return d.add(1, 'month').format('YYYY-MM-DD')
    case 'yearly':
      return d.add(1, 'year').format('YYYY-MM-DD')
  }
}

export const recurringService = {
  findAll(): RecurringTransaction[] {
    const db = getDb()
    return db.select().from(recurringTransactions).all() as RecurringTransaction[]
  },

  create(dto: CreateRecurringDto): RecurringTransaction {
    const db = getDb()
    return db
      .insert(recurringTransactions)
      .values({
        title: dto.title,
        amount: dto.amount,
        type: dto.type,
        categoryId: dto.categoryId,
        frequency: dto.frequency,
        nextRunAt: dto.startDate,
        active: 1
      })
      .returning()
      .get() as RecurringTransaction
  },

  toggle(id: number, active: boolean): void {
    const db = getDb()
    db.update(recurringTransactions)
      .set({ active: active ? 1 : 0 })
      .where(eq(recurringTransactions.id, id))
      .run()
  },

  delete(id: number): void {
    const db = getDb()
    db.delete(recurringTransactions).where(eq(recurringTransactions.id, id)).run()
  },

  /**
   * Find all active recurring rules that are due (nextRunAt <= today),
   * insert actual transaction records, and advance nextRunAt.
   */
  processDue(): number {
    const db = getDb()
    const today = dayjs().format('YYYY-MM-DD')

    const due = db
      .select()
      .from(recurringTransactions)
      .where(
        and(
          eq(recurringTransactions.active, 1),
          lte(recurringTransactions.nextRunAt, today) as any
        )
      )
      .all() as RecurringTransaction[]

    let processed = 0

    for (const rule of due) {
      // Insert one transaction per missed occurrence
      let runAt = rule.nextRunAt
      while (runAt <= today) {
        db.insert(transactions)
          .values({
            date: runAt,
            amount: rule.amount,
            type: rule.type as any,
            categoryId: rule.categoryId,
            description: rule.title,
            isRecurring: 1
          })
          .run()

        runAt = calcNextRunAt(runAt, rule.frequency as RecurringFrequency)
        processed++
      }

      // Update nextRunAt and lastRunAt
      db.update(recurringTransactions)
        .set({ nextRunAt: runAt, lastRunAt: today })
        .where(eq(recurringTransactions.id, rule.id))
        .run()
    }

    return processed
  }
}
