import { getDb } from '../db/schema.js';
import type {
  VarunSignal, VarunSignalName, PeZone, McapGdpZone,
  TrendDirection, SegmentRec, CorrectionScenario,
  FiiDiiDivergence, VarunWeights, VarunRisks,
} from '../../../shared/types.js';

// ─── Default weights (all 1x) ───
const DEFAULT_WEIGHTS: VarunWeights = {
  peWeight: 1, mcapGdpWeight: 1, trendWeight: 1,
  peVsBondWeight: 1, earningsWeight: 1, sentimentWeight: 1,
};

export function getWeights(): VarunWeights {
  const db = getDb();
  const row = db.prepare("SELECT value FROM varun_settings WHERE key = 'weights'").get() as { value: string } | undefined;
  if (!row) return DEFAULT_WEIGHTS;
  try { return { ...DEFAULT_WEIGHTS, ...JSON.parse(row.value) }; } catch { return DEFAULT_WEIGHTS; }
}

// ─── PE Zone classification ───
export function getPeZone(pe: number): PeZone {
  if (pe < 12) return 'crisis';
  if (pe < 15) return 'extremely_cheap';
  if (pe < 17) return 'cheap';
  if (pe < 20) return 'fair';
  if (pe < 22) return 'slightly_rich';
  if (pe < 24) return 'expensive';
  return 'euphoria';
}

function getPeScore(pe: number): number {
  if (pe < 12) return 4;   // crisis — once-in-a-decade
  if (pe < 15) return 3;   // extremely cheap — "jaan lagao"
  if (pe < 17) return 2;   // cheap — buy aggressively
  if (pe < 20) return 1;   // fair — buy selectively (large cap)
  if (pe < 22) return 0;   // slightly rich — India's LT avg is ~20-21, this is neutral
  if (pe < 24) return -2;  // expensive — raise cash territory starts here
  return -3;               // euphoria — max caution
}

// ─── Market Cap / GDP zone ───
export function getMcapGdpZone(ratio: number): McapGdpZone {
  if (ratio < 0.5) return 'generational';
  if (ratio < 0.7) return 'crisis_cheap';
  if (ratio < 1.0) return 'cheap';
  if (ratio < 1.3) return 'fair';    // India's financialization has structurally shifted this up
  if (ratio < 1.5) return 'rich';
  return 'extreme_overvaluation';
}

function getMcapGdpScore(ratio: number): number {
  if (ratio < 0.7) return 3;
  if (ratio < 0.8) return 2;
  if (ratio < 1.0) return 1;
  if (ratio < 1.3) return 0;   // 1.0-1.3 is fair for India (structural shift)
  if (ratio < 1.5) return -1;
  return -3;
}

// ─── Trend detection ───
export function detectTrend(
  prices: { date: string; close: number }[],
): TrendDirection {
  if (prices.length < 30) return 'sideways';

  const N = 5;
  const swingHighs: number[] = [];
  const swingLows: number[] = [];

  for (let i = N; i < prices.length - N; i++) {
    const p = prices[i].close;
    let isHigh = true;
    let isLow = true;
    for (let j = 1; j <= N; j++) {
      if (prices[i - j].close >= p) isHigh = false;
      if (prices[i + j].close >= p) isHigh = false;
      if (prices[i - j].close <= p) isLow = false;
      if (prices[i + j].close <= p) isLow = false;
    }
    if (isHigh) swingHighs.push(p);
    if (isLow) swingLows.push(p);
  }

  const recentHighs = swingHighs.slice(-3);
  const recentLows = swingLows.slice(-3);

  const highsAscending = recentHighs.length >= 2 &&
    recentHighs.every((v, i) => i === 0 || v > recentHighs[i - 1]);
  const highsDescending = recentHighs.length >= 2 &&
    recentHighs.every((v, i) => i === 0 || v < recentHighs[i - 1]);
  const lowsAscending = recentLows.length >= 2 &&
    recentLows.every((v, i) => i === 0 || v > recentLows[i - 1]);
  const lowsDescending = recentLows.length >= 2 &&
    recentLows.every((v, i) => i === 0 || v < recentLows[i - 1]);

  if (highsAscending && lowsAscending) return 'uptrend';
  if (highsDescending && lowsDescending) return 'downtrend';

  const current = prices[prices.length - 1].close;
  const max52w = Math.max(...prices.slice(-252).map(p => p.close));
  if (current < max52w * 0.85) return 'downtrend';

  return 'sideways';
}

function getTrendScore(dir: TrendDirection): number {
  if (dir === 'uptrend') return 1;
  if (dir === 'downtrend') return -1;
  return 0;
}

// ─── PE vs Bond Yield ───
function getPeVsBondScore(pe: number, bondYield: number): number {
  const fairPe = 100 / bondYield;
  if (pe <= fairPe) return 2;
  if (pe <= fairPe * 1.2) return 1;
  return 0;
}

