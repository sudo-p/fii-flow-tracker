import cron from 'node-cron';
import { syncAll } from './services/sync.js';

const SYNC_INTERVAL_HOURS = parseInt(process.env.SYNC_INTERVAL_HOURS || '4', 10);

export function startCronJobs(): void {
  // Run sync every N hours
  const cronExpr = `0 */${SYNC_INTERVAL_HOURS} * * *`;
  cron.schedule(cronExpr, async () => {
    console.log(`[Cron] Scheduled sync triggered (every ${SYNC_INTERVAL_HOURS}h)`);
    try {
      await syncAll();
    } catch (err) {
      console.error('[Cron] Sync failed:', (err as Error).message);
    }
  });

  console.log(`[Cron] Sync scheduled every ${SYNC_INTERVAL_HOURS} hours`);
}
