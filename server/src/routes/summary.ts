import { Router } from 'express';
import {
  getLatestFlow,
  getYtdCumulative,
  getYtdCumulativeLocal,
  getSparklineData,
  getFlowsForTrend,
} from '../db/queries.js';
import type { MarketId, MarketSummary } from '../../../shared/types.js';

const router = Router();

const MARKET_IDS: MarketId[] = ['india', 'japan', 'china', 'us', 'europe', 'em'];

function computeTrend(records: Array<{ net_flow_usd: number | null }>): 'up' | 'down' | 'flat' {
  if (records.length < 2) return 'flat';
  const values = records.filter(r => r.net_flow_usd !== null).map(r => r.net_flow_usd!);
  if (values.length < 2) return 'flat';
  const sum = values.reduce((a, b) => a + b, 0);
  if (Math.abs(sum) < 0.001) return 'flat';
  return sum > 0 ? 'up' : 'down';
}

router.get('/today', (_req, res) => {
  const summaries: MarketSummary[] = MARKET_IDS.map(market => {
    const latest = getLatestFlow(market);
    const cumYtdUsd = getYtdCumulative(market);
    const cumYtdLocal = getYtdCumulativeLocal(market);
    const sparkline = getSparklineData(market, 30);
    const trend7dRecords = getFlowsForTrend(market, 7);
    const trend30dRecords = getFlowsForTrend(market, 30);

    return {
      market,
      latestDate: latest?.date ?? null,
      netFlow: latest?.net_flow_local ?? null,
      netFlowUsd: latest?.net_flow_usd ?? null,
      cumulativeYtd: cumYtdLocal,
      cumulativeYtdUsd: cumYtdUsd,
      trend7d: computeTrend(trend7dRecords),
      trend30d: computeTrend(trend30dRecords),
      sparkline,
    };
  });

  res.json(summaries);
});

export default router;
