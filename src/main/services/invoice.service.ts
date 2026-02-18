import { eq, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { invoices, invoiceItems } from '../db/schema'
import { Invoice, CreateInvoiceDto, InvoiceStatus } from '../../shared/types'
import dayjs from 'dayjs'

export interface InvoiceFilter { status?: InvoiceStatus }

function generateInvoiceNumber(): string {
  const db = getDb()
  // Use MAX(id)+1 rather than COUNT(*) so deletions can never recycle a number
  const nextSeq =
    (db.select({ maxId: sql<number>`COALESCE(MAX(id), 0)` }).from(invoices).get()?.maxId ?? 0) + 1
  return `INV-${dayjs().format('YYYY')}-${String(nextSeq).padStart(4, '0')}`
}

export const invoiceService = {
  findAll(filter?: InvoiceFilter): Invoice[] {
    const db = getDb()
    if (filter?.status) {
      return db
        .select()
        .from(invoices)
        .where(eq(invoices.status, filter.status))
        .orderBy(sql`${invoices.issueDate} DESC`)
        .all() as Invoice[]
    }
    return db.select().from(invoices).orderBy(sql`${invoices.issueDate} DESC`).all() as Invoice[]
  },

  update(id: number, dto: Partial<CreateInvoiceDto> & { status?: InvoiceStatus }): Invoice {
    const db = getDb()
    const patch: Record<string, unknown> = {}
    if (dto.clientName !== undefined) patch.clientName = dto.clientName
    if (dto.clientEmail !== undefined) patch.clientEmail = dto.clientEmail
    if (dto.issueDate !== undefined) patch.issueDate = dto.issueDate
    if (dto.dueDate !== undefined) patch.dueDate = dto.dueDate
    if (dto.taxRate !== undefined) patch.taxRate = dto.taxRate
    if (dto.notes !== undefined) patch.notes = dto.notes
    if (dto.status !== undefined) patch.status = dto.status

    if (dto.items?.length) {
      db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id)).run()
      const subtotal = dto.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)
      const total = subtotal + (subtotal * (dto.taxRate ?? 0)) / 100
      patch.subtotal = subtotal
      patch.total = total
      for (const item of dto.items) {
        db.insert(invoiceItems).values({
          invoiceId: id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.quantity * item.unitPrice
        }).run()
      }
    }

    if (Object.keys(patch).length > 0) {
      db.update(invoices).set(patch as any).where(eq(invoices.id, id)).run()
    }

    return this.findById(id)
  },

  findById(id: number): Invoice {
    const db = getDb()
    const invoice = db.select().from(invoices).where(eq(invoices.id, id)).get() as Invoice
    const items = db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id)).all()
    return { ...invoice, items: items as any[] }
  },

  create(dto: CreateInvoiceDto): Invoice {
    const db = getDb()
    const subtotal = dto.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0)
    const total = subtotal + (subtotal * dto.taxRate) / 100

    const invoice = db
      .insert(invoices)
      .values({
        invoiceNumber: generateInvoiceNumber(),
        clientName: dto.clientName,
        clientEmail: dto.clientEmail,
        issueDate: dto.issueDate,
        dueDate: dto.dueDate,
        status: 'draft',
        subtotal,
        taxRate: dto.taxRate,
        total,
        notes: dto.notes
      })
      .returning()
      .get() as Invoice

    for (const item of dto.items) {
      db.insert(invoiceItems)
        .values({
          invoiceId: invoice.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.quantity * item.unitPrice
        })
        .run()
    }

    return this.findById(invoice.id)
  },

  updateStatus(id: number, status: InvoiceStatus): void {
    const db = getDb()
    db.update(invoices).set({ status }).where(eq(invoices.id, id)).run()
  },

  delete(id: number): void {
    const db = getDb()
    db.delete(invoices).where(eq(invoices.id, id)).run()
  },

  getOutstandingTotal(): number {
    const db = getDb()
    const rows = db
      .select({ total: invoices.total, status: invoices.status })
      .from(invoices)
      .all()
    return rows
      .filter((r: any) => r.status === 'sent' || r.status === 'overdue')
      .reduce((acc: number, r: any) => acc + r.total, 0)
  }
}
