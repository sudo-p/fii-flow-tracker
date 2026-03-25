const fs = require('fs');
const path = require('path');

// Seedable random
let seed = 137;
function rand() {
  seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
  return seed / 0x7fffffff;
}
function randRange(min, max) { return min + rand() * (max - min); }
function noise(base, pct) { return base * (1 + (rand() - 0.5) * 2 * pct); }

const holidays = new Set([
  // 2023
  '2023-01-26','2023-03-07','2023-03-22','2023-03-30','2023-04-04',
  '2023-04-07','2023-04-14','2023-04-22','2023-05-01','2023-05-05',
  '2023-06-29','2023-08-15','2023-09-19','2023-10-02','2023-10-13',
  '2023-10-24','2023-11-01','2023-11-13','2023-11-14','2023-11-27',
  '2023-12-25',
  // 2024
  '2024-01-26','2024-03-25','2024-03-29','2024-04-11','2024-04-14',
  '2024-04-17','2024-05-01','2024-05-23','2024-06-17','2024-07-17',
  '2024-08-15','2024-10-02','2024-10-12','2024-11-01','2024-11-15',
  '2024-12-25',
  // 2025
  '2025-01-01','2025-01-26','2025-03-14','2025-03-31',
  '2025-04-14','2025-04-18','2025-05-01','2025-08-15','2025-10-02',
  '2025-10-20','2025-10-21','2025-10-23','2025-11-03','2025-12-25',
  // 2026
  '2026-01-01','2026-01-26','2026-02-16','2026-03-14',
]);

function isBusinessDay(d) {
  const day = d.getDay();
  if (day === 0 || day === 6) return false;
  return !holidays.has(d.toISOString().slice(0, 10));
}

