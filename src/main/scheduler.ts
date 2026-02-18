import cron from 'node-cron'
import { powerMonitor } from 'electron'
import { recurringService } from './services/recurring.service'

export function startScheduler(): void {
  // Process immediately on startup
  runRecurring()

  // Run every hour
  cron.schedule('0 * * * *', runRecurring)

  // Re-run on system resume (laptop wake from sleep, etc.)
  powerMonitor.on('resume', runRecurring)
  powerMonitor.on('unlock-screen', runRecurring)
}

function runRecurring(): void {
  try {
    const count = recurringService.processDue()
    if (count > 0) {
      console.log(`[Scheduler] Processed ${count} recurring transaction(s)`)
    }
  } catch (err) {
    console.error('[Scheduler] Error processing recurring transactions:', err)
  }
}
