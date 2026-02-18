import { app, dialog, BrowserWindow } from 'electron'
import path from 'path'
import fs from 'fs'
import ExcelJS from 'exceljs'
import { invoiceService } from './invoice.service'
import { expenseService } from './expense.service'
import { salaryService } from './salary.service'
import { settingsService } from './settings.service'
import dayjs from 'dayjs'

export const exportService = {
  async exportInvoicePDF(invoiceId: number, win: BrowserWindow): Promise<{ filePath: string }> {
    const invoice = invoiceService.findById(invoiceId)
    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'Save Invoice PDF',
      defaultPath: path.join(app.getPath('downloads'), `${invoice.invoiceNumber}.pdf`),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })

    if (!filePath) throw new Error('Save cancelled')

    const pdfData = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      landscape: false
    })

    fs.writeFileSync(filePath, pdfData)
    return { filePath }
  },

  async exportReportExcel(month: string, win: BrowserWindow): Promise<{ filePath: string }> {
    const settings = settingsService.getSettings()
    const currency = settings.currency

    const transactions = expenseService.findMany({ month })
    const sals = salaryService.findMany(month)
    const summary = expenseService.getMonthlySummary()
    const catBreakdown = expenseService.getCategoryBreakdown(month)

    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'Sthyra Finance'
    workbook.created = new Date()

    // ── Sheet 1: Transactions ──────────────────────────────────────────────────
    const txSheet = workbook.addWorksheet('Transactions')
    txSheet.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Type', key: 'type', width: 10 },
      { header: 'Category', key: 'categoryName', width: 18 },
      { header: 'Description', key: 'description', width: 30 },
      { header: `Amount (${currency})`, key: 'amount', width: 16 },
      { header: 'Notes', key: 'notes', width: 25 }
    ]
    txSheet.getRow(1).font = { bold: true }
    txSheet.getRow(1).fill = {
      type: 'pattern' as const,
      pattern: 'solid' as const,
      fgColor: { argb: 'FF1677FF' }
    }
    txSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }

    for (const t of transactions) {
      txSheet.addRow({
        date: t.date,
        type: t.type,
        categoryName: t.categoryName || '',
        description: t.description,
        amount: t.amount,
        notes: t.notes || ''
      })
    }

    // ── Sheet 2: Salaries ──────────────────────────────────────────────────────
    const salSheet = workbook.addWorksheet('Salaries')
    salSheet.columns = [
      { header: 'Employee', key: 'employeeName', width: 22 },
      { header: 'Role', key: 'role', width: 18 },
      { header: 'Month', key: 'month', width: 10 },
      { header: `Salary (${currency})`, key: 'amount', width: 16 },
      { header: 'Status', key: 'status', width: 10 },
      { header: 'Payment Date', key: 'paymentDate', width: 14 }
    ]
    salSheet.getRow(1).font = { bold: true }
    for (const s of sals) {
      salSheet.addRow(s)
    }

    // ── Sheet 3: Summary ───────────────────────────────────────────────────────
    const sumSheet = workbook.addWorksheet('Monthly Summary')
    sumSheet.columns = [
      { header: 'Month', key: 'month', width: 12 },
      { header: `Income (${currency})`, key: 'income', width: 16 },
      { header: `Expenses (${currency})`, key: 'expenses', width: 16 },
      { header: `Net (${currency})`, key: 'net', width: 14 }
    ]
    sumSheet.getRow(1).font = { bold: true }
    for (const s of summary) {
      sumSheet.addRow({ ...s, net: s.income - s.expenses })
    }

    // ── Sheet 4: Category Breakdown ────────────────────────────────────────────
    const catSheet = workbook.addWorksheet('Category Breakdown')
    catSheet.columns = [
      { header: 'Category', key: 'categoryName', width: 22 },
      { header: `Total Spent (${currency})`, key: 'total', width: 18 }
    ]
    catSheet.getRow(1).font = { bold: true }
    for (const c of catBreakdown) {
      catSheet.addRow(c)
    }

    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'Save Monthly Report',
      defaultPath: path.join(
        app.getPath('downloads'),
        `sthyra-report-${month}.xlsx`
      ),
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })

    if (!filePath) throw new Error('Save cancelled')

    await workbook.xlsx.writeFile(filePath)
    return { filePath }
  }
}
