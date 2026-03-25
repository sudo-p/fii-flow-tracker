import type { DataProvider, FlowDataPoint } from './base.js';

// US foreign investor activity proxied through ETF flows
// Requires FINNHUB_API_KEY for live data

export const usProvider: DataProvider = {
  market: 'us',

  async fetchHistorical(_fromDate: string, _toDate: string): Promise<FlowDataPoint[]> {
    console.log('[US] Live historical fetch not implemented — will use seed data');
    return [];
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    console.log('[US] Live latest fetch not implemented — will use seed data');
    return [];
  },
};
