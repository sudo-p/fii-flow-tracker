import { Router } from 'express';
import { getSyncStatus } from '../db/queries.js';
import { syncAll, syncOne } from '../services/sync.js';

const router = Router();

router.get('/status', (_req, res) => {
  const statuses = getSyncStatus();
  res.json(statuses);
});

router.post('/trigger', async (req, res) => {
  const { market } = req.body as { market?: string };
  try {
    if (market) {
      await syncOne(market);
    } else {
      await syncAll();
    }
    const statuses = getSyncStatus();
    res.json({ success: true, statuses });
  } catch (err) {
    res.status(500).json({ success: false, error: (err as Error).message });
  }
});

export default router;
