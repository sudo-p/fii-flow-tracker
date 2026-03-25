import axios from 'axios';
import type { DataProvider, FlowDataPoint } from './base.js';

const NSE_BASE = 'https://www.nseindia.com';
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let cookies: string = '';
let cookieTimestamp = 0;
const COOKIE_REFRESH_MS = 30 * 60 * 1000;

async function refreshCookies(): Promise<void> {
  const now = Date.now();
  if (cookies && now - cookieTimestamp < COOKIE_REFRESH_MS) return;

  try {
    const resp = await axios.get(NSE_BASE, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 10000,
    });
    const setCookies = resp.headers['set-cookie'];
    if (setCookies) {
      cookies = setCookies.map((c: string) => c.split(';')[0]).join('; ');
      cookieTimestamp = now;
    }
  } catch {
    console.warn('[India] Failed to refresh NSE cookies');
  }
}

async function fetchNseApi(url: string): Promise<unknown> {
  await refreshCookies();
  const resp = await axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json',
      'Referer': NSE_BASE,
      'Cookie': cookies,
    },
    timeout: 15000,
  });
  return resp.data;
}

function parseDate(ddmmyyyy: string): string {
  // NSE returns dates as "DD-Mon-YYYY" or "DD-MM-YYYY"
  const parts = ddmmyyyy.split('-');
  if (parts.length !== 3) return ddmmyyyy;
  const day = parts[0].padStart(2, '0');
  const monthStr = parts[1];
  const year = parts[2];

  const months: Record<string, string> = {
    Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
    Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
  };
  const month = months[monthStr] || monthStr.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseCroreValue(val: string | number): number {
  if (typeof val === 'number') return val;
  return parseFloat(val.replace(/,/g, '')) || 0;
}

export const indiaProvider: DataProvider = {
  market: 'india',

  async fetchHistorical(fromDate: string, toDate: string): Promise<FlowDataPoint[]> {
    try {
      // Convert YYYY-MM-DD to DD-MM-YYYY for NSE API
      const from = fromDate.split('-').reverse().join('-');
      const to = toDate.split('-').reverse().join('-');
      const url = `${NSE_BASE}/api/historical/fpiDiiTradeReact?from=${from}&to=${to}`;
      const data = await fetchNseApi(url) as Array<Record<string, string | number>>;

      if (!Array.isArray(data)) return [];

      return data.map(row => {
        const buyVal = parseCroreValue(row['fii_dii_buy_value'] || row['buyValue'] || row['fii_buy_value'] || 0);
        const sellVal = parseCroreValue(row['fii_dii_sell_value'] || row['sellValue'] || row['fii_sell_value'] || 0);
        const netVal = parseCroreValue(row['fii_dii_net_value'] || row['netValue'] || row['fii_net_value'] || 0);
        return {
          date: parseDate(String(row['date'] || row['Date'] || '')),
          netFlowLocal: netVal,
          netFlowUsd: null,
          buyValue: buyVal,
          sellValue: sellVal,
          diiBuyValue: null,
          diiSellValue: null,
          diiNetFlowLocal: null,
          currency: 'INR',
          source: 'nse',
        };
      }).filter(p => p.date.length === 10);
    } catch (err) {
      console.error('[India] Historical fetch failed:', (err as Error).message);
      return [];
    }
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    try {
      const data = await fetchNseApi(`${NSE_BASE}/api/fiidiiTradeReact`) as Array<Record<string, string | number>>;
      if (!Array.isArray(data)) return [];

      const fiiRow = data.find(r => String(r['category']).toUpperCase().includes('FII') || String(r['category']).toUpperCase().includes('FPI'));
      if (!fiiRow) return [];

      const buyVal = parseCroreValue(fiiRow['buyValue'] || 0);
      const sellVal = parseCroreValue(fiiRow['sellValue'] || 0);
      const netVal = parseCroreValue(fiiRow['netValue'] || 0);

      return [{
        date: parseDate(String(fiiRow['date'] || '')),
        netFlowLocal: netVal,
        netFlowUsd: null,
        buyValue: buyVal,
        sellValue: sellVal,
        diiBuyValue: null,
        diiSellValue: null,
        diiNetFlowLocal: null,
        currency: 'INR',
        source: 'nse',
      }];
    } catch (err) {
      console.error('[India] Latest fetch failed:', (err as Error).message);
      return [];
    }
  },
};
