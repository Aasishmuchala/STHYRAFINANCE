import { eq, like } from 'drizzle-orm'
import { getDb } from '../db'
import { salaries } from '../db/schema'
import { Salary, CreateSalaryDto } from '../../shared/types'

export const salaryService = {
  findMany(month?: string): Salary[] {
    const db = getDb()
    let query = db.select().from(salaries)
    if (month) {
      query = query.where(eq(salaries.month, month)) as any
    }
    return query.orderBy(salaries.month).all() as Salary[]
  },

  create(dto: CreateSalaryDto): Salary {
    const db = getDb()
    return db.insert(salaries).values(dto as any).returning().get() as Salary
  },

  update(id: number, dto: Partial<CreateSalaryDto>): Salary {
    const db = getDb()
    return db
      .update(salaries)
      .set(dto as any)
      .where(eq(salaries.id, id))
      .returning()
      .get() as Salary
  },

  delete(id: number): void {
    const db = getDb()
    db.delete(salaries).where(eq(salaries.id, id)).run()
  },

  getPaidThisMonth(month: string): number {
    const db = getDb()
    const rows = db
      .select({ amount: salaries.amount })
      .from(salaries)
      .where(eq(salaries.month, month) as any)
      .all()
    return rows.filter((r: any) => r.status === 'paid').reduce((acc: number, r: any) => acc + r.amount, 0)
  }
}
