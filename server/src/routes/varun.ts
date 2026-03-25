import { Router } from 'express';
import { getDb } from '../db/schema.js';
import { computeAndStoreLatest, getPeZone, getMcapGdpZone, getWeights } from '../services/varun-signal.js';
import type {
  VarunSignal, IndiaValuation, SegmentValuation,
  CorrectionScenario, VarunSignalName, PeZone, McapGdpZone,
  TrendDirection, SegmentRec, FiiDiiDivergence, VarunWeights, VarunRisks,
} from '../../../shared/types.js';

const router = Router();

function mapSignalRow(row: Record<string, unknown>): VarunSignal {
  return {
    date: row.date as string,
    peScore: row.pe_score as number,
    mcapGdpScore: row.mcap_gdp_score as number,
    trendScore: row.trend_score as number,
    peVsBondScore: row.pe_vs_bond_score as number,
    earningsModifier: row.earnings_modifier as number,
    sentimentModifier: row.sentiment_modifier as number,
    compositeScore: row.composite_score as number,
    signalName: row.signal_name as VarunSignalName,
    cashTargetLow: row.cash_target_low as number,
    cashTargetHigh: row.cash_target_high as number,
    peValue: row.pe_value as number,
    peZone: row.pe_zone as PeZone,
    mcapGdpValue: row.mcap_gdp_value as number | null,
    mcapGdpZone: row.mcap_gdp_zone as McapGdpZone | null,
    trendDirection: row.trend_direction as TrendDirection,
    equityEarningsYield: row.equity_earnings_yield as number | null,
    fairPeFromBonds: row.fair_pe_from_bonds as number | null,
    nifty50Recommendation: row.nifty50_recommendation as SegmentRec,
    next50Recommendation: row.next50_recommendation as SegmentRec,
    midcapRecommendation: row.midcap_recommendation as SegmentRec,
    smallcapRecommendation: row.smallcap_recommendation as SegmentRec,
    commentary: (row.commentary as string) ?? null,
    distanceFrom52wHigh: (row.distance_from_52w_high as number) ?? null,
    fiiDiiDivergence: (row.fii_dii_divergence as FiiDiiDivergence) ?? null,
    consecutiveFiiSellingDays: (row.consecutive_fii_selling_days as number) ?? null,
  };
}

function mapValuationRow(row: Record<string, unknown>): IndiaValuation {
  return {
    date: row.date as string,
    nifty50Pe: row.nifty50_pe as number | null,
    nifty50Eps: row.nifty50_eps as number | null,
    nifty50Level: row.nifty50_level as number | null,
    nifty5052wHigh: row.nifty50_52w_high as number | null,
    nifty5052wLow: row.nifty50_52w_low as number | null,
    niftyNext50Pe: row.nifty_next50_pe as number | null,
    midcap150Pe: row.midcap150_pe as number | null,
    smallcap250Pe: row.smallcap250_pe as number | null,
    bondYield10y: row.bond_yield_10y as number | null,
    repoRate: row.repo_rate as number | null,
    pmi: row.pmi as number | null,
    marketCapGdp: row.market_cap_gdp as number | null,
    earningsGrowthYoy: row.earnings_growth_yoy as number | null,
  };
}

// GET /api/varun/current
router.get('/current', (_req, res) => {
  const db = getDb();

  const signalRow = db.prepare('SELECT * FROM varun_signals ORDER BY date DESC LIMIT 1').get() as Record<string, unknown> | undefined;

  let signal: VarunSignal;
  let risks: VarunRisks;

  if (!signalRow) {
    const computed = computeAndStoreLatest();
    if (!computed) {
      res.status(404).json({ error: 'No signal data available' });
      return;
    }
    signal = computed.signal;
    risks = computed.risks;
  } else {
    signal = mapSignalRow(signalRow);
    // Generate risks on the fly from latest indicators
    const latestVal = db.prepare('SELECT * FROM india_valuations ORDER BY date DESC LIMIT 1').get() as Record<string, unknown>;
    risks = generateRisksFromRow(latestVal, signal);
  }

  const valRow = db.prepare('SELECT * FROM india_valuations WHERE date = ?').get(signal.date) as Record<string, unknown> | undefined
    ?? db.prepare('SELECT * FROM india_valuations ORDER BY date DESC LIMIT 1').get() as Record<string, unknown>;
  const indicators = mapValuationRow(valRow);
  const segments = getSegments(db);
  const scenarioRows = db.prepare('SELECT * FROM correction_scenarios WHERE date = ? ORDER BY scenario_type, label').all(signal.date) as Record<string, unknown>[];
  const scenarios = scenarioRows.map(mapScenarioRow);

  res.json({ signal, indicators, segments, scenarios, risks });
});

