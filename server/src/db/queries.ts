import { getDb } from './schema.js';
import type { MarketFlowRecord, MarketId, SyncStatus } from '../../../shared/types.js';

export function upsertFlow(
  market: string,
  date: string,
  netFlowLocal: number,
  netFlowUsd: number | null,
  buyValue: number | null,
  sellValue: number | null,
  currency: string,
  source: string
): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO flows (market, date, net_flow_local, net_flow_usd, buy_value, sell_value, currency, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(market, date) DO UPDATE SET
      net_flow_local = excluded.net_flow_local,
      net_flow_usd = excluded.net_flow_usd,
      buy_value = excluded.buy_value,
      sell_value = excluded.sell_value,
      currency = excluded.currency,
      source = excluded.source,
      created_at = datetime('now')
  `);
  stmt.run(market, date, netFlowLocal, netFlowUsd, buyValue, sellValue, currency, source);
}

export function upsertFlowBatch(
  rows: Array<{
    market: string;
    date: string;
    netFlowLocal: number;
    netFlowUsd: number | null;
    buyValue: number | null;
    sellValue: number | null;
    diiBuyValue?: number | null;
    diiSellValue?: number | null;
    diiNetFlowLocal?: number | null;
    currency: string;
    source: string;
  }>
): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO flows (market, date, net_flow_local, net_flow_usd, buy_value, sell_value,
      dii_buy_value, dii_sell_value, dii_net_flow_local, currency, source)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(market, date) DO UPDATE SET
      net_flow_local = excluded.net_flow_local,
      net_flow_usd = excluded.net_flow_usd,
      buy_value = excluded.buy_value,
      sell_value = excluded.sell_value,
      dii_buy_value = excluded.dii_buy_value,
      dii_sell_value = excluded.dii_sell_value,
      dii_net_flow_local = excluded.dii_net_flow_local,
      currency = excluded.currency,
      source = excluded.source,
      created_at = datetime('now')
  `);
  const insertMany = db.transaction((rows: typeof arguments[0]) => {
    for (const row of rows) {
      stmt.run(row.market, row.date, row.netFlowLocal, row.netFlowUsd,
        row.buyValue, row.sellValue,
        row.diiBuyValue ?? null, row.diiSellValue ?? null, row.diiNetFlowLocal ?? null,
        row.currency, row.source);
    }
  });
  insertMany(rows);
}

export function getFlows(
  market: string,
  from?: string,
  to?: string
): MarketFlowRecord[] {
  const db = getDb();
  let sql = 'SELECT * FROM flows WHERE market = ?';
  const params: (string)[] = [market];

  if (from) {
    sql += ' AND date >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND date <= ?';
    params.push(to);
  }
  sql += ' ORDER BY date ASC';

  return db.prepare(sql).all(...params) as MarketFlowRecord[];
}

export function getAllFlows(from?: string, to?: string): Record<string, MarketFlowRecord[]> {
  const db = getDb();
  let sql = 'SELECT * FROM flows WHERE 1=1';
  const params: string[] = [];

  if (from) {
    sql += ' AND date >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND date <= ?';
    params.push(to);
  }
  sql += ' ORDER BY market, date ASC';

  const rows = db.prepare(sql).all(...params) as MarketFlowRecord[];
  const result: Record<string, MarketFlowRecord[]> = {};
  for (const row of rows) {
    if (!result[row.market]) result[row.market] = [];
    result[row.market].push(row);
  }
  return result;
}

export function getSyncStatus(market?: string): SyncStatus[] {
  const db = getDb();
  const markets: MarketId[] = ['india', 'japan', 'china', 'us', 'europe', 'em'];

  if (market) {
    const row = db.prepare('SELECT * FROM sync_state WHERE market = ?').get(market) as {
      market: string; last_synced_date: string | null; last_sync_timestamp: string | null; status: string;
    } | undefined;
    return [{
      market: market as MarketId,
      lastSyncedDate: row?.last_synced_date ?? null,
      lastSyncTimestamp: row?.last_sync_timestamp ?? null,
      status: (row?.status as SyncStatus['status']) ?? 'never',
    }];
  }

  return markets.map(m => {
    const row = db.prepare('SELECT * FROM sync_state WHERE market = ?').get(m) as {
      market: string; last_synced_date: string | null; last_sync_timestamp: string | null; status: string;
    } | undefined;
    return {
      market: m,
      lastSyncedDate: row?.last_synced_date ?? null,
      lastSyncTimestamp: row?.last_sync_timestamp ?? null,
      status: (row?.status as SyncStatus['status']) ?? 'never',
    };
  });
}

export function updateSyncState(market: string, lastSyncedDate: string, status: string): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO sync_state (market, last_synced_date, last_sync_timestamp, status)
    VALUES (?, ?, datetime('now'), ?)
    ON CONFLICT(market) DO UPDATE SET
      last_synced_date = excluded.last_synced_date,
      last_sync_timestamp = datetime('now'),
      status = excluded.status
  `).run(market, lastSyncedDate, status);
}

export function getLatestFlowDate(market: string): string | null {
  const db = getDb();
  const row = db.prepare('SELECT MAX(date) as max_date FROM flows WHERE market = ?').get(market) as { max_date: string | null } | undefined;
  return row?.max_date ?? null;
}

export function getYtdCumulative(market: string): number {
  const db = getDb();
  const year = new Date().getFullYear();
  const row = db.prepare(`
    SELECT COALESCE(SUM(net_flow_usd), 0) as total
    FROM flows WHERE market = ? AND date >= ?
  `).get(market, `${year}-01-01`) as { total: number };
  return row.total;
}

export function getYtdCumulativeLocal(market: string): number {
  const db = getDb();
  const year = new Date().getFullYear();
  const row = db.prepare(`
    SELECT COALESCE(SUM(net_flow_local), 0) as total
    FROM flows WHERE market = ? AND date >= ?
  `).get(market, `${year}-01-01`) as { total: number };
  return row.total;
}

export function getSparklineData(market: string, days: number = 30): number[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT net_flow_usd FROM flows
    WHERE market = ? AND net_flow_usd IS NOT NULL
    ORDER BY date DESC LIMIT ?
  `).all(market, days) as { net_flow_usd: number }[];
  return rows.reverse().map(r => r.net_flow_usd);
}

export function getLatestFlow(market: string): MarketFlowRecord | null {
  const db = getDb();
  return (db.prepare('SELECT * FROM flows WHERE market = ? ORDER BY date DESC LIMIT 1').get(market) as MarketFlowRecord) ?? null;
}

export function getFlowsForTrend(market: string, days: number): MarketFlowRecord[] {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM flows WHERE market = ? ORDER BY date DESC LIMIT ?
  `).all(market, days) as MarketFlowRecord[];
}
