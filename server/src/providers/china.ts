import type { DataProvider, FlowDataPoint } from './base.js';

// China Stock Connect (northbound) data from HKEX
// Live fetching requires parsing HKEX JSON endpoints
// Falls back to seed data

export const chinaProvider: DataProvider = {
  market: 'china',

  async fetchHistorical(_fromDate: string, _toDate: string): Promise<FlowDataPoint[]> {
    console.log('[China] Live historical fetch not implemented — will use seed data');
    return [];
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    console.log('[China] Live latest fetch not implemented — will use seed data');
    return [];
  },
};
