export interface FlowDataPoint {
  date: string;
  netFlowLocal: number;
  netFlowUsd: number | null;
  buyValue: number | null;
  sellValue: number | null;
  currency: string;
  source: string;
}

export interface MarketFlowRecord {
  id: number;
  market: MarketId;
  date: string;
  net_flow_local: number;
  net_flow_usd: number | null;
  buy_value: number | null;
  sell_value: number | null;
  currency: string;
  source: string;
  created_at: string;
}

export type MarketId = 'india' | 'japan' | 'china' | 'us' | 'europe' | 'em';

export interface MarketMeta {
  id: MarketId;
  name: string;
  flag: string;
  currency: string;
  currencySymbol: string;
  frequency: 'daily' | 'weekly';
}

export const MARKETS: Record<MarketId, MarketMeta> = {
  india: { id: 'india', name: 'India', flag: '\u{1F1EE}\u{1F1F3}', currency: 'INR', currencySymbol: '\u20B9', frequency: 'daily' },
  japan: { id: 'japan', name: 'Japan', flag: '\u{1F1EF}\u{1F1F5}', currency: 'JPY', currencySymbol: '\u00A5', frequency: 'weekly' },
  china: { id: 'china', name: 'China', flag: '\u{1F1E8}\u{1F1F3}', currency: 'CNY', currencySymbol: '\u00A5', frequency: 'daily' },
  us: { id: 'us', name: 'United States', flag: '\u{1F1FA}\u{1F1F8}', currency: 'USD', currencySymbol: '$', frequency: 'daily' },
  europe: { id: 'europe', name: 'Europe', flag: '\u{1F1EA}\u{1F1FA}', currency: 'EUR', currencySymbol: '\u20AC', frequency: 'daily' },
  em: { id: 'em', name: 'Emerging Markets', flag: '\u{1F30D}', currency: 'USD', currencySymbol: '$', frequency: 'daily' },
};

export type Timeframe = '1W' | '1M' | '3M' | '6M' | '1Y' | 'ALL';
export type ChartType = 'line' | 'area' | 'bar';

export interface SyncStatus {
  market: MarketId;
  lastSyncedDate: string | null;
  lastSyncTimestamp: string | null;
  status: 'ok' | 'error' | 'stale' | 'never';
}

export interface MarketSummary {
  market: MarketId;
  latestDate: string | null;
  netFlow: number | null;
  netFlowUsd: number | null;
  cumulativeYtd: number | null;
  cumulativeYtdUsd: number | null;
  trend7d: 'up' | 'down' | 'flat';
  trend30d: 'up' | 'down' | 'flat';
  sparkline: number[];
}

export interface FlowsResponse {
  market: MarketId;
  data: FlowDataPoint[];
}

export interface AllFlowsResponse {
  [market: string]: FlowDataPoint[];
}

export interface MarketStats {
  avgDailyFlow: number;
  maxInflowDay: { date: string; value: number } | null;
  maxOutflowDay: { date: string; value: number } | null;
  currentStreak: { type: 'buying' | 'selling' | 'none'; days: number };
  totalDays: number;
}

// ─── Varun Malhotra / FLIP Framework Types ───

export type VarunSignalName =
  | 'JAAN_LAGAO'
  | 'STRONG_BUY'
  | 'BUY'
  | 'HOLD'
  | 'RAISE_CASH'
  | 'MAX_CAUTION'
  | 'EXTREME_CAUTION';

export type PeZone =
  | 'crisis'
  | 'extremely_cheap'
  | 'cheap'
  | 'fair'
  | 'slightly_rich'
  | 'expensive'
  | 'euphoria';

export type McapGdpZone =
  | 'generational'
  | 'crisis_cheap'
  | 'cheap'
  | 'fair'
  | 'rich'
  | 'extreme_overvaluation';

export type TrendDirection = 'uptrend' | 'downtrend' | 'sideways';

export type SegmentRec = 'buy' | 'hold' | 'reduce' | 'avoid' | 'wait';

export interface IndiaValuation {
  date: string;
  nifty50Pe: number | null;
  nifty50Eps: number | null;
  nifty50Level: number | null;
  nifty5052wHigh: number | null;
  nifty5052wLow: number | null;
  niftyNext50Pe: number | null;
  midcap150Pe: number | null;
  smallcap250Pe: number | null;
  bondYield10y: number | null;
  repoRate: number | null;
  pmi: number | null;
  marketCapGdp: number | null;
  earningsGrowthYoy: number | null;
}

export type FiiDiiDivergence = 'fii_sell_dii_buy' | 'both_buying' | 'both_selling' | 'fii_buy_dii_sell' | 'neutral';

export interface VarunSignal {
  date: string;
  peScore: number;
  mcapGdpScore: number;
  trendScore: number;
  peVsBondScore: number;
  earningsModifier: number;
  sentimentModifier: number;
  compositeScore: number;
  signalName: VarunSignalName;
  cashTargetLow: number;
  cashTargetHigh: number;
  peValue: number;
  peZone: PeZone;
  mcapGdpValue: number | null;
  mcapGdpZone: McapGdpZone | null;
  trendDirection: TrendDirection;
  equityEarningsYield: number | null;
  fairPeFromBonds: number | null;
  nifty50Recommendation: SegmentRec;
  next50Recommendation: SegmentRec;
  midcapRecommendation: SegmentRec;
  smallcapRecommendation: SegmentRec;
  commentary: string | null;
  distanceFrom52wHigh: number | null;
  fiiDiiDivergence: FiiDiiDivergence | null;
  consecutiveFiiSellingDays: number | null;
}

export interface CorrectionScenario {
  date: string;
  scenarioType: 'price_only' | 'earnings_only' | 'combined';
  label: string;
  assumedPriceChange: number | null;
  assumedEarningsGrowth: number | null;
  resultingNiftyLevel: number | null;
  resultingPe: number;
  resultingPeZone: PeZone;
}

export interface SegmentValuation {
  segment: string;
  currentPe: number | null;
  historicalAvgPe: number;
  premium: number | null;
  peZone: string;
  recommendation: SegmentRec;
}

export interface VarunWeights {
  peWeight: number;           // multiplier for PE score (default 1)
  mcapGdpWeight: number;      // multiplier for MCap/GDP score (default 1)
  trendWeight: number;        // multiplier for trend score (default 1)
  peVsBondWeight: number;     // multiplier for PE vs bond score (default 1)
  earningsWeight: number;     // multiplier for earnings modifier (default 1)
  sentimentWeight: number;    // multiplier for sentiment modifier (default 1)
}

export interface VarunCurrentResponse {
  signal: VarunSignal;
  indicators: IndiaValuation;
  segments: SegmentValuation[];
  scenarios: CorrectionScenario[];
  risks: VarunRisks;
}

export interface VarunRisks {
  bullishTriggers: string[];
  bearishTriggers: string[];
  keyLevels: { label: string; value: string }[];
}

export interface VarunHistoryResponse {
  signals: VarunSignal[];
}

export interface HistoricalEvent {
  date: string;
  event: string;
  pe: string;
  mcapGdp: string;
  trend: string;
  call: string;
  outcome: string;
}
