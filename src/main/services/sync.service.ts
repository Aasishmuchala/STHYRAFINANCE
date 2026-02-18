import axios from 'axios'
import { settingsService } from './settings.service'
import { expenseService } from './expense.service'
import { salaryService } from './salary.service'
import { invoiceService } from './invoice.service'
import { categoryService } from './category.service'
import { SyncResult } from '../../shared/types'
import dayjs from 'dayjs'

export const syncService = {
  async syncNow(): Promise<SyncResult> {
    const settings = settingsService.getSettings()
    const errors: string[] = []
    let pushed = 0

    if (!settings.syncApiUrl || !settings.syncApiKey) {
      return {
        success: false,
        pushed: 0,
        errors: ['Sync URL or API key not configured. Go to Settings to configure.'],
        syncedAt: ''
      }
    }

    const client = axios.create({
      baseURL: settings.syncApiUrl,
      headers: {
        Authorization: `Bearer ${settings.syncApiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    })

    const now = dayjs().toISOString()

    // Collect all data to push
    const payload = {
      syncedAt: now,
      transactions: expenseService.findMany(),
      salaries: salaryService.findMany(),
      invoices: invoiceService.findAll(),
      categories: categoryService.findAll()
    }

    try {
      await client.post('/sync', payload)
      pushed =
        payload.transactions.length +
        payload.salaries.length +
        payload.invoices.length +
        payload.categories.length
    } catch (err: any) {
      errors.push(err?.response?.data?.message || err.message || 'Sync failed')
    }

    if (errors.length === 0) {
      settingsService.setSetting('lastSyncAt', now)
    }

    return {
      success: errors.length === 0,
      pushed,
      errors,
      syncedAt: now
    }
  }
}
