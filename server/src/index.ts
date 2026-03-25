import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { getDb } from './db/schema.js';
import flowsRouter from './routes/flows.js';
import summaryRouter from './routes/summary.js';
import syncRouter from './routes/sync.js';
import varunRouter from './routes/varun.js';
import { syncAll } from './services/sync.js';
import { startCronJobs } from './cron.js';

const PORT = parseInt(process.env.SERVER_PORT || '3001', 10);
const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/flows', flowsRouter);
app.use('/api/summary', summaryRouter);
app.use('/api/sync', syncRouter);
app.use('/api/varun', varunRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve built frontend in production
const clientDist = process.env.CLIENT_DIR || path.join(__dirname, '../../client/dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

async function start(): Promise<void> {
  // 1. Initialize database
  console.log('[Server] Initializing database...');
  getDb();

  // 2. Start Express server
  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });

  // 3. Initial sync (in background so server starts responding immediately)
  console.log('[Server] Starting initial data sync...');
  syncAll().catch(err => {
    console.error('[Server] Initial sync error:', err.message);
  });

  // 4. Start cron scheduler
  startCronJobs();
}

start().catch(err => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
