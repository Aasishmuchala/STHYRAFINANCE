import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// ─── Categories ───────────────────────────────────────────────────────────────
export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  type: text('type', { enum: ['expense', 'income', 'salary'] }).notNull(),
  color: text('color').notNull().default('#1677ff'),
  icon: text('icon').notNull().default('tag'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`)
})

// ─── Transactions ─────────────────────────────────────────────────────────────
export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  amount: real('amount').notNull(),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  categoryId: integer('category_id').references(() => categories.id),
  description: text('description').notNull(),
  notes: text('notes'),
  isRecurring: integer('is_recurring').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`)
})

// ─── Recurring Transactions ───────────────────────────────────────────────────
export const recurringTransactions = sqliteTable('recurring_transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  amount: real('amount').notNull(),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  categoryId: integer('category_id').references(() => categories.id),
  frequency: text('frequency', { enum: ['daily', 'weekly', 'monthly', 'yearly'] }).notNull(),
  nextRunAt: text('next_run_at').notNull(),
  lastRunAt: text('last_run_at'),
  active: integer('active').notNull().default(1),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`)
})

// ─── Salaries ─────────────────────────────────────────────────────────────────
export const salaries = sqliteTable('salaries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  employeeName: text('employee_name').notNull(),
  role: text('role').notNull(),
  amount: real('amount').notNull(),
  month: text('month').notNull(), // YYYY-MM
  paymentDate: text('payment_date'),
  status: text('status', { enum: ['paid', 'pending'] }).notNull().default('pending'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`)
})

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoices = sqliteTable('invoices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  invoiceNumber: text('invoice_number').notNull().unique(),
  clientName: text('client_name').notNull(),
  clientEmail: text('client_email').notNull(),
  issueDate: text('issue_date').notNull(),
  dueDate: text('due_date').notNull(),
  status: text('status', { enum: ['draft', 'sent', 'paid', 'overdue'] })
    .notNull()
    .default('draft'),
  subtotal: real('subtotal').notNull(),
  taxRate: real('tax_rate').notNull().default(0),
  total: real('total').notNull(),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`)
})

// ─── Invoice Items ────────────────────────────────────────────────────────────
export const invoiceItems = sqliteTable('invoice_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  invoiceId: integer('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity: real('quantity').notNull(),
  unitPrice: real('unit_price').notNull(),
  lineTotal: real('line_total').notNull()
})

// ─── Budgets ──────────────────────────────────────────────────────────────────
export const budgets = sqliteTable('budgets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id),
  month: text('month').notNull(), // YYYY-MM
  amount: real('amount').notNull()
})

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
})