// GET /api/varun/history
router.get('/history', (req, res) => {
  const db = getDb();
  const { from, to } = req.query as { from?: string; to?: string };

  let sql = 'SELECT * FROM varun_signals WHERE 1=1';
  const params: string[] = [];
  if (from) { sql += ' AND date >= ?'; params.push(from); }
  if (to) { sql += ' AND date <= ?'; params.push(to); }
  sql += ' ORDER BY date ASC';

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  res.json({ signals: rows.map(mapSignalRow) });
});

// GET /api/varun/indicators
router.get('/indicators', (req, res) => {
  const db = getDb();
  const { from, to } = req.query as { from?: string; to?: string };

  let sql = 'SELECT * FROM india_valuations WHERE 1=1';
  const params: string[] = [];
  if (from) { sql += ' AND date >= ?'; params.push(from); }
  if (to) { sql += ' AND date <= ?'; params.push(to); }
  sql += ' ORDER BY date ASC';

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  res.json(rows.map(mapValuationRow));
});

// GET /api/varun/scenarios
router.get('/scenarios', (req, res) => {
  const db = getDb();
  const date = req.query.date as string | undefined;

  let targetDate = date;
  if (!targetDate) {
    const latest = db.prepare('SELECT MAX(date) as d FROM correction_scenarios').get() as { d: string | null };
    targetDate = latest.d ?? '';
  }

  const rows = db.prepare('SELECT * FROM correction_scenarios WHERE date = ? ORDER BY scenario_type, label').all(targetDate) as Record<string, unknown>[];
  res.json(rows.map(mapScenarioRow));
});

// GET /api/varun/segments
router.get('/segments', (_req, res) => {
  const db = getDb();
  res.json(getSegments(db));
});

// GET /api/varun/weights
router.get('/weights', (_req, res) => {
  res.json(getWeights());
});

