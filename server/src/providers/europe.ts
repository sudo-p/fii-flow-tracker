import type { DataProvider, FlowDataPoint } from './base.js';

export const europeProvider: DataProvider = {
  market: 'europe',

  async fetchHistorical(_fromDate: string, _toDate: string): Promise<FlowDataPoint[]> {
    console.log('[Europe] Live historical fetch not implemented — will use seed data');
    return [];
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    console.log('[Europe] Live latest fetch not implemented — will use seed data');
    return [];
  },
};
