import type { DataProvider, FlowDataPoint } from './base.js';

export const emProvider: DataProvider = {
  market: 'em',

  async fetchHistorical(_fromDate: string, _toDate: string): Promise<FlowDataPoint[]> {
    console.log('[EM] Live historical fetch not implemented — will use seed data');
    return [];
  },

  async fetchLatest(): Promise<FlowDataPoint[]> {
    console.log('[EM] Live latest fetch not implemented — will use seed data');
    return [];
  },
};
