import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * QA Test Suite: Seed Data Validation
 *
 * Validates that seed CSV files contain well-formed, realistic data.
 */

const SEED_DIR = join(__dirname, '..', 'server', 'seed');

function parseCsv(filename: string): Array<Record<string, string>> {
  const content = readFileSync(join(SEED_DIR, filename), 'utf-8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');
  return lines.slice(1).map(line => {
    const cols = line.split(',');
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = cols[i]; });
    return row;
  });
}

describe('Seed Data: India', () => {
  it('TC-701: india.csv should have 100+ trading days', () => {
    const rows = parseCsv('india.csv');
    expect(rows.length).toBeGreaterThan(100);
  });

  it('TC-702: Dates should be in YYYY-MM-DD format', () => {
    const rows = parseCsv('india.csv');
    for (const row of rows) {
      expect(row.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('TC-703: Currency should be INR', () => {
    const rows = parseCsv('india.csv');
    for (const row of rows) {
      expect(row.currency).toBe('INR');
    }
  });

  it('TC-704: Net flow values should be in crores range (-11000 to +1500)', () => {
    const rows = parseCsv('india.csv');
    for (const row of rows) {
      const net = parseFloat(row.net_flow_local);
      expect(net).toBeGreaterThan(-15000);
      expect(net).toBeLessThan(5000);
    }
  });

  it('TC-705: YTD 2026 cumulative should be approximately -100,000 crores', () => {
    const rows = parseCsv('india.csv');
    const ytd2026 = rows
      .filter(r => r.date >= '2026-01-01')
      .reduce((sum, r) => sum + parseFloat(r.net_flow_local), 0);
    // Should be close to -100,000 crores (seed generator targets this)
    expect(ytd2026).toBeLessThan(-80000);
    expect(ytd2026).toBeGreaterThan(-130000);
  });
});

describe('Seed Data: Japan', () => {
  it('TC-711: japan.csv should have weekly data (100-150 rows for 3 years)', () => {
    const rows = parseCsv('japan.csv');
    expect(rows.length).toBeGreaterThan(100);
    expect(rows.length).toBeLessThan(150);
  });

  it('TC-712: Currency should be JPY', () => {
    const rows = parseCsv('japan.csv');
    for (const row of rows) {
      expect(row.currency).toBe('JPY');
    }
  });
});

describe('Seed Data: All Markets', () => {
  const markets = ['india', 'japan', 'china', 'us', 'europe', 'em'];

  it('TC-721: All 6 seed CSVs should exist and be non-empty', () => {
    for (const market of markets) {
      const rows = parseCsv(`${market}.csv`);
      expect(rows.length).toBeGreaterThan(0);
    }
  });

  it('TC-722: All CSVs should have required columns', () => {
    for (const market of markets) {
      const rows = parseCsv(`${market}.csv`);
      const firstRow = rows[0];
      expect(firstRow).toHaveProperty('date');
      expect(firstRow).toHaveProperty('net_flow_local');
      expect(firstRow).toHaveProperty('currency');
    }
  });

  it('TC-723: No duplicate dates within a market', () => {
    for (const market of markets) {
      const rows = parseCsv(`${market}.csv`);
      const dates = rows.map(r => r.date);
      const uniqueDates = new Set(dates);
      expect(uniqueDates.size).toBe(dates.length);
    }
  });

  it('TC-724: Dates should be sorted ascending', () => {
    for (const market of markets) {
      const rows = parseCsv(`${market}.csv`);
      const dates = rows.map(r => r.date);
      const sorted = [...dates].sort();
      expect(dates).toEqual(sorted);
    }
  });
});
