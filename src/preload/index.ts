import { contextBridge, ipcRenderer } from 'electron'
import { ElectronAPI } from '../shared/types'

const api: ElectronAPI = {
  // Categories
  getCategories: () => ipcRenderer.invoke('categories:get'),
  createCategory: (dto) => ipcRenderer.invoke('categories:create', dto),
  updateCategory: (id, dto) => ipcRenderer.invoke('categories:update', id, dto),
  deleteCategory: (id) => ipcRenderer.invoke('categories:delete', id),

  // Transactions
  getTransactions: (filter) => ipcRenderer.invoke('transactions:get', filter),
  createTransaction: (dto) => ipcRenderer.invoke('transactions:create', dto),
  updateTransaction: (id, dto) => ipcRenderer.invoke('transactions:update', id, dto),
  deleteTransaction: (id) => ipcRenderer.invoke('transactions:delete', id),

  // Recurring
  getRecurring: () => ipcRenderer.invoke('recurring:get'),
  createRecurring: (dto) => ipcRenderer.invoke('recurring:create', dto),
  toggleRecurring: (id, active) => ipcRenderer.invoke('recurring:toggle', id, active),
  deleteRecurring: (id) => ipcRenderer.invoke('recurring:delete', id),

  // Salaries
  getSalaries: (month) => ipcRenderer.invoke('salaries:get', month),
  createSalary: (dto) => ipcRenderer.invoke('salaries:create', dto),
  updateSalary: (id, dto) => ipcRenderer.invoke('salaries:update', id, dto),
  deleteSalary: (id) => ipcRenderer.invoke('salaries:delete', id),

  // Invoices
  getInvoices: (filter?) => ipcRenderer.invoke('invoices:get-all', filter),
  getInvoice: (id) => ipcRenderer.invoke('invoices:get', id),
  createInvoice: (dto) => ipcRenderer.invoke('invoices:create', dto),
  updateInvoice: (id, dto) => ipcRenderer.invoke('invoices:update', id, dto),
  updateInvoiceStatus: (id, status) => ipcRenderer.invoke('invoices:update-status', id, status),
  deleteInvoice: (id) => ipcRenderer.invoke('invoices:delete', id),
  exportInvoicePDF: (id) => ipcRenderer.invoke('invoices:export-pdf', id),

  // Budgets
  getBudgets: (month) => ipcRenderer.invoke('budgets:get', month),
  upsertBudget: (dto) => ipcRenderer.invoke('budgets:upsert', dto),

  // Dashboard / Reports
  getDashboardStats: () => ipcRenderer.invoke('dashboard:stats'),
  exportReportExcel: (month) => ipcRenderer.invoke('reports:export-excel', month),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),

  // Sync
  syncNow: () => ipcRenderer.invoke('sync:now'),
  onSyncComplete: (cb) => {
    ipcRenderer.on('sync:complete', (_, data) => cb(data))
  }
}

contextBridge.exposeInMainWorld('electronAPI', api)
