import type { DataProvider, FlowDataPoint } from './base.js';

// Japan foreign investment data is weekly from TSE/MOF
// Live fetching is complex (PDF/Excel), so this provider uses seed data
// and can be extended to scrape TradingEconomics

export const japanProvider: DataProvider = {
  market: 'japan',

  async fetchHistorical(_fromDate: string, _toDate: string): Promise<FlowDataPoint[]> {
    console.log('[Japan] Live historical fetch not implemented — will use seed data');
    return [];
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    console.log('[Japan] Live latest fetch not implemented — will use seed data');
    return [];
  },
};
