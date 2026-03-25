import fs from 'fs';
import path from 'path';
import { upsertFlowBatch, getLatestFlowDate, updateSyncState } from '../db/queries.js';
import { convertToUsd, fetchAndStoreExchangeRates } from './exchangeRate.js';
import type { DataProvider, FlowDataPoint } from '../providers/base.js';
import { indiaProvider } from '../providers/india.js';
import { japanProvider } from '../providers/japan.js';
import { chinaProvider } from '../providers/china.js';
import { usProvider } from '../providers/us.js';
import { europeProvider } from '../providers/europe.js';
import { syncIndiaValuations } from '../providers/india-valuations.js';
import { computeAndStoreLatest, computeHistoricalSignals } from './varun-signal.js';
import { emProvider } from '../providers/em.js';

const providers: DataProvider[] = [
  indiaProvider,
  japanProvider,
  chinaProvider,
  usProvider,
  europeProvider,
  emProvider,
];

// Multiplier to convert from the local display unit (as stored in seed CSVs)
// to the base currency unit before FX conversion.
//   India:  values in crores  (1 crore  = 10,000,000 INR)
//   Japan:  values in billions (1 unit  = 1,000,000,000 JPY)
//   China:  values in millions (1 unit  = 1,000,000 CNY)
//   US/EM:  values in millions USD
//   Europe: values in millions EUR
const UNIT_MULTIPLIERS: Record<string, number> = {
  india:  1e7,
  japan:  1e9,
  china:  1e6,
  us:     1e6,
  europe: 1e6,
  em:     1e6,
};

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

function getSeedDir(): string {
  return process.env.SEED_DIR || path.join(__dirname, '../../seed');
}

function loadSeedData(market: string): FlowDataPoint[] {
  const seedPath = path.join(getSeedDir(), `${market}.csv`);
  if (!fs.existsSync(seedPath)) {
    console.warn(`[Sync] No seed file for ${market}`);
    return [];
  }

  const content = fs.readFileSync(seedPath, 'utf-8');
  const lines = content.trim().split('\n');
  const header = lines[0].split(',');

  const dateIdx = header.indexOf('date');
  const netLocalIdx = header.indexOf('net_flow_local');
  const buyIdx = header.indexOf('buy_value');
  const sellIdx = header.indexOf('sell_value');
  const diiBuyIdx = header.indexOf('dii_buy_value');
  const diiSellIdx = header.indexOf('dii_sell_value');
  const diiNetIdx = header.indexOf('dii_net_flow_local');
  const currencyIdx = header.indexOf('currency');

  return lines.slice(1).map(line => {
    const cols = line.split(',');
    return {
      date: cols[dateIdx],
      netFlowLocal: parseFloat(cols[netLocalIdx]) || 0,
      netFlowUsd: null,
      buyValue: buyIdx >= 0 ? (parseFloat(cols[buyIdx]) || null) : null,
      sellValue: sellIdx >= 0 ? (parseFloat(cols[sellIdx]) || null) : null,
      diiBuyValue: diiBuyIdx >= 0 ? (parseFloat(cols[diiBuyIdx]) || null) : null,
      diiSellValue: diiSellIdx >= 0 ? (parseFloat(cols[diiSellIdx]) || null) : null,
      diiNetFlowLocal: diiNetIdx >= 0 ? (parseFloat(cols[diiNetIdx]) || null) : null,
      currency: currencyIdx >= 0 ? cols[currencyIdx] : 'USD',
      source: 'seed',
    };
  }).filter(p => p.date && p.date.length === 10);
}

async function syncMarket(provider: DataProvider): Promise<void> {
  const market = provider.market;
  console.log(`[Sync] Starting sync for ${market}...`);

  const lastDate = getLatestFlowDate(market);
  let data: FlowDataPoint[] = [];

  try {
    if (!lastDate) {
      // First run: fetch 1 year of historical data
      const today = formatDate(new Date());
      const oneYearAgo = formatDate(new Date(Date.now() - 365 * 24 * 60 * 60 * 1000));
      data = await provider.fetchHistorical(oneYearAgo, today);
      if (data.length === 0) {
        console.log(`[Sync] ${market}: No live data, loading seed...`);
        data = loadSeedData(market);
      }
    } else {
      // Incremental: fetch from last date + 1
      const fromDate = addDays(lastDate, 1);
      const toDate = formatDate(new Date());
      if (fromDate > toDate) {
        console.log(`[Sync] ${market}: Already up to date (${lastDate})`);
        updateSyncState(market, lastDate, 'ok');
        return;
      }
      data = await provider.fetchLatest();
      if (data.length === 0) {
        data = await provider.fetchHistorical(fromDate, toDate);
      }
    }
  } catch (err) {
    console.error(`[Sync] ${market}: Live fetch failed:`, (err as Error).message);
    if (!lastDate) {
      console.log(`[Sync] ${market}: Falling back to seed data`);
      data = loadSeedData(market);
    }
  }

  if (data.length === 0) {
    if (!lastDate) {
      console.log(`[Sync] ${market}: No data available (no live, no seed)`);
      updateSyncState(market, '', 'error');
    }
    return;
  }

  // Convert to USD — scale by unit multiplier so net_flow_usd is in raw USD
  const multiplier = UNIT_MULTIPLIERS[market] ?? 1;
  const rows = data.map(d => ({
    market,
    date: d.date,
    netFlowLocal: d.netFlowLocal,
    netFlowUsd: d.netFlowUsd ?? convertToUsd(d.netFlowLocal * multiplier, d.currency, d.date),
    buyValue: d.buyValue,
    sellValue: d.sellValue,
    diiBuyValue: d.diiBuyValue ?? null,
    diiSellValue: d.diiSellValue ?? null,
    diiNetFlowLocal: d.diiNetFlowLocal ?? null,
    currency: d.currency,
    source: d.source,
  }));

  upsertFlowBatch(rows);
  const latestDate = rows.reduce((max, r) => r.date > max ? r.date : max, rows[0].date);
  updateSyncState(market, latestDate, 'ok');
  console.log(`[Sync] ${market}: Synced ${rows.length} records (latest: ${latestDate})`);
}

export async function syncAll(): Promise<void> {
  console.log('[Sync] Starting full sync...');
  await fetchAndStoreExchangeRates();

  for (const provider of providers) {
    try {
      await syncMarket(provider);
    } catch (err) {
      console.error(`[Sync] ${provider.market} failed:`, (err as Error).message);
      updateSyncState(provider.market, '', 'error');
    }
    // Small delay between markets to respect rate limits
    await new Promise(r => setTimeout(r, 1000));
  }

  // Sync India valuations and compute Varun signals
  try {
    await syncIndiaValuations();
    const db = (await import('../db/schema.js')).getDb();
    const signalCount = (db.prepare('SELECT COUNT(*) as c FROM varun_signals').get() as { c: number }).c;
    if (signalCount === 0) {
      computeHistoricalSignals();
    }
    computeAndStoreLatest();
  } catch (err) {
    console.error('[Sync] Varun signal computation failed:', (err as Error).message);
  }

  console.log('[Sync] Full sync complete');
}

export async function syncOne(market: string): Promise<void> {
  const provider = providers.find(p => p.market === market);
  if (!provider) throw new Error(`Unknown market: ${market}`);
  await fetchAndStoreExchangeRates();
  await syncMarket(provider);
}