// ─── Earnings modifier ───
function getEarningsModifier(earningsGrowth: number, pe: number): number {
  const peDeclining = pe < 22;
  if (earningsGrowth > 15 && peDeclining) return 1;
  if (earningsGrowth < 5 && pe >= 22) return -1;
  return 0;
}

// ─── Sentiment modifier ───
function getSentimentModifier(
  panicSelling: boolean,
  hasRecordIpo: boolean,
  ipoFrenzy: boolean,
): number {
  let score = 0;
  if (hasRecordIpo) score -= 1;
  if (ipoFrenzy) score -= 1;
  if (panicSelling) score += 1;
  return Math.max(-2, Math.min(1, score));
}

// ─── Composite signal name ───
function getSignalName(score: number): VarunSignalName {
  if (score >= 6) return 'JAAN_LAGAO';
  if (score >= 4) return 'STRONG_BUY';
  if (score >= 2) return 'BUY';
  if (score >= 0) return 'HOLD';
  if (score >= -2) return 'RAISE_CASH';
  if (score >= -4) return 'MAX_CAUTION';
  return 'EXTREME_CAUTION';
}

function getCashTarget(signal: VarunSignalName): [number, number] {
  switch (signal) {
    case 'JAAN_LAGAO': return [0, 5];
    case 'STRONG_BUY': return [5, 10];
    case 'BUY': return [10, 15];
    case 'HOLD': return [15, 25];
    case 'RAISE_CASH': return [25, 35];
    case 'MAX_CAUTION': return [35, 45];
    case 'EXTREME_CAUTION': return [40, 50];
  }
}

// ─── Segment recommendations ───
function getSegmentRecs(
  nifty50Pe: number, next50Pe: number, midcapPe: number, smallcapPe: number,
  trend: TrendDirection,
): { nifty50: SegmentRec; next50: SegmentRec; midcap: SegmentRec; smallcap: SegmentRec } {
  let nifty50: SegmentRec = 'hold';
  if (nifty50Pe < 17 && trend !== 'downtrend') nifty50 = 'buy';
  else if (nifty50Pe < 20 && trend === 'uptrend') nifty50 = 'buy';
  else if (nifty50Pe >= 24) nifty50 = 'reduce';
  else if (nifty50Pe < 20 && trend === 'downtrend') nifty50 = 'wait';

  let next50: SegmentRec = 'hold';
  if (next50Pe < 20 && trend === 'uptrend') next50 = 'buy';
  else if (next50Pe >= 26) next50 = 'avoid';
  else if (trend === 'downtrend') next50 = 'wait';

  let midcap: SegmentRec = 'hold';
  if (midcapPe < 20 && trend === 'uptrend') midcap = 'buy';
  else if (midcapPe >= 30) midcap = 'avoid';
  else if (midcapPe >= 26) midcap = 'reduce';
  else if (trend === 'downtrend') midcap = 'wait';

  let smallcap: SegmentRec = 'hold';
  if (smallcapPe < 18 && trend === 'uptrend') smallcap = 'buy';
  else if (smallcapPe >= 26) smallcap = 'avoid';
  else if (trend === 'downtrend') smallcap = 'wait';

  return { nifty50, next50, midcap, smallcap };
}

// ─── Detect panic selling from FII flows ───
function detectPanicSelling(): { panicSelling: boolean; consecutiveDays: number } {
  const db = getDb();
  const rows = db.prepare(`
    SELECT net_flow_local FROM flows
    WHERE market = 'india' ORDER BY date DESC LIMIT 30
  `).all() as { net_flow_local: number }[];

  if (rows.length < 5) return { panicSelling: false, consecutiveDays: 0 };
  let consecutive = 0;
  for (const row of rows) {
    if (row.net_flow_local < 0) consecutive++;
    else break;
  }
  return { panicSelling: consecutive >= 15, consecutiveDays: consecutive };
}

// ─── FII/DII divergence detection ───
function detectFiiDiiDivergence(): FiiDiiDivergence {
  const db = getDb();
  const row = db.prepare(`
    SELECT
      SUM(net_flow_local) as fii_total,
      SUM(dii_net_flow_local) as dii_total
    FROM flows
    WHERE market = 'india' AND date >= date('now', '-30 days')
  `).get() as { fii_total: number | null; dii_total: number | null } | undefined;

  const fiiNet = row?.fii_total ?? 0;
  const diiNet = row?.dii_total ?? 0;

  const fiiSelling = fiiNet < -1000;
  const fiiBuying = fiiNet > 1000;
  const diiSelling = diiNet < -1000;
  const diiBuying = diiNet > 1000;

  if (fiiSelling && diiBuying) return 'fii_sell_dii_buy';
  if (fiiBuying && diiBuying) return 'both_buying';
  if (fiiSelling && diiSelling) return 'both_selling';
  if (fiiBuying && diiSelling) return 'fii_buy_dii_sell';
  return 'neutral';
}

