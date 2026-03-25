import { describe, it, expect } from 'vitest';

/**
 * QA Test Suite: API Endpoint Response Validation (POST-FIX)
 *
 * Tests the live API responses from the running server.
 * Requires the server to be running on port 3001.
 */

const BASE_URL = 'http://localhost:3001';

async function fetchJson(path: string): Promise<unknown> {
  const resp = await fetch(`${BASE_URL}${path}`);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} on ${path}`);
  return resp.json();
}

describe('API: /api/summary/today', () => {
  it('TC-301: Should return summaries for all 6 markets', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    expect(data).toHaveLength(6);
    const markets = data.map(d => d.market);
    expect(markets).toContain('india');
    expect(markets).toContain('japan');
    expect(markets).toContain('china');
    expect(markets).toContain('us');
    expect(markets).toContain('europe');
    expect(markets).toContain('em');
  });

  it('TC-302: Each summary should have required fields', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    for (const summary of data) {
      expect(summary).toHaveProperty('market');
      expect(summary).toHaveProperty('latestDate');
      expect(summary).toHaveProperty('netFlowUsd');
      expect(summary).toHaveProperty('cumulativeYtdUsd');
      expect(summary).toHaveProperty('trend7d');
      expect(summary).toHaveProperty('trend30d');
      expect(summary).toHaveProperty('sparkline');
    }
  });

  it('TC-303: India cumulative YTD USD should be in billions (> $1B)', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    const india = data.find(d => d.market === 'india');
    expect(india).toBeDefined();

    const cumYtdUsd = india!.cumulativeYtdUsd as number;
    // India YTD 2026 outflow is ~$10-13B
    expect(Math.abs(cumYtdUsd)).toBeGreaterThan(1_000_000_000);
    expect(cumYtdUsd).toBeLessThan(0); // should be negative (selling)
  });

  it('TC-304: US daily net flow should be in millions range', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    const us = data.find(d => d.market === 'us');
    expect(us).toBeDefined();

    const netFlowUsd = us!.netFlowUsd as number;
    // US daily flow is typically $50M-$800M
    expect(Math.abs(netFlowUsd)).toBeGreaterThan(1_000_000);
  });

  it('TC-305: Japan net flow should be in hundreds of millions or billions', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    const japan = data.find(d => d.market === 'japan');
    expect(japan).toBeDefined();

    const netFlowUsd = japan!.netFlowUsd as number;
    // Japan weekly flow is in billions
    expect(Math.abs(netFlowUsd)).toBeGreaterThan(100_000_000);
  });

  it('TC-306: Sparkline should have up to 30 data points', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    for (const summary of data) {
      const sparkline = summary.sparkline as number[];
      expect(sparkline.length).toBeGreaterThanOrEqual(20);
      expect(sparkline.length).toBeLessThanOrEqual(30);
    }
  });

  it('TC-307: India trend should be "down" (heavy selling)', async () => {
    const data = await fetchJson('/api/summary/today') as Array<Record<string, unknown>>;
    const india = data.find(d => d.market === 'india');
    expect(india!.trend30d).toBe('down');
  });
});

describe('API: /api/flows/all', () => {
  it('TC-401: Should return flow data for all 6 markets', async () => {
    const data = await fetchJson('/api/flows/all') as Record<string, unknown[]>;
    expect(Object.keys(data)).toHaveLength(6);
    expect(data).toHaveProperty('india');
    expect(data).toHaveProperty('japan');
    expect(data).toHaveProperty('china');
    expect(data).toHaveProperty('us');
    expect(data).toHaveProperty('europe');
    expect(data).toHaveProperty('em');
  });

  it('TC-402: India should have 200+ daily records (1 year of seed data)', async () => {
    const data = await fetchJson('/api/flows/all') as Record<string, unknown[]>;
    expect(data.india.length).toBeGreaterThan(200);
  });

  it('TC-403: Japan should have weekly (fewer) records', async () => {
    const data = await fetchJson('/api/flows/all') as Record<string, unknown[]>;
    expect(data.japan.length).toBeGreaterThan(100);
    expect(data.japan.length).toBeLessThan(150);
  });

  it('TC-404: Flow records should have required fields', async () => {
    const data = await fetchJson('/api/flows/all') as Record<string, Array<Record<string, unknown>>>;
    const indiaFirst = data.india[0];
    expect(indiaFirst).toHaveProperty('date');
    expect(indiaFirst).toHaveProperty('netFlowLocal');
    expect(indiaFirst).toHaveProperty('netFlowUsd');
    expect(indiaFirst).toHaveProperty('currency');
  });

  it('TC-405: netFlowUsd values should be in real USD (millions magnitude)', async () => {
    const data = await fetchJson('/api/flows/all') as Record<string, Array<Record<string, unknown>>>;

    // US record — should be in millions
    const usRecord = data.us[data.us.length - 1];
    const usNetUsd = usRecord.netFlowUsd as number;
    expect(Math.abs(usNetUsd)).toBeGreaterThan(1_000_000);

    // India record — should be in hundreds of millions
    const indiaRecord = data.india[data.india.length - 1];
    const indiaNetUsd = indiaRecord.netFlowUsd as number;
    expect(Math.abs(indiaNetUsd)).toBeGreaterThan(1_000_000);
  });

  it('TC-406: Date range filtering should work', async () => {
    const data = await fetchJson('/api/flows/all?from=2026-03-01&to=2026-03-24') as Record<string, Array<Record<string, unknown>>>;
    for (const market of Object.keys(data)) {
      for (const record of data[market]) {
        const date = record.date as string;
        expect(date >= '2026-03-01').toBe(true);
        expect(date <= '2026-03-24').toBe(true);
      }
    }
  });
});

describe('API: /api/sync/status', () => {
  it('TC-501: Should return sync status for all 6 markets', async () => {
    const data = await fetchJson('/api/sync/status') as Array<Record<string, unknown>>;
    expect(data).toHaveLength(6);
  });

  it('TC-502: All markets should have status "ok"', async () => {
    const data = await fetchJson('/api/sync/status') as Array<Record<string, unknown>>;
    for (const status of data) {
      expect(status.status).toBe('ok');
    }
  });

  it('TC-503: All markets should have a lastSyncedDate in YYYY-MM-DD format', async () => {
    const data = await fetchJson('/api/sync/status') as Array<Record<string, unknown>>;
    for (const status of data) {
      expect(status.lastSyncedDate).toBeTruthy();
      expect(status.lastSyncedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('API: /api/health', () => {
  it('TC-601: Health endpoint should return ok', async () => {
    const data = await fetchJson('/api/health') as Record<string, unknown>;
    expect(data.status).toBe('ok');
    expect(data).toHaveProperty('timestamp');
  });
});
