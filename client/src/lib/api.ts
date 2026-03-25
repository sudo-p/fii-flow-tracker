import axios from 'axios';
import type { MarketSummary, SyncStatus, FlowDataPoint, MarketId } from '../../../shared/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

export async function fetchSummary(): Promise<MarketSummary[]> {
  const { data } = await api.get('/summary/today');
  return data;
}

export async function fetchFlows(
  market: MarketId,
  from?: string,
  to?: string
): Promise<{ market: MarketId; data: FlowDataPoint[] }> {
  const params: Record<string, string> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get(`/flows/${market}`, { params });
  return data;
}

export async function fetchAllFlows(
  from?: string,
  to?: string
): Promise<Record<string, FlowDataPoint[]>> {
  const params: Record<string, string> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get('/flows/all', { params });
  return data;
}

export async function fetchSyncStatus(): Promise<SyncStatus[]> {
  const { data } = await api.get('/sync/status');
  return data;
}

export async function triggerSync(market?: string): Promise<void> {
  await api.post('/sync/trigger', market ? { market } : {});
}

// ─── Varun Malhotra / FLIP Framework APIs ───

import type {
  VarunCurrentResponse, VarunHistoryResponse,
  IndiaValuation, CorrectionScenario, SegmentValuation,
  VarunWeights,
} from '../../../shared/types';

export async function fetchVarunCurrent(): Promise<VarunCurrentResponse> {
  const { data } = await api.get('/varun/current');
  return data;
}

export async function fetchVarunHistory(from?: string, to?: string): Promise<VarunHistoryResponse> {
  const params: Record<string, string> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get('/varun/history', { params });
  return data;
}

export async function fetchVarunIndicators(from?: string, to?: string): Promise<IndiaValuation[]> {
  const params: Record<string, string> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get('/varun/indicators', { params });
  return data;
}

export async function fetchVarunScenarios(date?: string): Promise<CorrectionScenario[]> {
  const params: Record<string, string> = {};
  if (date) params.date = date;
  const { data } = await api.get('/varun/scenarios', { params });
  return data;
}

export async function fetchVarunSegments(): Promise<SegmentValuation[]> {
  const { data } = await api.get('/varun/segments');
  return data;
}

export async function fetchVarunWeights(): Promise<VarunWeights> {
  const { data } = await api.get('/varun/weights');
  return data;
}

export async function fetchDiiData(from?: string, to?: string): Promise<{ date: string; fiiNet: number; diiNet: number; netInstitutional: number }[]> {
  const params: Record<string, string> = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await api.get('/varun/dii', { params });
  return data;
}

export async function updateVarunSettings(settings: {
  hasRecordIpo?: boolean;
  ipoFrenzy?: boolean;
  weights?: Partial<VarunWeights>;
}): Promise<void> {
  await api.post('/varun/settings', settings);
}
