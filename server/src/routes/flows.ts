import { Router } from 'express';
import { getFlows, getAllFlows } from '../db/queries.js';

const router = Router();

router.get('/all', (req, res) => {
  const { from, to } = req.query as { from?: string; to?: string };
  const data = getAllFlows(from, to);

  // Transform to FlowDataPoint format
  const result: Record<string, Array<{
    date: string;
    netFlowLocal: number;
    netFlowUsd: number | null;
    buyValue: number | null;
    sellValue: number | null;
    currency: string;
    source: string;
  }>> = {};

  for (const [market, records] of Object.entries(data)) {
    result[market] = records.map(r => ({
      date: r.date,
      netFlowLocal: r.net_flow_local,
      netFlowUsd: r.net_flow_usd,
      buyValue: r.buy_value,
      sellValue: r.sell_value,
      currency: r.currency,
      source: r.source,
    }));
  }

  res.json(result);
});

router.get('/:market', (req, res) => {
  const { market } = req.params;
  const { from, to } = req.query as { from?: string; to?: string };
  const records = getFlows(market, from, to);

  const data = records.map(r => ({
    date: r.date,
    netFlowLocal: r.net_flow_local,
    netFlowUsd: r.net_flow_usd,
    buyValue: r.buy_value,
    sellValue: r.sell_value,
    currency: r.currency,
    source: r.source,
  }));

  res.json({ market, data });
});

export default router;
