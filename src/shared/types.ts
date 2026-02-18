// ─── Category ─────────────────────────────────────────────────────────────────
export type CategoryType = 'expense' | 'income' | 'salary'

export interface Category {
  id: number
  name: string
  type: CategoryType
  color: string
  icon: string
  createdAt: string
}

export interface CreateCategoryDto {
  name: string
  type: CategoryType
  color: string
  icon: string
}

// ─── Transaction ──────────────────────────────────────────────────────────────
export type TransactionType = 'expense' | 'income'

export interface Transaction {
  id: number
  date: string
  amount: number
  type: TransactionType
  categoryId: number
  categoryName?: string
  categoryColor?: string
  description: string
  notes?: string
  isRecurring: number
  createdAt: string
}

export interface CreateTransactionDto {
  date: string
  amount: number
  type: TransactionType
  categoryId: number
  description: string
  notes?: string
}

export interface TransactionFilter {
  month?: string // YYYY-MM
  type?: TransactionType
  categoryId?: number
  search?: string
  limit?: number
}

// ─── Recurring Transaction ────────────────────────────────────────────────────
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface RecurringTransaction {
  id: number
  title: string
  amount: number
  type: TransactionType
  categoryId: number
  frequency: RecurringFrequency
  nextRunAt: string
  lastRunAt?: string
  active: number
  createdAt: string
}

export interface CreateRecurringDto {
  title: string
  amount: number
  type: TransactionType
  categoryId: number
  frequency: RecurringFrequency
  startDate: string
}

// ─── Salary ───────────────────────────────────────────────────────────────────
export type SalaryStatus = 'paid' | 'pending'

export interface Salary {
  id: number
  employeeName: string
  role: string
  amount: number
  month: string // YYYY-MM
  paymentDate?: string
  status: SalaryStatus
  notes?: string
  createdAt: string
}

export interface CreateSalaryDto {
  employeeName: string
  role: string
  amount: number
  month: string
  paymentDate?: string
  status: SalaryStatus
  notes?: string
}

// ─── Invoice ──────────────────────────────────────────────────────────────────
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'

export interface InvoiceItem {
  id: number
  invoiceId: number
  description: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface Invoice {
  id: number
  invoiceNumber: string
  clientName: string
  clientEmail: string
  issueDate: string
  dueDate: string
  status: InvoiceStatus
  subtotal: number
  taxRate: number
  total: number
  notes?: string
  createdAt: string
  items?: InvoiceItem[]
}

export interface CreateInvoiceItemDto {
  description: string
  quantity: number
  unitPrice: number
}

export interface CreateInvoiceDto {
  clientName: string
  clientEmail: string
  issueDate: string
  dueDate: string
  taxRate: number
  notes?: string
  items: CreateInvoiceItemDto[]
}

// ─── Budget ───────────────────────────────────────────────────────────────────
export interface Budget {
  id: number
  categoryId: number
  categoryName?: string
  month: string
  amount: number
}

export interface CreateBudgetDto {
  categoryId: number
  month: string
  amount: number
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export interface AppSettings {
  currency: string
  syncApiUrl: string
  syncApiKey: string
  lastSyncAt?: string
}

// ─── Report / Dashboard ───────────────────────────────────────────────────────
export interface MonthSummary {
  month: string
  income: number
  expenses: number
  salaries: number
  net: number
}

export interface CategorySpend {
  categoryId: number
  categoryName: string
  color: string
  total: number
}

export interface DashboardStats {
  totalExpensesThisMonth: number
  totalIncomeThisMonth: number
  outstandingInvoices: number
  salaryPaidThisMonth: number
  monthlySummary: MonthSummary[]
  categoryBreakdown: CategorySpend[]
}

// ─── Sync ─────────────────────────────────────────────────────────────────────
export interface SyncResult {
  success: boolean
  pushed: number
  errors: string[]
  syncedAt: string
}

// ─── IPC API surface (exposed via contextBridge) ──────────────────────────────
export interface ElectronAPI {
  // Categories
  getCategories: () => Promise<Category[]>
  createCategory: (dto: CreateCategoryDto) => Promise<Category>
  updateCategory: (id: number, dto: Partial<CreateCategoryDto>) => Promise<Category>
  deleteCategory: (id: number) => Promise<void>

  // Transactions
  getTransactions: (filter?: TransactionFilter) => Promise<Transaction[]>
  createTransaction: (dto: CreateTransactionDto) => Promise<Transaction>
  updateTransaction: (id: number, dto: Partial<CreateTransactionDto>) => Promise<Transaction>
  deleteTransaction: (id: number) => Promise<void>

  // Recurring
  getRecurring: () => Promise<RecurringTransaction[]>
  createRecurring: (dto: CreateRecurringDto) => Promise<RecurringTransaction>
  toggleRecurring: (id: number, active: boolean) => Promise<void>
  deleteRecurring: (id: number) => Promise<void>

  // Salaries
  getSalaries: (month?: string) => Promise<Salary[]>
  createSalary: (dto: CreateSalaryDto) => Promise<Salary>
  updateSalary: (id: number, dto: Partial<CreateSalaryDto>) => Promise<Salary>
  deleteSalary: (id: number) => Promise<void>

  // Invoices
  getInvoices: (filter?: { status?: InvoiceStatus }) => Promise<Invoice[]>
  getInvoice: (id: number) => Promise<Invoice>
  createInvoice: (dto: CreateInvoiceDto) => Promise<Invoice>
  updateInvoice: (id: number, dto: Partial<CreateInvoiceDto> & { status?: InvoiceStatus }) => Promise<Invoice>
  updateInvoiceStatus: (id: number, status: InvoiceStatus) => Promise<void>
  deleteInvoice: (id: number) => Promise<void>
  exportInvoicePDF: (id: number) => Promise<{ filePath: string }>

  // Budgets
  getBudgets: (month: string) => Promise<Budget[]>
  upsertBudget: (dto: CreateBudgetDto) => Promise<Budget>

  // Dashboard / Reports
  getDashboardStats: () => Promise<DashboardStats>
  exportReportExcel: (month: string) => Promise<{ filePath: string }>

  // Settings
  getSettings: () => Promise<AppSettings>
  saveSettings: (settings: Partial<AppSettings>) => Promise<void>

  // Sync
  syncNow: () => Promise<SyncResult>
  onSyncComplete: (cb: (result: SyncResult) => void) => void
}
