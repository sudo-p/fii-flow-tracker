export interface FlowDataPoint {
  date: string;
  netFlowLocal: number;
  netFlowUsd: number | null;
  buyValue: number | null;
  sellValue: number | null;
  diiBuyValue: number | null;
  diiSellValue: number | null;
  diiNetFlowLocal: number | null;
  currency: string;
  source: string;
}

export interface DataProvider {
  market: string;
  fetchHistorical(fromDate: string, toDate: string): Promise<FlowDataPoint[]>;
  fetchLatest(): Promise<FlowDataPoint[]>;
}