// POST /api/varun/settings
router.post('/settings', (req, res) => {
  const db = getDb();
  const { hasRecordIpo, ipoFrenzy, weights } = req.body as {
    hasRecordIpo?: boolean; ipoFrenzy?: boolean; weights?: Partial<VarunWeights>;
  };

  const upsert = db.prepare('INSERT INTO varun_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  if (hasRecordIpo !== undefined) upsert.run('hasRecordIpo', String(hasRecordIpo));
  if (ipoFrenzy !== undefined) upsert.run('ipoFrenzy', String(ipoFrenzy));
  if (weights) {
    const current = getWeights();
    upsert.run('weights', JSON.stringify({ ...current, ...weights }));
  }

  // Recompute signal with new settings
  computeAndStoreLatest();

  res.json({ ok: true });
});

// GET /api/varun/dii — FII + DII flow data from database
router.get('/dii', (req, res) => {
  const db = getDb();
  const { from, to } = req.query as { from?: string; to?: string };

  let sql = `SELECT date, net_flow_local as fii_net, dii_net_flow_local as dii_net FROM flows WHERE market = 'india'`;
  const params: string[] = [];
  if (from) { sql += ' AND date >= ?'; params.push(from); }
  if (to) { sql += ' AND date <= ?'; params.push(to); }
  sql += ' ORDER BY date ASC';

  const rows = db.prepare(sql).all(...params) as { date: string; fii_net: number; dii_net: number | null }[];

  const data = rows.map(r => ({
    date: r.date,
    fiiNet: r.fii_net,
    diiNet: r.dii_net ?? 0,
    netInstitutional: r.fii_net + (r.dii_net ?? 0),
  }));

  res.json(data);
});

function mapScenarioRow(row: Record<string, unknown>): CorrectionScenario {
  return {
    date: row.date as string,
    scenarioType: row.scenario_type as 'price_only' | 'earnings_only' | 'combined',
    label: row.label as string,
    assumedPriceChange: row.assumed_price_change as number | null,
    assumedEarningsGrowth: row.assumed_earnings_growth as number | null,
    resultingNiftyLevel: row.resulting_nifty_level as number | null,
    resultingPe: row.resulting_pe as number,
    resultingPeZone: row.resulting_pe_zone as PeZone,
  };
}

function getSegments(db: import('better-sqlite3').Database): SegmentValuation[] {
  const val = db.prepare('SELECT * FROM india_valuations ORDER BY date DESC LIMIT 1').get() as Record<string, unknown> | undefined;
  if (!val) return [];

  const segments: SegmentValuation[] = [
    {
      segment: 'Nifty 50',
      currentPe: val.nifty50_pe as number | null,
      historicalAvgPe: 21,
      premium: val.nifty50_pe ? Math.round(((val.nifty50_pe as number) / 21 - 1) * 100) : null,
      peZone: val.nifty50_pe ? getPeZone(val.nifty50_pe as number) : 'fair',
      recommendation: getSimpleRec(val.nifty50_pe as number | null, 21),
    },
    {
      segment: 'Nifty Next 50',
      currentPe: val.nifty_next50_pe as number | null,
      historicalAvgPe: 22,
      premium: val.nifty_next50_pe ? Math.round(((val.nifty_next50_pe as number) / 22 - 1) * 100) : null,
      peZone: val.nifty_next50_pe ? getPeZone(val.nifty_next50_pe as number) : 'fair',
      recommendation: getSimpleRec(val.nifty_next50_pe as number | null, 22),
    },
    {
      segment: 'Midcap 150',
      currentPe: val.midcap150_pe as number | null,
      historicalAvgPe: 24,
      premium: val.midcap150_pe ? Math.round(((val.midcap150_pe as number) / 24 - 1) * 100) : null,
      peZone: val.midcap150_pe ? getPeZone(val.midcap150_pe as number) : 'fair',
      recommendation: getSimpleRec(val.midcap150_pe as number | null, 24),
    },
    {
      segment: 'Smallcap 250',
      currentPe: val.smallcap250_pe as number | null,
      historicalAvgPe: 22,
      premium: val.smallcap250_pe ? Math.round(((val.smallcap250_pe as number) / 22 - 1) * 100) : null,
      peZone: val.smallcap250_pe ? getPeZone(val.smallcap250_pe as number) : 'fair',
      recommendation: getSimpleRec(val.smallcap250_pe as number | null, 22),
    },
  ];
  return segments;
}

function getSimpleRec(pe: number | null, avg: number): SegmentRec {
  if (!pe) return 'hold';
  if (pe < avg * 0.85) return 'buy';
  if (pe < avg) return 'hold';
  if (pe < avg * 1.15) return 'hold';
  if (pe < avg * 1.3) return 'reduce';
  return 'avoid';
}

function generateRisksFromRow(val: Record<string, unknown>, signal: VarunSignal): VarunRisks {
  const pe = val.nifty50_pe as number || signal.peValue;
  const eps = val.nifty50_eps as number || 1100;
  const niftyLevel = val.nifty50_level as number || 22000;
  const bondYield = val.bond_yield_10y as number || 6.7;
  const mcapGdp = val.market_cap_gdp as number || 1.2;
  const earningsGrowth = val.earnings_growth_yoy as number || 12;

  const bullishTriggers: string[] = [];
  const bearishTriggers: string[] = [];
  const keyLevels: { label: string; value: string }[] = [];

  if (pe > 17) {
    bullishTriggers.push(`PE drops to 17 (Nifty ${Math.round(17 * eps).toLocaleString()}) — enters "cheap" zone`);
  }
  if (pe > 15) {
    bullishTriggers.push(`PE drops to 15 (Nifty ${Math.round(15 * eps).toLocaleString()}) — enters "jaan lagao" zone`);
  }
  if (signal.trendDirection !== 'uptrend') {
    bullishTriggers.push('Confirmed trend reversal — first higher-high after lower-highs');
  }
  if (earningsGrowth < 15) {
    bullishTriggers.push(`Earnings growth accelerates above 15% (currently ${earningsGrowth.toFixed(0)}%)`);
  }
  bullishTriggers.push('Global rate cuts accelerate capital flows to emerging markets');

  if (mcapGdp < 1.5) {
    bearishTriggers.push(`MCap/GDP rises above 1.5x (currently ${mcapGdp.toFixed(2)}x)`);
  }
  if (earningsGrowth > 5) {
    bearishTriggers.push('Earnings growth stalls below 5%');
  }
  bearishTriggers.push('New record-breaking IPO signals peak euphoria');
  bearishTriggers.push('Geopolitical escalation (crude spike, West Asia tensions)');
  bearishTriggers.push('Rupee weakens sharply, accelerating FII outflows');

  keyLevels.push({ label: 'PE 20 (fair value)', value: `Nifty ${Math.round(20 * eps).toLocaleString()}` });
  keyLevels.push({ label: 'PE 17 (cheap)', value: `Nifty ${Math.round(17 * eps).toLocaleString()}` });
  keyLevels.push({ label: 'PE 15 (all-in)', value: `Nifty ${Math.round(15 * eps).toLocaleString()}` });
  keyLevels.push({ label: `Fair PE from bonds (${(100 / bondYield).toFixed(1)})`, value: `Nifty ${Math.round((100 / bondYield) * eps).toLocaleString()}` });

  return { bullishTriggers, bearishTriggers, keyLevels };
}

export default router;
