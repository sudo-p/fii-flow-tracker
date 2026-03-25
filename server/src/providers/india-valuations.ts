import fs from 'fs';
import path from 'path';
import { getDb } from '../db/schema.js';

interface ValuationRow {
  date: string;
  nifty50_pe: number;
  nifty50_eps: number;
  nifty50_level: number;
  nifty50_52w_high: number;
  nifty50_52w_low: number;
  bond_yield_10y: number;
  repo_rate: number;
  pmi: number;
  market_cap_gdp: number;
  nifty_next50_pe: number;
  midcap150_pe: number;
  smallcap250_pe: number;
  earnings_growth_yoy: number;
}

function loadSeedData(): ValuationRow[] {
  const seedDir = process.env.SEED_DIR || path.join(__dirname, '../../seed');
  const seedPath = path.join(seedDir, 'india-valuations.csv');
  if (!fs.existsSync(seedPath)) {
    console.warn('[IndiaVal] No seed file found');
    return [];
  }

  const content = fs.readFileSync(seedPath, 'utf-8');
  const lines = content.trim().split('\n');
  const header = lines[0].split(',');

  return lines.slice(1).map(line => {
    const cols = line.split(',');
    const row: Record<string, string | number> = {};
    header.forEach((h, i) => { row[h] = cols[i]; });
    return {
      date: row.date as string,
      nifty50_pe: parseFloat(row.nifty50_pe as string) || 0,
      nifty50_eps: parseFloat(row.nifty50_eps as string) || 0,
      nifty50_level: parseFloat(row.nifty50_level as string) || 0,
      nifty50_52w_high: parseFloat(row.nifty50_52w_high as string) || 0,
      nifty50_52w_low: parseFloat(row.nifty50_52w_low as string) || 0,
      bond_yield_10y: parseFloat(row.bond_yield_10y as string) || 0,
      repo_rate: parseFloat(row.repo_rate as string) || 0,
      pmi: parseFloat(row.pmi as string) || 0,
      market_cap_gdp: parseFloat(row.market_cap_gdp as string) || 0,
      nifty_next50_pe: parseFloat(row.nifty_next50_pe as string) || 0,
      midcap150_pe: parseFloat(row.midcap150_pe as string) || 0,
      smallcap250_pe: parseFloat(row.smallcap250_pe as string) || 0,
      earnings_growth_yoy: parseFloat(row.earnings_growth_yoy as string) || 0,
    };
  }).filter(r => r.date && r.date.length === 10);
}

export async function syncIndiaValuations(): Promise<void> {
  console.log('[IndiaVal] Starting sync...');
  const db = getDb();

  // Check if we already have data
  const count = (db.prepare('SELECT COUNT(*) as c FROM india_valuations').get() as { c: number }).c;

  if (count > 0) {
    console.log(`[IndiaVal] Already have ${count} rows, skipping seed load`);
    return;
  }

  // Load seed data
  const rows = loadSeedData();
  if (rows.length === 0) {
    console.log('[IndiaVal] No seed data available');
    return;
  }

  const stmt = db.prepare(`
    INSERT INTO india_valuations (
      date, nifty50_pe, nifty50_eps, nifty50_level,
      nifty50_52w_high, nifty50_52w_low,
      bond_yield_10y, repo_rate, pmi, market_cap_gdp,
      nifty_next50_pe, midcap150_pe, smallcap250_pe,
      earnings_growth_yoy, source
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(date) DO UPDATE SET
      nifty50_pe=excluded.nifty50_pe, nifty50_eps=excluded.nifty50_eps,
      nifty50_level=excluded.nifty50_level,
      nifty50_52w_high=excluded.nifty50_52w_high,
      nifty50_52w_low=excluded.nifty50_52w_low,
      bond_yield_10y=excluded.bond_yield_10y,
      repo_rate=excluded.repo_rate,
      pmi=excluded.pmi,
      market_cap_gdp=excluded.market_cap_gdp,
      nifty_next50_pe=excluded.nifty_next50_pe,
      midcap150_pe=excluded.midcap150_pe,
      smallcap250_pe=excluded.smallcap250_pe,
      earnings_growth_yoy=excluded.earnings_growth_yoy
  `);

  const insertMany = db.transaction((data: ValuationRow[]) => {
    for (const r of data) {
      stmt.run(r.date, r.nifty50_pe, r.nifty50_eps, r.nifty50_level,
        r.nifty50_52w_high, r.nifty50_52w_low,
        r.bond_yield_10y, r.repo_rate, r.pmi, r.market_cap_gdp,
        r.nifty_next50_pe, r.midcap150_pe, r.smallcap250_pe,
        r.earnings_growth_yoy, 'seed');
    }
  });

  insertMany(rows);
  console.log(`[IndiaVal] Loaded ${rows.length} seed valuation records`);
}
