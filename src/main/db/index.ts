import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { app } from 'electron'
import path from 'path'
import * as schema from './schema'
import { categories, settings } from './schema'

let _db: ReturnType<typeof drizzle> | null = null

export function getDb(): ReturnType<typeof drizzle> {
  if (_db) return _db

  const dbPath = path.join(app.getPath('userData'), 'sthyra-finance.db')
  const sqlite = new Database(dbPath)

  // Enable WAL mode for better performance
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  _db = drizzle(sqlite, { schema })

  runMigrations(sqlite)
  migrateCurrencyToINR(sqlite)
  seedDefaults()

  return _db
}

function runMigrations(sqlite: Database.Database): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense','income','salary')),
      color TEXT NOT NULL DEFAULT '#1677ff',
      icon TEXT NOT NULL DEFAULT 'tag',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense','income')),
      category_id INTEGER REFERENCES categories(id),
      description TEXT NOT NULL,
      notes TEXT,
      is_recurring INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recurring_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('expense','income')),
      category_id INTEGER REFERENCES categories(id),
      frequency TEXT NOT NULL CHECK(frequency IN ('daily','weekly','monthly','yearly')),
      next_run_at TEXT NOT NULL,
      last_run_at TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS salaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_name TEXT NOT NULL,
      role TEXT NOT NULL,
      amount REAL NOT NULL,
      month TEXT NOT NULL,
      payment_date TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('paid','pending')),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      client_name TEXT NOT NULL,
      client_email TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','paid','overdue')),
      subtotal REAL NOT NULL,
      tax_rate REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      month TEXT NOT NULL,
      amount REAL NOT NULL,
      UNIQUE(category_id, month)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)
}

/** One-time migration: switch any existing USD default to INR */
function migrateCurrencyToINR(sqlite: Database.Database): void {
  sqlite.prepare(`UPDATE settings SET value = 'INR' WHERE key = 'currency' AND value = 'USD'`).run()
}

function seedDefaults(): void {
  const db = _db!
  const existing = db.select().from(categories).all()
  if (existing.length > 0) return

  // Default categories
  const defaultCategories = [
    { name: 'Office Supplies', type: 'expense' as const, color: '#ff4d4f', icon: 'ShoppingCartOutlined' },
    { name: 'Utilities', type: 'expense' as const, color: '#fa8c16', icon: 'ThunderboltOutlined' },
    { name: 'Rent', type: 'expense' as const, color: '#fadb14', icon: 'HomeOutlined' },
    { name: 'Marketing', type: 'expense' as const, color: '#52c41a', icon: 'FundOutlined' },
    { name: 'Travel', type: 'expense' as const, color: '#1677ff', icon: 'CarOutlined' },
    { name: 'Software', type: 'expense' as const, color: '#722ed1', icon: 'LaptopOutlined' },
    { name: 'Sales Revenue', type: 'income' as const, color: '#13c2c2', icon: 'DollarOutlined' },
    { name: 'Consulting', type: 'income' as const, color: '#52c41a', icon: 'TeamOutlined' },
    { name: 'Staff Salary', type: 'salary' as const, color: '#1677ff', icon: 'UserOutlined' }
  ]

  for (const cat of defaultCategories) {
    db.insert(categories).values(cat).run()
  }

  // Default settings
  const defaultSettings = [
    { key: 'currency', value: 'INR' },
    { key: 'syncApiUrl', value: '' },
    { key: 'syncApiKey', value: '' },
    { key: 'lastSyncAt', value: '' }
  ]

  for (const s of defaultSettings) {
    db.insert(settings).values(s).onConflictDoNothing().run()
  }
}