// ─── Get sentiment settings ───
function getSentimentSettings(): { hasRecordIpo: boolean; ipoFrenzy: boolean } {
  const db = getDb();
  const get = (key: string) => {
    const row = db.prepare('SELECT value FROM varun_settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value === 'true';
  };
  return { hasRecordIpo: get('hasRecordIpo'), ipoFrenzy: get('ipoFrenzy') };
}

// ─── Commentary generator — Varun Malhotra style reasoning ───
function generateCommentary(params: {
  pe: number; peScore: number; peZone: PeZone;
  mcapGdp: number; mcapGdpScore: number; mcapGdpZone: McapGdpZone;
  trend: TrendDirection; trendScore: number;
  bondYield: number; peVsBondScore: number; fairPe: number;
  earningsGrowth: number; earningsModifier: number;
  sentimentModifier: number; panicSelling: boolean; hasRecordIpo: boolean; ipoFrenzy: boolean;
  compositeScore: number; signalName: VarunSignalName;
  niftyLevel: number; high52w: number;
  distanceFrom52w: number;
  fiiDiiDivergence: FiiDiiDivergence;
  consecutiveFiiDays: number;
  nifty50Rec: SegmentRec; next50Rec: SegmentRec; midcapRec: SegmentRec; smallcapRec: SegmentRec;
  midcapPe: number; smallcapPe: number;
}): string {
  const lines: string[] = [];

  // Opening — headline reasoning
  if (params.signalName === 'JAAN_LAGAO' || params.signalName === 'STRONG_BUY') {
    lines.push(`Market is in a rare buying zone. PE at ${params.pe.toFixed(1)} is in the ${params.peZone.replace('_', ' ')} zone — this is where long-term wealth is created. "Jaan lagane ka time hai."`);
  } else if (params.signalName === 'BUY') {
    lines.push(`Market is getting attractive. PE at ${params.pe.toFixed(1)} (${params.peZone.replace('_', ' ')}) combined with ${params.trend === 'uptrend' ? 'a confirmed uptrend' : 'improving conditions'} makes this a good time to add positions, starting with Nifty 50.`);
  } else if (params.signalName === 'HOLD') {
    lines.push(`Market is in fair value territory. PE at ${params.pe.toFixed(1)} (${params.peZone.replace('_', ' ')}) means "yeh sasta nahi hai, fair value hai." Stay invested but don't chase.`);
  } else if (params.signalName === 'RAISE_CASH') {
    lines.push(`Market is getting expensive. PE at ${params.pe.toFixed(1)} (${params.peZone.replace('_', ' ')}) signals it's time to start raising cash. "Cash raise karo, cautious raho."`);
  } else if (params.signalName === 'MAX_CAUTION' || params.signalName === 'EXTREME_CAUTION') {
    lines.push(`Market is in danger zone. PE at ${params.pe.toFixed(1)} (${params.peZone.replace('_', ' ')}) with MCap/GDP at ${params.mcapGdp.toFixed(2)}x — this level has historically preceded sharp corrections. Protect capital.`);
  }

  // PE reasoning
  const equityYield = (100 / params.pe).toFixed(1);
  if (params.peScore >= 2) {
    lines.push(`PE Score (+${params.peScore}): At PE ${params.pe.toFixed(1)}, you're getting an earnings yield of ${equityYield}% — significantly above the bond yield of ${params.bondYield.toFixed(1)}%. Equities are cheap relative to fixed income.`);
  } else if (params.peScore <= -2) {
    lines.push(`PE Score (${params.peScore}): At PE ${params.pe.toFixed(1)}, the earnings yield is only ${equityYield}% vs bond yield of ${params.bondYield.toFixed(1)}%. You're not being compensated enough for equity risk.`);
  } else if (params.peScore === 0) {
    lines.push(`PE Score (0): PE at ${params.pe.toFixed(1)} is in the ${params.peZone.replace('_', ' ')} zone — close to India's long-term average of ~20-21. Not cheap enough for aggressive buying, but not expensive. "Fair value hai, sasta nahi hai par mehenga bhi nahi hai." Continue SIPs, wait for dips.`);
  } else {
    lines.push(`PE Score (+${params.peScore}): PE at ${params.pe.toFixed(1)} is in the ${params.peZone.replace('_', ' ')} zone — reasonable but needs trend support for aggressive buying.`);
  }

  // MCap/GDP reasoning
  if (params.mcapGdpScore <= -1) {
    lines.push(`MCap/GDP (${params.mcapGdpScore}): Ratio at ${params.mcapGdp.toFixed(2)}x is in the "${params.mcapGdpZone.replace('_', ' ')}" zone. ${params.mcapGdp >= 1.5 ? '"Market cap GDP ratio 1.5 cross kar gaya hai, yeh bahut dangerous hai."' : 'The market is pricing in significant growth ahead — any disappointment could trigger sharp corrections.'}`);
  } else if (params.mcapGdpScore >= 1) {
    lines.push(`MCap/GDP (+${params.mcapGdpScore}): At ${params.mcapGdp.toFixed(2)}x, India's market cap is ${params.mcapGdpZone === 'cheap' ? 'cheap relative to GDP — a structural tailwind' : 'at a level historically associated with strong forward returns'}.`);
  } else {
    lines.push(`MCap/GDP (${params.mcapGdpScore}): At ${params.mcapGdp.toFixed(2)}x, the Buffett indicator is neutral — neither screaming cheap nor dangerous.`);
  }

  // Trend reasoning
  if (params.trend === 'downtrend') {
    lines.push(`Trend (${params.trendScore}): Market is in a confirmed downtrend — lower highs and lower lows. ${params.distanceFrom52w.toFixed(1)}% below 52-week high. "Saste mein mat kharido, trend reversal ka wait karo." Even if valuations look attractive, buying into a falling knife is risky.`);
  } else if (params.trend === 'uptrend') {
    lines.push(`Trend (+${params.trendScore}): Confirmed uptrend with higher highs and higher lows. This is the trend confirmation Varun waits for before deploying capital aggressively.`);
  } else {
    lines.push(`Trend (${params.trendScore}): Market is sideways — neither trending up nor down. Consolidation phase. Wait for a directional break before making large moves.`);
  }

  // PE vs Bond reasoning
  if (params.peVsBondScore === 2) {
    lines.push(`PE vs Bond (+2): Equity earnings yield (${equityYield}%) exceeds bond yield (${params.bondYield.toFixed(1)}%) — equities are irrationally cheap vs bonds. Fair PE from bonds = ${params.fairPe.toFixed(1)}. This is the theoretical floor where the "all-in" logic kicks in.`);
  } else if (params.peVsBondScore === 1) {
    lines.push(`PE vs Bond (+1): Equity earnings yield (${equityYield}%) is approaching bond yield (${params.bondYield.toFixed(1)}%). Getting closer to the all-in zone. Fair PE from bonds = ${params.fairPe.toFixed(1)}.`);
  } else {
    lines.push(`PE vs Bond (0): At PE ${params.pe.toFixed(1)}, earnings yield (${equityYield}%) is well below bond yield (${params.bondYield.toFixed(1)}%). No support from the bond comparison — equities need to get cheaper or bonds need to rally.`);
  }

  // Earnings reasoning
  if (params.earningsModifier === 1) {
    lines.push(`Earnings (+1): Strong earnings growth of ${params.earningsGrowth.toFixed(0)}% with PE declining suggests PE will self-correct through earnings growth — "do patho se PE correct hota hai." The bullish path.`);
  } else if (params.earningsModifier === -1) {
    lines.push(`Earnings (-1): Weak earnings growth (${params.earningsGrowth.toFixed(0)}%) with elevated PE means correction will likely come through PRICE DECLINE — the bearish path.`);
  } else {
    lines.push(`Earnings (0): Earnings growth at ${params.earningsGrowth.toFixed(0)}% is moderate — no strong push in either direction.`);
  }

  // FII/DII divergence
  if (params.fiiDiiDivergence === 'fii_sell_dii_buy') {
    lines.push(`FII/DII: FIIs are selling while DIIs are absorbing — classic divergence. ${params.consecutiveFiiDays > 0 ? `FIIs have been net sellers for ${params.consecutiveFiiDays} consecutive sessions. ` : ''}DII buying provides a floor but cannot prevent correction indefinitely if FII selling persists.`);
  } else if (params.fiiDiiDivergence === 'both_selling') {
    lines.push(`FII/DII: Both FIIs and DIIs are selling — dangerous. No support from either side. Market has no floor.`);
  } else if (params.fiiDiiDivergence === 'both_buying') {
    lines.push(`FII/DII: Both FIIs and DIIs are buying — strong market support from all institutional participants.`);
  }

  // Sentiment
  if (params.sentimentModifier !== 0) {
    const sentParts: string[] = [];
    if (params.panicSelling) sentParts.push('panic selling detected (contrarian bullish)');
    if (params.hasRecordIpo) sentParts.push('record IPO signals peak euphoria');
    if (params.ipoFrenzy) sentParts.push('IPO frenzy indicates retail mania');
    lines.push(`Sentiment (${params.sentimentModifier > 0 ? '+' : ''}${params.sentimentModifier}): ${sentParts.join('; ')}.`);
  }

  // Segment-level guidance
  const segLines: string[] = [];
  if (params.midcapPe > 26) {
    segLines.push(`Midcap PE at ${params.midcapPe.toFixed(1)} is significantly above historical average (~24) — avoid fresh mid/smallcap positions.`);
  }
  if (params.smallcapPe > 26) {
    segLines.push(`Smallcap PE at ${params.smallcapPe.toFixed(1)} is well above average (~22) — "these segments fall the hardest in corrections."`);
  }
  if (segLines.length > 0) {
    lines.push(`Segments: ${segLines.join(' ')}`);
  }

  // Closing actionable summary
  const cashLow = getCashTarget(params.signalName)[0];
  const cashHigh = getCashTarget(params.signalName)[1];
  lines.push(`Action: Maintain ${cashLow}-${cashHigh}% cash. ${
    params.signalName === 'HOLD' ? 'SIP additions are fine but avoid lump sum deployment.' :
    params.signalName === 'RAISE_CASH' ? 'Stop fresh buying. Trim overweight positions.' :
    params.signalName === 'BUY' ? 'Actively add to Nifty 50. Wait on mid/smallcaps.' :
    params.signalName === 'STRONG_BUY' || params.signalName === 'JAAN_LAGAO' ? 'Deploy aggressively starting with Nifty 50, then Next 50.' :
    'Protect capital. Only hold core positions.'
  }`);

  return lines.join('\n\n');
}

// ─── Risks & What to Watch ───
function generateRisks(params: {
  pe: number; mcapGdp: number; trend: TrendDirection;
  niftyLevel: number; eps: number; bondYield: number;
  earningsGrowth: number;
}): VarunRisks {
  const bullishTriggers: string[] = [];
  const bearishTriggers: string[] = [];
  const keyLevels: { label: string; value: string }[] = [];

  // Bullish triggers
  if (params.pe > 17) {
    const cheapLevel = Math.round(17 * params.eps);
    bullishTriggers.push(`PE drops to 17 (Nifty ${cheapLevel.toLocaleString()}) — enters "cheap" zone`);
  }
  if (params.pe > 15) {
    const allInLevel = Math.round(15 * params.eps);
    bullishTriggers.push(`PE drops to 15 (Nifty ${allInLevel.toLocaleString()}) — enters "jaan lagao" zone`);
  }
  if (params.trend !== 'uptrend') {
    bullishTriggers.push('Confirmed trend reversal — first higher-high after series of lower-highs');
  }
  if (params.earningsGrowth < 15) {
    bullishTriggers.push(`Earnings growth accelerates above 15% (currently ${params.earningsGrowth.toFixed(0)}%)`);
  }
  bullishTriggers.push('Global rate cuts accelerate capital flows to emerging markets');

  // Bearish triggers
  if (params.mcapGdp < 1.5) {
    bearishTriggers.push(`MCap/GDP rises above 1.5x (currently ${params.mcapGdp.toFixed(2)}x) — extreme overvaluation`);
  }
  if (params.earningsGrowth > 5) {
    bearishTriggers.push('Earnings growth stalls below 5% — PE correction via price decline');
  }
  bearishTriggers.push('New record-breaking IPO signals peak euphoria');
  bearishTriggers.push('Geopolitical escalation (crude spike, West Asia tensions)');
  bearishTriggers.push('Rupee weakens sharply, accelerating FII outflows');

  // Key levels
  keyLevels.push({ label: 'PE 20 (fair value)', value: `Nifty ${Math.round(20 * params.eps).toLocaleString()}` });
  keyLevels.push({ label: 'PE 17 (cheap)', value: `Nifty ${Math.round(17 * params.eps).toLocaleString()}` });
  keyLevels.push({ label: 'PE 15 (all-in)', value: `Nifty ${Math.round(15 * params.eps).toLocaleString()}` });
  keyLevels.push({ label: `Fair PE from bonds (${(100 / params.bondYield).toFixed(1)})`, value: `Nifty ${Math.round((100 / params.bondYield) * params.eps).toLocaleString()}` });

  return { bullishTriggers, bearishTriggers, keyLevels };
}

// ─── Correction Scenarios ───
export function computeScenarios(
  niftyLevel: number, eps: number, pe: number,
): CorrectionScenario[] {
  const today = new Date().toISOString().split('T')[0];
  const scenarios: CorrectionScenario[] = [];

  for (const targetPe of [15, 17, 20]) {
    const targetLevel = Math.round(targetPe * eps);
    const pctChange = ((targetLevel - niftyLevel) / niftyLevel) * 100;
    scenarios.push({
      date: today, scenarioType: 'price_only',
      label: `PE ${targetPe} (${getPeZone(targetPe)})`,
      assumedPriceChange: Math.round(pctChange * 10) / 10,
      assumedEarningsGrowth: null,
      resultingNiftyLevel: targetLevel, resultingPe: targetPe, resultingPeZone: getPeZone(targetPe),
    });
  }

  for (const growth of [10, 15, 20]) {
    const newEps = eps * (1 + growth / 100);
    const newPe = Math.round((niftyLevel / newEps) * 100) / 100;
    scenarios.push({
      date: today, scenarioType: 'earnings_only',
      label: `Earnings +${growth}%, flat prices`,
      assumedPriceChange: 0, assumedEarningsGrowth: growth,
      resultingNiftyLevel: niftyLevel, resultingPe: newPe, resultingPeZone: getPeZone(newPe),
    });
  }

  const combos: [number, number, string][] = [
    [-10, 12, 'Mild correction'],
    [-15, 10, 'Moderate correction'],
    [-20, 15, 'Deep correction'],
    [0, 20, 'Earnings save it'],
    [-25, 5, 'Worst case'],
  ];
  for (const [priceChg, earningsGr, label] of combos) {
    const newLevel = Math.round(niftyLevel * (1 + priceChg / 100));
    const newEps = eps * (1 + earningsGr / 100);
    const newPe = Math.round((newLevel / newEps) * 100) / 100;
    scenarios.push({
      date: today, scenarioType: 'combined', label,
      assumedPriceChange: priceChg, assumedEarningsGrowth: earningsGr,
      resultingNiftyLevel: newLevel, resultingPe: newPe, resultingPeZone: getPeZone(newPe),
    });
  }

  return scenarios;
}

// ─── Main: compute and store the latest signal ───
export function computeAndStoreLatest(): { signal: VarunSignal; risks: VarunRisks } | null {
  const db = getDb();

  const val = db.prepare(`
    SELECT * FROM india_valuations ORDER BY date DESC LIMIT 1
  `).get() as Record<string, number | string | null> | undefined;

  if (!val) {
    console.log('[Varun] No valuation data available');
    return null;
  }

  const pe = val.nifty50_pe as number;
  const eps = val.nifty50_eps as number;
  const niftyLevel = val.nifty50_level as number;
  const bondYield = val.bond_yield_10y as number;
  const mcapGdp = val.market_cap_gdp as number;
  const earningsGrowth = val.earnings_growth_yoy as number;
  const next50Pe = val.nifty_next50_pe as number;
  const midcapPe = val.midcap150_pe as number;
  const smallcapPe = val.smallcap250_pe as number;
  const high52w = val.nifty50_52w_high as number;
  const date = val.date as string;

  const priceRows = db.prepare(`
    SELECT date, nifty50_level as close FROM india_valuations
    WHERE nifty50_level IS NOT NULL
    ORDER BY date DESC LIMIT 130
  `).all() as { date: string; close: number }[];
  priceRows.reverse();

  const trend = detectTrend(priceRows);
  const { panicSelling, consecutiveDays } = detectPanicSelling();
  const { hasRecordIpo, ipoFrenzy } = getSentimentSettings();
  const fiiDiiDivergence = detectFiiDiiDivergence();
  const weights = getWeights();

  // Compute raw scores
  const rawPeScore = getPeScore(pe);
  const rawMcapGdpScore = getMcapGdpScore(mcapGdp);
  const rawTrendScore = getTrendScore(trend);
  const rawPeVsBondScore = getPeVsBondScore(pe, bondYield);
  const rawEarningsModifier = getEarningsModifier(earningsGrowth, pe);
  const rawSentimentModifier = getSentimentModifier(panicSelling, hasRecordIpo, ipoFrenzy);

  // Apply weights
  const peScore = Math.round(rawPeScore * weights.peWeight);
  const mcapGdpScore = Math.round(rawMcapGdpScore * weights.mcapGdpWeight);
  const trendScore = Math.round(rawTrendScore * weights.trendWeight);
  const peVsBondScore = Math.round(rawPeVsBondScore * weights.peVsBondWeight);
  const earningsModifier = Math.round(rawEarningsModifier * weights.earningsWeight);
  const sentimentModifier = Math.round(rawSentimentModifier * weights.sentimentWeight);

  const compositeScore = peScore + mcapGdpScore + trendScore + peVsBondScore + earningsModifier + sentimentModifier;
  const signalName = getSignalName(compositeScore);
  const [cashTargetLow, cashTargetHigh] = getCashTarget(signalName);

  const equityEarningsYield = Math.round((1 / pe) * 10000) / 100;
  const fairPeFromBonds = Math.round((100 / bondYield) * 100) / 100;
  const distanceFrom52w = high52w > 0 ? ((niftyLevel - high52w) / high52w) * 100 : 0;

  const segRecs = getSegmentRecs(pe, next50Pe, midcapPe, smallcapPe, trend);

  const commentary = generateCommentary({
    pe, peScore, peZone: getPeZone(pe),
    mcapGdp, mcapGdpScore, mcapGdpZone: getMcapGdpZone(mcapGdp),
    trend, trendScore,
    bondYield, peVsBondScore, fairPe: fairPeFromBonds,
    earningsGrowth, earningsModifier,
    sentimentModifier, panicSelling, hasRecordIpo, ipoFrenzy,
    compositeScore, signalName,
    niftyLevel, high52w,
    distanceFrom52w,
    fiiDiiDivergence,
    consecutiveFiiDays: consecutiveDays,
    nifty50Rec: segRecs.nifty50, next50Rec: segRecs.next50,
    midcapRec: segRecs.midcap, smallcapRec: segRecs.smallcap,
    midcapPe, smallcapPe,
  });

  const risks = generateRisks({
    pe, mcapGdp, trend, niftyLevel, eps, bondYield, earningsGrowth,
  });

  const signal: VarunSignal = {
    date, peScore, mcapGdpScore, trendScore, peVsBondScore,
    earningsModifier, sentimentModifier, compositeScore, signalName,
    cashTargetLow, cashTargetHigh,
    peValue: pe, peZone: getPeZone(pe),
    mcapGdpValue: mcapGdp, mcapGdpZone: getMcapGdpZone(mcapGdp),
    trendDirection: trend, equityEarningsYield, fairPeFromBonds,
    nifty50Recommendation: segRecs.nifty50,
    next50Recommendation: segRecs.next50,
    midcapRecommendation: segRecs.midcap,
    smallcapRecommendation: segRecs.smallcap,
    commentary,
    distanceFrom52wHigh: Math.round(distanceFrom52w * 100) / 100,
    fiiDiiDivergence,
    consecutiveFiiSellingDays: consecutiveDays,
  };

  // Persist signal
  db.prepare(`
    INSERT INTO varun_signals (
      date, pe_score, mcap_gdp_score, trend_score, pe_vs_bond_score,
      earnings_modifier, sentiment_modifier, composite_score, signal_name,
      cash_target_low, cash_target_high, pe_value, pe_zone,
      mcap_gdp_value, mcap_gdp_zone, trend_direction,
      equity_earnings_yield, fair_pe_from_bonds,
      nifty50_recommendation, next50_recommendation,
      midcap_recommendation, smallcap_recommendation,
      commentary, distance_from_52w_high, fii_dii_divergence, consecutive_fii_selling_days
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(date) DO UPDATE SET
      pe_score=excluded.pe_score, mcap_gdp_score=excluded.mcap_gdp_score,
      trend_score=excluded.trend_score, pe_vs_bond_score=excluded.pe_vs_bond_score,
      earnings_modifier=excluded.earnings_modifier, sentiment_modifier=excluded.sentiment_modifier,
      composite_score=excluded.composite_score, signal_name=excluded.signal_name,
      cash_target_low=excluded.cash_target_low, cash_target_high=excluded.cash_target_high,
      pe_value=excluded.pe_value, pe_zone=excluded.pe_zone,
      mcap_gdp_value=excluded.mcap_gdp_value, mcap_gdp_zone=excluded.mcap_gdp_zone,
      trend_direction=excluded.trend_direction,
      equity_earnings_yield=excluded.equity_earnings_yield,
      fair_pe_from_bonds=excluded.fair_pe_from_bonds,
      nifty50_recommendation=excluded.nifty50_recommendation,
      next50_recommendation=excluded.next50_recommendation,
      midcap_recommendation=excluded.midcap_recommendation,
      smallcap_recommendation=excluded.smallcap_recommendation,
      commentary=excluded.commentary,
      distance_from_52w_high=excluded.distance_from_52w_high,
      fii_dii_divergence=excluded.fii_dii_divergence,
      consecutive_fii_selling_days=excluded.consecutive_fii_selling_days
  `).run(
    date, peScore, mcapGdpScore, trendScore, peVsBondScore,
    earningsModifier, sentimentModifier, compositeScore, signalName,
    cashTargetLow, cashTargetHigh, pe, getPeZone(pe),
    mcapGdp, getMcapGdpZone(mcapGdp), trend,
    equityEarningsYield, fairPeFromBonds,
    segRecs.nifty50, segRecs.next50, segRecs.midcap, segRecs.smallcap,
    commentary, Math.round(distanceFrom52w * 100) / 100,
    fiiDiiDivergence, consecutiveDays,
  );

  // Persist correction scenarios
  const scenarios = computeScenarios(niftyLevel, eps, pe);
  const scenarioStmt = db.prepare(`
    INSERT INTO correction_scenarios (date, scenario_type, label, assumed_price_change,
      assumed_earnings_growth, resulting_nifty_level, resulting_pe, resulting_pe_zone)
    VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(date, scenario_type, label) DO UPDATE SET
      assumed_price_change=excluded.assumed_price_change,
      assumed_earnings_growth=excluded.assumed_earnings_growth,
      resulting_nifty_level=excluded.resulting_nifty_level,
      resulting_pe=excluded.resulting_pe,
      resulting_pe_zone=excluded.resulting_pe_zone
  `);
  for (const s of scenarios) {
    scenarioStmt.run(s.date, s.scenarioType, s.label,
      s.assumedPriceChange, s.assumedEarningsGrowth,
      s.resultingNiftyLevel, s.resultingPe, s.resultingPeZone);
  }

  console.log(`[Varun] Signal computed: ${signalName} (score ${compositeScore}) for ${date}`);
  return { signal, risks };
}

// ─── Compute signals for all historical dates ───
export function computeHistoricalSignals(): void {
  const db = getDb();
  const dates = db.prepare(`
    SELECT date FROM india_valuations WHERE nifty50_pe IS NOT NULL ORDER BY date ASC
  `).all() as { date: string }[];

  console.log(`[Varun] Computing historical signals for ${dates.length} dates...`);

  for (const { date } of dates) {
    const val = db.prepare('SELECT * FROM india_valuations WHERE date = ?').get(date) as Record<string, number | string | null> | undefined;
    if (!val || !val.nifty50_pe) continue;

    const pe = val.nifty50_pe as number;
    const bondYield = (val.bond_yield_10y as number) || 7.0;
    const mcapGdp = (val.market_cap_gdp as number) || 1.2;
    const earningsGrowth = (val.earnings_growth_yoy as number) || 10;
    const next50Pe = (val.nifty_next50_pe as number) || pe * 1.1;
    const midcapPe = (val.midcap150_pe as number) || pe * 1.3;
    const smallcapPe = (val.smallcap250_pe as number) || pe * 1.2;
    const niftyLevel = (val.nifty50_level as number) || 22000;
    const high52w = (val.nifty50_52w_high as number) || niftyLevel;

    const priceRows = db.prepare(`
      SELECT date, nifty50_level as close FROM india_valuations
      WHERE nifty50_level IS NOT NULL AND date <= ?
      ORDER BY date DESC LIMIT 130
    `).all(date) as { date: string; close: number }[];
    priceRows.reverse();

    const trend = priceRows.length >= 30 ? detectTrend(priceRows) : 'sideways';

    const peScore = getPeScore(pe);
    const mcapGdpScore = getMcapGdpScore(mcapGdp);
    const trendScore = getTrendScore(trend);
    const peVsBondScore = getPeVsBondScore(pe, bondYield);
    const earningsModifier = getEarningsModifier(earningsGrowth, pe);
    const sentimentModifier = 0;

    const compositeScore = peScore + mcapGdpScore + trendScore + peVsBondScore + earningsModifier + sentimentModifier;
    const signalName = getSignalName(compositeScore);
    const [cashTargetLow, cashTargetHigh] = getCashTarget(signalName);
    const equityEarningsYield = Math.round((1 / pe) * 10000) / 100;
    const fairPeFromBonds = Math.round((100 / bondYield) * 100) / 100;
    const segRecs = getSegmentRecs(pe, next50Pe, midcapPe, smallcapPe, trend);
    const distanceFrom52w = high52w > 0 ? ((niftyLevel - high52w) / high52w) * 100 : 0;

    db.prepare(`
      INSERT INTO varun_signals (
        date, pe_score, mcap_gdp_score, trend_score, pe_vs_bond_score,
        earnings_modifier, sentiment_modifier, composite_score, signal_name,
        cash_target_low, cash_target_high, pe_value, pe_zone,
        mcap_gdp_value, mcap_gdp_zone, trend_direction,
        equity_earnings_yield, fair_pe_from_bonds,
        nifty50_recommendation, next50_recommendation,
        midcap_recommendation, smallcap_recommendation,
        commentary, distance_from_52w_high, fii_dii_divergence, consecutive_fii_selling_days
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(date) DO NOTHING
    `).run(
      date, peScore, mcapGdpScore, trendScore, peVsBondScore,
      earningsModifier, sentimentModifier, compositeScore, signalName,
      cashTargetLow, cashTargetHigh, pe, getPeZone(pe),
      mcapGdp, getMcapGdpZone(mcapGdp), trend,
      equityEarningsYield, fairPeFromBonds,
      segRecs.nifty50, segRecs.next50, segRecs.midcap, segRecs.smallcap,
      null, Math.round(distanceFrom52w * 100) / 100, null, null,
    );
  }

  console.log('[Varun] Historical signal computation complete');
}
