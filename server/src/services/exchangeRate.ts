import axios from 'axios';
import { getDb } from '../db/schema.js';

const FALLBACK_RATES: Record<string, number> = {
  INR: 0.01176,  // 1 INR = ~0.01176 USD (85 INR/USD)
  JPY: 0.00667,  // 1 JPY = ~0.00667 USD (150 JPY/USD)
  CNY: 0.1370,   // 1 CNY = ~0.137 USD (7.3 CNY/USD)
  EUR: 1.0850,   // 1 EUR = ~1.085 USD
  GBP: 1.2650,
  USD: 1.0,
};

export function getExchangeRate(currency: string, _date?: string): number {
  if (currency === 'USD') return 1.0;

  const db = getDb();
  if (_date) {
    const row = db.prepare(
      'SELECT rate_to_usd FROM exchange_rates WHERE currency = ? AND date <= ? ORDER BY date DESC LIMIT 1'
    ).get(currency, _date) as { rate_to_usd: number } | undefined;
    if (row) return row.rate_to_usd;
  }

  // Try most recent rate
  const latest = db.prepare(
    'SELECT rate_to_usd FROM exchange_rates WHERE currency = ? ORDER BY date DESC LIMIT 1'
  ).get(currency) as { rate_to_usd: number } | undefined;
  if (latest) return latest.rate_to_usd;

  return FALLBACK_RATES[currency] ?? 1.0;
}

export function convertToUsd(amount: number, currency: string, date?: string): number {
  const rate = getExchangeRate(currency, date);
  return amount * rate;
}

export async function fetchAndStoreExchangeRates(): Promise<void> {
  try {
    const resp = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 10000 });
    const rates = resp.data?.rates as Record<string, number> | undefined;
    if (!rates) return;

    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const stmt = db.prepare(`
      INSERT INTO exchange_rates (date, currency, rate_to_usd)
      VALUES (?, ?, ?)
      ON CONFLICT(date, currency) DO UPDATE SET rate_to_usd = excluded.rate_to_usd
    `);

    const currencies = ['INR', 'JPY', 'CNY', 'EUR', 'GBP'];
    for (const cur of currencies) {
      if (rates[cur]) {
        stmt.run(today, cur, 1 / rates[cur]);
      }
    }
    console.log('[FX] Exchange rates updated for', today);
  } catch (err) {
    console.warn('[FX] Failed to fetch exchange rates, using fallbacks:', (err as Error).message);
  }
}