function getBusinessDays(startStr, endStr) {
  const days = [];
  const d = new Date(startStr);
  const end = new Date(endStr);
  while (d <= end) {
    if (isBusinessDay(d)) days.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

// Realistic data trajectory based on actual market events:
// Jan 2023: Nifty ~18000, PE ~20.5, post-Adani shock
// Apr 2023: Nifty ~17800, PE ~20.2, range-bound
// Jul 2023: Nifty ~19500, PE ~21, recovery
// Oct 2023: Nifty ~19200, PE ~21.5, pre-election caution
// Jan 2024: Nifty ~22000, PE ~22.5, market rising
// Apr 2024: Nifty ~22500, PE ~22.8, election rally
// Jul 2024: Nifty ~24500, PE ~23.5, bull run continues
// Oct 2024: Nifty ~26000 peak, PE ~24.2, euphoria peak, Mcap/GDP 1.5
// Jan 2025: Nifty ~24000, PE ~22, correction begins
// Apr 2025: Nifty ~22000, PE ~20.5, correction deepening
// Jul 2025: Nifty ~21000, PE ~20
// Oct 2025: Nifty ~20500, PE ~19.8
// Jan 2026: Nifty ~22000, PE ~20.2 (slight bounce)
// Mar 2026: Nifty ~22800, PE ~20.8, fair value territory

const days = getBusinessDays('2023-01-02', '2026-03-24');
const rows = [];

for (const date of days) {
  const t = new Date(date);
  const monthFrac = (t.getFullYear() - 2023) * 12 + t.getMonth() + t.getDate() / 30;

  // Nifty 50 level trajectory
  let niftyBase;
  if (date < '2023-02-01') niftyBase = 18000;                          // Jan 2023
  else if (date < '2023-04-01') niftyBase = 17500 + (monthFrac - 1) * 100;  // Adani shock dip
  else if (date < '2023-07-01') niftyBase = 17800 + (monthFrac - 3) * 400;  // Recovery
  else if (date < '2023-10-01') niftyBase = 19200 + (monthFrac - 6) * 200;  // Range-bound
  else if (date < '2024-01-01') niftyBase = 19500 + (monthFrac - 9) * 700;  // Pre-election rally
  else if (date < '2024-04-01') niftyBase = 21800 + (monthFrac - 12) * 200; // Jan-Mar 2024
  else if (date < '2024-07-01') niftyBase = 22200 + (monthFrac - 15) * 500; // Post-election
  else if (date < '2024-10-01') niftyBase = 23700 + (monthFrac - 18) * 600; // Bull run
  else if (date < '2024-10-15') niftyBase = 26000 + (monthFrac - 21) * 50;  // Peak
  else if (date < '2025-01-01') niftyBase = 25800 - (monthFrac - 21.5) * 800; // Correction starts
  else if (date < '2025-04-01') niftyBase = 23500 - (monthFrac - 24) * 500; // Deeper correction
  else if (date < '2025-07-01') niftyBase = 22000 - (monthFrac - 27) * 200; // Bottom forming
  else if (date < '2025-10-01') niftyBase = 21200 + (monthFrac - 30) * 100; // Stabilization
  else if (date < '2026-01-01') niftyBase = 21500 + (monthFrac - 33) * 300; // Bounce
  else niftyBase = 22200 + (monthFrac - 36) * 200;                          // Recovery

  const nifty50Level = Math.round(noise(niftyBase, 0.008));

  // EPS trajectory (grows ~10-12% annually)
  let epsBase;
  if (date < '2023-07-01') epsBase = 870 + (monthFrac) * 3;
  else if (date < '2024-01-01') epsBase = 900 + (monthFrac - 6) * 3.5;
  else if (date < '2024-07-01') epsBase = 960 + (monthFrac - 12) * 3;
  else if (date < '2025-01-01') epsBase = 990 + (monthFrac - 18) * 3.5;
  else if (date < '2025-07-01') epsBase = 1020 + (monthFrac - 24) * 4;
  else epsBase = 1060 + (monthFrac - 30) * 3.5;
  const eps = Math.round(noise(epsBase, 0.005) * 10) / 10;

  // PE = Nifty / EPS
  const pe = Math.round((nifty50Level / eps) * 100) / 100;

  // Bond yield (6.5-7.5% range)
  let bondBase;
  if (date < '2023-06-01') bondBase = 7.35;       // Higher rates 2023
  else if (date < '2023-12-01') bondBase = 7.25;
  else if (date < '2024-06-01') bondBase = 7.15;
  else if (date < '2024-12-01') bondBase = 7.05;
  else if (date < '2025-06-01') bondBase = 6.85;
  else bondBase = 6.7;
  const bondYield = Math.round(noise(bondBase, 0.015) * 100) / 100;

  // Market Cap/GDP
  let mcapGdpBase;
  if (date < '2023-04-01') mcapGdpBase = 1.05;     // Post-Adani
  else if (date < '2023-07-01') mcapGdpBase = 1.02;
  else if (date < '2023-10-01') mcapGdpBase = 1.08;
  else if (date < '2024-01-01') mcapGdpBase = 1.12;
  else if (date < '2024-04-01') mcapGdpBase = 1.25;
  else if (date < '2024-07-01') mcapGdpBase = 1.30;
  else if (date < '2024-10-01') mcapGdpBase = 1.40;
  else if (date < '2024-10-15') mcapGdpBase = 1.50; // Peak
  else if (date < '2025-01-01') mcapGdpBase = 1.42;
  else if (date < '2025-04-01') mcapGdpBase = 1.30;
  else if (date < '2025-07-01') mcapGdpBase = 1.22;
  else if (date < '2025-10-01') mcapGdpBase = 1.18;
  else if (date < '2026-01-01') mcapGdpBase = 1.20;
  else mcapGdpBase = 1.22;
  const mcapGdp = Math.round(noise(mcapGdpBase, 0.01) * 100) / 100;

  // Next50 PE (typically premium to Nifty50)
  const next50Pe = Math.round(noise(pe * 1.12, 0.02) * 100) / 100;

  // Midcap 150 PE (higher premium)
  const midcap150Pe = Math.round(noise(pe * 1.35, 0.03) * 100) / 100;

  // Smallcap 250 PE (similar to midcap but more volatile)
  const smallcap250Pe = Math.round(noise(pe * 1.25, 0.04) * 100) / 100;

  // 52-week high/low (simplified)
  const nifty52wHigh = Math.round(niftyBase * 1.12);
  const nifty52wLow = Math.round(niftyBase * 0.88);

  // Earnings growth YoY (quarterly updates, interpolated)
  let earningsGrowth;
  if (date < '2023-04-01') earningsGrowth = 15.2;
  else if (date < '2023-07-01') earningsGrowth = 14.8;
  else if (date < '2023-10-01') earningsGrowth = 16.5;
  else if (date < '2024-01-01') earningsGrowth = 17.2;
  else if (date < '2024-04-01') earningsGrowth = 18.5;
  else if (date < '2024-07-01') earningsGrowth = 16.2;
  else if (date < '2024-10-01') earningsGrowth = 14.8;
  else if (date < '2025-01-01') earningsGrowth = 12.1;
  else if (date < '2025-04-01') earningsGrowth = 10.5;
  else if (date < '2025-07-01') earningsGrowth = 9.8;
  else if (date < '2025-10-01') earningsGrowth = 10.2;
  else if (date < '2026-01-01') earningsGrowth = 11.5;
  else earningsGrowth = 12.0;

  // RBI Repo Rate (step function — changes on policy dates)
  // Feb 2023: 6.50% (last hike of cycle)
  // Apr 2023 – Jan 2025: 6.50% (prolonged pause)
  // Feb 2025: 6.25% (first cut — growth concerns)
  // Apr 2025: 6.00%
  // Aug 2025: 5.75%
  // Dec 2025: 5.50%
  // Feb 2026: 5.25%
  let repoRate;
  if (date < '2025-02-07') repoRate = 6.50;
  else if (date < '2025-04-09') repoRate = 6.25;
  else if (date < '2025-08-08') repoRate = 6.00;
  else if (date < '2025-12-05') repoRate = 5.75;
  else if (date < '2026-02-06') repoRate = 5.50;
  else repoRate = 5.25;

  // India Manufacturing PMI (monthly, forward-filled to daily)
  // Source: S&P Global India Manufacturing PMI
  // Above 50 = expansion, below 50 = contraction
  let pmi;
  if (date < '2023-02-01') pmi = 55.4;      // Jan 2023
  else if (date < '2023-03-01') pmi = 55.3;  // Feb 2023
  else if (date < '2023-04-01') pmi = 56.4;  // Mar 2023
  else if (date < '2023-05-01') pmi = 57.2;  // Apr 2023
  else if (date < '2023-06-01') pmi = 58.7;  // May 2023 (peak)
  else if (date < '2023-07-01') pmi = 57.8;  // Jun 2023
  else if (date < '2023-08-01') pmi = 57.7;  // Jul 2023
  else if (date < '2023-09-01') pmi = 58.6;  // Aug 2023
  else if (date < '2023-10-01') pmi = 57.5;  // Sep 2023
  else if (date < '2023-11-01') pmi = 55.5;  // Oct 2023
  else if (date < '2023-12-01') pmi = 56.0;  // Nov 2023
  else if (date < '2024-01-01') pmi = 54.9;  // Dec 2023
  else if (date < '2024-02-01') pmi = 56.5;  // Jan 2024
  else if (date < '2024-03-01') pmi = 56.9;  // Feb 2024
  else if (date < '2024-04-01') pmi = 59.1;  // Mar 2024 (strong)
  else if (date < '2024-05-01') pmi = 58.8;  // Apr 2024
  else if (date < '2024-06-01') pmi = 57.5;  // May 2024
  else if (date < '2024-07-01') pmi = 58.3;  // Jun 2024
  else if (date < '2024-08-01') pmi = 58.1;  // Jul 2024
  else if (date < '2024-09-01') pmi = 57.5;  // Aug 2024
  else if (date < '2024-10-01') pmi = 56.5;  // Sep 2024
  else if (date < '2024-11-01') pmi = 57.4;  // Oct 2024
  else if (date < '2024-12-01') pmi = 56.5;  // Nov 2024
  else if (date < '2025-01-01') pmi = 56.4;  // Dec 2024
  else if (date < '2025-02-01') pmi = 57.7;  // Jan 2025
  else if (date < '2025-03-01') pmi = 56.3;  // Feb 2025
  else if (date < '2025-04-01') pmi = 54.5;  // Mar 2025 (slowdown)
  else if (date < '2025-05-01') pmi = 53.8;  // Apr 2025
  else if (date < '2025-06-01') pmi = 52.5;  // May 2025 (weak)
  else if (date < '2025-07-01') pmi = 51.8;  // Jun 2025
  else if (date < '2025-08-01') pmi = 52.3;  // Jul 2025 (bottoming)
  else if (date < '2025-09-01') pmi = 53.1;  // Aug 2025
  else if (date < '2025-10-01') pmi = 53.8;  // Sep 2025
  else if (date < '2025-11-01') pmi = 54.2;  // Oct 2025
  else if (date < '2025-12-01') pmi = 55.1;  // Nov 2025 (recovering)
  else if (date < '2026-01-01') pmi = 55.8;  // Dec 2025
  else if (date < '2026-02-01') pmi = 56.4;  // Jan 2026
  else if (date < '2026-03-01') pmi = 56.8;  // Feb 2026
  else pmi = 57.2;                            // Mar 2026 (expansion);

  rows.push({
    date,
    nifty50_pe: pe,
    nifty50_eps: eps,
    nifty50_level: nifty50Level,
    nifty50_52w_high: nifty52wHigh,
    nifty50_52w_low: nifty52wLow,
    bond_yield_10y: bondYield,
    repo_rate: repoRate,
    pmi,
    market_cap_gdp: mcapGdp,
    nifty_next50_pe: next50Pe,
    midcap150_pe: midcap150Pe,
    smallcap250_pe: smallcap250Pe,
    earnings_growth_yoy: earningsGrowth,
  });
}

const header = 'date,nifty50_pe,nifty50_eps,nifty50_level,nifty50_52w_high,nifty50_52w_low,bond_yield_10y,repo_rate,pmi,market_cap_gdp,nifty_next50_pe,midcap150_pe,smallcap250_pe,earnings_growth_yoy';
const body = rows.map(r =>
  `${r.date},${r.nifty50_pe},${r.nifty50_eps},${r.nifty50_level},${r.nifty50_52w_high},${r.nifty50_52w_low},${r.bond_yield_10y},${r.repo_rate},${r.pmi},${r.market_cap_gdp},${r.nifty_next50_pe},${r.midcap150_pe},${r.smallcap250_pe},${r.earnings_growth_yoy}`
).join('\n');

fs.writeFileSync(path.join(__dirname, 'india-valuations.csv'), header + '\n' + body + '\n');
console.log(`Written india-valuations.csv: ${rows.length} rows`);
console.log(`Date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
console.log(`Latest PE: ${rows[rows.length - 1].nifty50_pe}, Nifty: ${rows[rows.length - 1].nifty50_level}`);
