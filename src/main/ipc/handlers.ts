import { ipcMain, BrowserWindow } from 'electron'
import { expenseService } from '../services/expense.service'
import { recurringService } from '../services/recurring.service'
import { categoryService } from '../services/category.service'
import { budgetService } from '../services/settings.service'
import { salaryService } from '../services/salary.service'
import { invoiceService } from '../services/invoice.service'
import { settingsService } from '../services/settings.service'
import { exportService } from '../services/export.service'
import { syncService } from '../services/sync.service'
import dayjs from 'dayjs'

export function registerAllIpcHandlers(): void {
  // ── Categories ──────────────────────────────────────────────────────────────
  ipcMain.handle('categories:get', () => categoryService.findAll())
  ipcMain.handle('categories:create', (_, dto) => categoryService.create(dto))
  ipcMain.handle('categories:update', (_, id, dto) => categoryService.update(id, dto))
  ipcMain.handle('categories:delete', (_, id) => categoryService.delete(id))

  // ── Transactions ────────────────────────────────────────────────────────────
  ipcMain.handle('transactions:get', (_, filter) => expenseService.findMany(filter))
  ipcMain.handle('transactions:create', (_, dto) => expenseService.create(dto))
  ipcMain.handle('transactions:update', (_, id, dto) => expenseService.update(id, dto))
  ipcMain.handle('transactions:delete', (_, id) => expenseService.delete(id))

  // ── Recurring ───────────────────────────────────────────────────────────────
  ipcMain.handle('recurring:get', () => recurringService.findAll())
  ipcMain.handle('recurring:create', (_, dto) => recurringService.create(dto))
  ipcMain.handle('recurring:toggle', (_, id, active) => recurringService.toggle(id, active))
  ipcMain.handle('recurring:delete', (_, id) => recurringService.delete(id))

  // ── Salaries ────────────────────────────────────────────────────────────────
  ipcMain.handle('salaries:get', (_, month) => salaryService.findMany(month))
  ipcMain.handle('salaries:create', (_, dto) => salaryService.create(dto))
  ipcMain.handle('salaries:update', (_, id, dto) => salaryService.update(id, dto))
  ipcMain.handle('salaries:delete', (_, id) => salaryService.delete(id))

  // ── Invoices ────────────────────────────────────────────────────────────────
  ipcMain.handle('invoices:get-all', (_, filter) => invoiceService.findAll(filter))
  ipcMain.handle('invoices:get', (_, id) => invoiceService.findById(id))
  ipcMain.handle('invoices:create', (_, dto) => invoiceService.create(dto))
  ipcMain.handle('invoices:update', (_, id, dto) => invoiceService.update(id, dto))
  ipcMain.handle('invoices:update-status', (_, id, status) =>
    invoiceService.updateStatus(id, status)
  )
  ipcMain.handle('invoices:delete', (_, id) => invoiceService.delete(id))
  ipcMain.handle('invoices:export-pdf', async (event, id) => {
    const win = BrowserWindow.fromWebContents(event.sender)!
    return exportService.exportInvoicePDF(id, win)
  })

  // ── Budgets ─────────────────────────────────────────────────────────────────
  ipcMain.handle('budgets:get', (_, month) => budgetService.findByMonth(month))
  ipcMain.handle('budgets:upsert', (_, dto) => budgetService.upsert(dto))

  // ── Dashboard ───────────────────────────────────────────────────────────────
  ipcMain.handle('dashboard:stats', () => {
    const currentMonth = dayjs().format('YYYY-MM')
    const monthlySummary = expenseService.getMonthlySummary()
    const categoryBreakdown = expenseService.getCategoryBreakdown(currentMonth)

    const thisMonthTx = expenseService.findMany({ month: currentMonth })
    const totalExpenses = thisMonthTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0)
    const totalIncome = thisMonthTx
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0)

    return {
      totalExpensesThisMonth: totalExpenses,
      totalIncomeThisMonth: totalIncome,
      outstandingInvoices: invoiceService.getOutstandingTotal(),
      salaryPaidThisMonth: salaryService.getPaidThisMonth(currentMonth),
      monthlySummary: monthlySummary.map((s) => ({ ...s, salaries: 0, net: s.income - s.expenses })),
      categoryBreakdown
    }
  })

  // ── Reports ─────────────────────────────────────────────────────────────────
  ipcMain.handle('reports:export-excel', async (event, month) => {
    const win = BrowserWindow.fromWebContents(event.sender)!
    return exportService.exportReportExcel(month, win)
  })

  // ── Settings ────────────────────────────────────────────────────────────────
  ipcMain.handle('settings:get', () => settingsService.getSettings())
  ipcMain.handle('settings:save', (_, partial) => settingsService.saveSettings(partial))

  // ── Sync ────────────────────────────────────────────────────────────────────
  ipcMain.handle('sync:now', async (event) => {
    const result = await syncService.syncNow()
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.webContents.send('sync:complete', result)
    return result
  })
}
