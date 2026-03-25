const fs = require('fs');
const path = require('path');

// Seedable random
let seed = 42;
function rand() {
  seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
  return seed / 0x7fffffff;
}
function randRange(min, max) {
  return min + rand() * (max - min);
}
function randInt(min, max) {
  return Math.round(randRange(min, max));
}

// Major holidays to skip (approximate)
const holidays = new Set([
  // 2023
  '2023-01-01','2023-01-02','2023-01-16','2023-01-26','2023-02-20',
  '2023-03-07','2023-03-22','2023-03-30','2023-04-04','2023-04-07',
  '2023-04-14','2023-04-22','2023-05-01','2023-05-05','2023-05-29',
  '2023-06-29','2023-07-04','2023-08-15','2023-09-04','2023-09-19',
  '2023-10-02','2023-10-09','2023-10-13','2023-10-24','2023-11-01',
  '2023-11-13','2023-11-14','2023-11-23','2023-11-24','2023-11-27',
  '2023-12-25','2023-12-26',
  // China/Japan 2023
  '2023-01-23','2023-01-24','2023-01-25','2023-01-26','2023-01-27',
  '2023-05-01','2023-05-02','2023-05-03','2023-10-01','2023-10-02',
  '2023-10-03','2023-10-04','2023-10-05','2023-10-06',
  // 2024
  '2024-01-01','2024-01-15','2024-01-26','2024-02-19',
  '2024-03-25','2024-03-29','2024-04-11','2024-04-14','2024-04-17',
  '2024-05-01','2024-05-23','2024-05-27','2024-06-17','2024-06-19',
  '2024-07-04','2024-07-17','2024-08-15','2024-09-02',
  '2024-10-02','2024-10-12','2024-10-14','2024-10-31','2024-11-01',
  '2024-11-11','2024-11-15','2024-11-28','2024-11-29',
  '2024-12-25','2024-12-26',
  // China/Japan 2024
  '2024-02-09','2024-02-10','2024-02-11','2024-02-12','2024-02-13',
  '2024-02-14','2024-02-15','2024-02-16','2024-05-01','2024-05-02',
  '2024-05-03','2024-10-01','2024-10-02','2024-10-03','2024-10-04',
  '2024-10-07',
  // 2025
  '2025-01-01','2025-01-20','2025-01-26','2025-02-17','2025-03-14',
  '2025-03-31','2025-04-14','2025-04-18','2025-05-01','2025-05-26',
  '2025-07-04','2025-08-15','2025-09-01','2025-10-02','2025-10-13',
  '2025-10-20','2025-10-21','2025-10-23','2025-11-03','2025-11-27',
  '2025-11-28','2025-12-24','2025-12-25','2025-12-26','2025-12-31',
  // China/Japan 2025
  '2025-01-28','2025-01-29','2025-01-30','2025-01-31','2025-02-01',
  '2025-05-01','2025-05-02','2025-05-05','2025-10-01','2025-10-02',
  '2025-10-03',
  // 2026
  '2026-01-01','2026-01-02','2026-01-19','2026-01-26','2026-02-16',
  '2026-03-14','2026-04-03',
  // China/Japan 2026
  '2026-01-28','2026-01-29','2026-01-30','2026-01-31','2026-02-01',
  '2026-02-17','2026-02-18','2026-02-19','2026-02-20',
]);

function isBusinessDay(d) {
  const day = d.getDay();
  if (day === 0 || day === 6) return false;
  const str = d.toISOString().slice(0, 10);
  if (holidays.has(str)) return false;
  return true;
}

function isFriday(d) {
  return d.getDay() === 5;
}

function getBusinessDays(startStr, endStr) {
  const days = [];
  const d = new Date(startStr);
  const end = new Date(endStr);
  while (d <= end) {
    if (isBusinessDay(d)) {
      days.push(d.toISOString().slice(0, 10));
    }
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function getFridays(startStr, endStr) {
  const days = [];
  const d = new Date(startStr);
  const end = new Date(endStr);
  while (d <= end) {
    if (isFriday(d) && !holidays.has(d.toISOString().slice(0, 10))) {
      days.push(d.toISOString().slice(0, 10));
    }
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function writeCSV(filename, rows) {
  const hasDii = rows.length > 0 && rows[0].diiBuy !== undefined;
  const header = hasDii
    ? 'date,net_flow_local,buy_value,sell_value,dii_buy_value,dii_sell_value,dii_net_flow_local,currency\n'
    : 'date,net_flow_local,buy_value,sell_value,currency\n';
  const body = rows.map(r => {
    if (hasDii) {
      return `${r.date},${r.net},${r.buy},${r.sell},${r.diiBuy},${r.diiSell},${r.diiNet},${r.currency}`;
    }
    return `${r.date},${r.net},${r.buy},${r.sell},${r.currency}`;
  }).join('\n');
  fs.writeFileSync(path.join(__dirname, filename), header + body + '\n');
  console.log(`Written ${filename}: ${rows.length} rows`);
}

// ========== 1. INDIA (3 years: Apr 2023 - Mar 2026) ==========
// FY2023-24: FIIs were net buyers (moderate), ~+$5B for the year
// FY2024-25: Transition from buying to heavy selling mid-year, ~-$10B
// FY2025-26: Extremely heavy selling, ~-$12B YTD
function generateIndia() {
  const days = getBusinessDays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of days) {
    let netMin, netMax, posChance;

    if (date < '2023-07-01') {
      // FY24 Q1: Moderate buying
      netMin = -500; netMax = 1500; posChance = 0.6;
    } else if (date < '2023-10-01') {
      // FY24 Q2: Mixed, slight buying
      netMin = -1000; netMax = 1200; posChance = 0.5;
    } else if (date < '2024-01-01') {
      // FY24 Q3: Pre-election uncertainty, mixed
      netMin = -1200; netMax = 800; posChance = 0.4;
    } else if (date < '2024-04-01') {
      // FY24 Q4: Pre-election rally buying
      netMin = -500; netMax = 2000; posChance = 0.65;
    } else if (date < '2024-07-01') {
      // FY25 Q1: Post-election euphoria, strong buying
      netMin = -300; netMax = 2500; posChance = 0.7;
    } else if (date < '2024-10-01') {
      // FY25 Q2: Peak market, starting to turn
      netMin = -1500; netMax = 1000; posChance = 0.35;
    } else if (date < '2025-01-01') {
      // FY25 Q3: Heavy selling begins (Oct-Dec 2024)
      netMin = -3500; netMax = -800; posChance = 0.12;
    } else if (date < '2025-04-01') {
      // FY25 Q4: Continued selling
      netMin = -3000; netMax = -500; posChance = 0.15;
    } else if (date < '2025-10-01') {
      // FY26 H1: Moderate selling Apr-Sep 2025
      netMin = -2000; netMax = -500; posChance = 0.2;
    } else if (date < '2026-01-01') {
      // FY26 Q3: Heavy selling Oct-Dec 2025
      netMin = -4000; netMax = -1500; posChance = 0.1;
    } else if (date < '2026-03-01') {
      // FY26 Q4 start: Very heavy selling Jan-Feb 2026
      netMin = -6000; netMax = -2000; posChance = 0.05;
    } else {
      // Extremely heavy March 2026
      netMin = -8000; netMax = -3000; posChance = 0.03;
    }

    let net;
    if (rand() < posChance) {
      net = randInt(200, 1500);
    } else {
      net = randInt(netMin, netMax);
    }

    // Occasional big spike days in March 2026
    if (date >= '2026-03-01' && rand() < 0.08) {
      net = randInt(-11000, -8000);
    }

    // Occasional big buying days during bull phase 2024
    if (date >= '2024-04-01' && date < '2024-08-01' && rand() < 0.05) {
      net = randInt(2500, 4000);
    }

    const buyVal = randInt(8000, 15000);
    const sellVal = buyVal + Math.abs(net);

    // DII data: DIIs tend to absorb 50-80% of FII selling, and sell when FII buys
    // This creates the classic FII sell / DII buy divergence pattern
    let diiAbsorption;
    if (net < -3000) {
      // Heavy FII selling → DII buys aggressively (70-90% absorption)
      diiAbsorption = randRange(0.70, 0.90);
    } else if (net < -1000) {
      // Moderate FII selling → DII buys (50-75% absorption)
      diiAbsorption = randRange(0.50, 0.75);
    } else if (net < 0) {
      // Mild FII selling → DII partially absorbs (30-60%)
      diiAbsorption = randRange(0.30, 0.60);
    } else if (net > 2000) {
      // FII buying heavily → DII is net seller (-20% to -40%)
      diiAbsorption = randRange(-0.40, -0.20);
    } else if (net > 0) {
      // FII buying mildly → DII mixed (-10% to +20%)
      diiAbsorption = randRange(-0.10, 0.20);
    } else {
      diiAbsorption = randRange(0.0, 0.30);
    }

    const diiNet = Math.round(-net * diiAbsorption + randInt(-200, 200));
    const diiBuyVal = randInt(9000, 16000);
    const diiSellVal = Math.max(500, diiBuyVal - diiNet);

    rows.push({
      date, net, buy: buyVal, sell: sellVal,
      diiBuy: diiBuyVal, diiSell: diiSellVal, diiNet,
      currency: 'INR',
    });
  }

  // Adjust YTD 2026 to hit ~-100000 crores
  const ytd2026Rows = rows.filter(r => r.date >= '2026-01-01');
  const ytd2026Total = ytd2026Rows.reduce((s, r) => s + r.net, 0);
  const diff = -100000 - ytd2026Total;
  const perDay = Math.round(diff / ytd2026Rows.length);
  let runningAdj = diff;

  for (let i = 0; i < ytd2026Rows.length && runningAdj !== 0; i++) {
    const adj = i < ytd2026Rows.length - 1 ? perDay : runningAdj;
    ytd2026Rows[i].net += adj;
    ytd2026Rows[i].sell = ytd2026Rows[i].buy + Math.abs(ytd2026Rows[i].net);
    runningAdj -= adj;
  }

  writeCSV('india.csv', rows);

  const finalYtd = rows.filter(r => r.date >= '2026-01-01').reduce((s, r) => s + r.net, 0);
  console.log(`  India YTD 2026 total: ${finalYtd} crores`);
  console.log(`  India date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// ========== 2. JAPAN (Weekly - Fridays only, 3 years) ==========
// 2023: Moderate buying, Buffett effect, governance reforms
// 2024: Continued buying, Nikkei at records
// 2025-26: Strong buying continues
function generateJapan() {
  const fridays = getFridays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of fridays) {
    let netMin, netMax, negChance;

    if (date < '2023-07-01') {
      // Buffett effect starts
      netMin = 50; netMax = 350; negChance = 0.2;
    } else if (date < '2024-01-01') {
      // Building momentum
      netMin = 80; netMax = 400; negChance = 0.18;
    } else if (date < '2024-07-01') {
      // Nikkei rally, strong inflows
      netMin = 100; netMax = 500; negChance = 0.12;
    } else if (date < '2024-10-01') {
      // Brief August 2024 vol shock (yen carry unwind)
      netMin = -100; netMax = 350; negChance = 0.3;
    } else if (date < '2025-04-01') {
      // Recovery and renewed buying
      netMin = 100; netMax = 450; negChance = 0.15;
    } else if (date < '2025-11-01') {
      // Continued buying
      netMin = 100; netMax = 450; negChance = 0.15;
    } else {
      // Strong buying late 2025-2026
      netMin = 200; netMax = 600; negChance = 0.12;
    }

    let net;
    if (rand() < negChance) {
      net = randInt(-200, -50);
    } else {
      net = randInt(netMin, netMax);
    }

    // Round to 1 decimal for billion yen
    net = Math.round(net * 10) / 10;

    rows.push({ date, net, buy: '', sell: '', currency: 'JPY' });
  }

  writeCSV('japan.csv', rows);
  console.log(`  Japan date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// ========== 3. CHINA (3 years) ==========
// 2023: Heavy selling/exodus post-COVID, tech crackdown hangover
// 2024 H1: Continued outflows, property crisis
// 2024 H2: Stimulus hopes, AI breakthroughs, tentative return
// 2025-26: Gradual comeback, moderate buying
function generateChina() {
  const days = getBusinessDays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of days) {
    let netMin, netMax;

    if (date < '2023-07-01') {
      // Heavy selling post-COVID hangover
      netMin = -2500; netMax = -200;
    } else if (date < '2023-10-01') {
      // Continued selling, property crisis
      netMin = -2000; netMax = 200;
    } else if (date < '2024-01-01') {
      // Mild stabilization
      netMin = -1500; netMax = 500;
    } else if (date < '2024-04-01') {
      // Still negative, markets weak
      netMin = -1800; netMax = 300;
    } else if (date < '2024-07-01') {
      // Tentative stabilization
      netMin = -1200; netMax = 600;
    } else if (date < '2024-10-01') {
      // AI breakthroughs start, stimulus hopes
      netMin = -800; netMax = 1000;
    } else if (date < '2025-01-01') {
      // Stimulus rally, sentiment shift
      netMin = -300; netMax = 1500;
    } else if (date < '2025-07-01') {
      // Gradually turning positive
      netMin = -800; netMax = 1200;
    } else if (date < '2025-11-01') {
      // Moderate buying
      netMin = -300; netMax = 1500;
    } else if (date < '2026-01-01') {
      // AI/tech catalyst late 2025
      netMin = -300; netMax = 1800;
    } else {
      // Moderate buying 2026
      netMin = 500; netMax = 2000;
    }

    let net = randInt(netMin, netMax);

    // Occasional negative days even in 2026
    if (date >= '2026-01-01' && rand() < 0.1) {
      net = randInt(-500, -100);
    }

    const buyVal = randInt(5000, 15000);
    const sellVal = Math.max(100, buyVal - net);

    rows.push({ date, net, buy: buyVal, sell: sellVal, currency: 'CNY' });
  }

  writeCSV('china.csv', rows);
  console.log(`  China date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// ========== 4. US (3 years) ==========
// Generally positive with safe-haven flows, some volatility
// 2023: Strong inflows (AI/tech boom)
// 2024: Continued but more mixed
// 2025-26: Safe haven during geopolitical stress
function generateUS() {
  const days = getBusinessDays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of days) {
    let netMin, netMax;

    if (date < '2023-07-01') {
      // AI boom inflows
      netMin = 50; netMax = 600;
    } else if (date < '2023-10-01') {
      // Rate hike concerns
      netMin = -200; netMax = 400;
    } else if (date < '2024-01-01') {
      // Year-end rally
      netMin = 0; netMax = 500;
    } else if (date < '2024-04-01') {
      // Strong start 2024
      netMin = 50; netMax = 550;
    } else if (date < '2024-07-01') {
      // Mixed, election uncertainty building
      netMin = -150; netMax = 450;
    } else if (date < '2024-10-01') {
      // Summer volatility
      netMin = -200; netMax = 400;
    } else if (date < '2025-01-01') {
      // Post-election clarity, year-end flows
      netMin = 0; netMax = 500;
    } else if (date < '2025-04-01') {
      // Start 2025 mixed
      netMin = -200; netMax = 500;
    } else if (date < '2025-08-01') {
      // Generally positive
      netMin = -200; netMax = 500;
    } else if (date < '2025-08-15') {
      // Safe-haven spike during stress
      netMin = 100; netMax = 800;
    } else if (date < '2026-02-15') {
      // Normal mixed
      netMin = -200; netMax = 500;
    } else if (date < '2026-03-15') {
      // Safe-haven spike (Iran tensions)
      netMin = 100; netMax = 800;
    } else {
      netMin = -200; netMax = 500;
    }

    let net = randInt(netMin, netMax);

    // Occasional big negative days
    if (rand() < 0.08) {
      net = randInt(-500, -200);
    }

    const buyVal = randInt(2000, 8000);
    const sellVal = Math.max(100, buyVal - net);

    rows.push({ date, net, buy: buyVal, sell: sellVal, currency: 'USD' });
  }

  writeCSV('us.csv', rows);
  console.log(`  US date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// ========== 5. EUROPE (3 years) ==========
// 2023: Cautious, rate hike cycle
// 2024: Gradual improvement
// 2025-26: Recovery picking up
function generateEurope() {
  const days = getBusinessDays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of days) {
    let netMin, netMax;

    if (date < '2023-07-01') {
      // Rate hike fears
      netMin = -100; netMax = 80;
    } else if (date < '2023-10-01') {
      // Weak growth
      netMin = -120; netMax = 60;
    } else if (date < '2024-01-01') {
      // Year-end stabilization
      netMin = -80; netMax = 100;
    } else if (date < '2024-04-01') {
      // Slight improvement
      netMin = -60; netMax = 120;
    } else if (date < '2024-07-01') {
      // ECB rate cut hopes
      netMin = -40; netMax = 140;
    } else if (date < '2024-10-01') {
      // Modest inflows
      netMin = -30; netMax = 150;
    } else if (date < '2025-01-01') {
      // Year-end positive
      netMin = -20; netMax = 160;
    } else if (date < '2025-04-01') {
      // Building momentum
      netMin = -30; netMax = 150;
    } else if (date < '2025-10-01') {
      // Gradual buying
      netMin = -50; netMax = 150;
    } else {
      // Recovery picking up
      netMin = 20; netMax = 200;
    }

    let net = randInt(netMin, netMax);

    // Some negative days
    if (rand() < 0.15) {
      net = randInt(-100, -20);
    }

    const buyVal = randInt(1000, 4000);
    const sellVal = Math.max(50, buyVal - net);

    rows.push({ date, net, buy: buyVal, sell: sellVal, currency: 'EUR' });
  }

  writeCSV('europe.csv', rows);
  console.log(`  Europe date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// ========== 6. EMERGING MARKETS (3 years) ==========
// 2023: Outflows due to strong USD, rate hikes
// 2024: Stabilization, some selective buying
// 2025-26: Structural rotation into EMs
function generateEM() {
  const days = getBusinessDays('2023-04-01', '2026-03-24');
  const rows = [];

  for (const date of days) {
    let netMin, netMax;

    if (date < '2023-07-01') {
      // Strong USD pressuring EMs
      netMin = -150; netMax = 50;
    } else if (date < '2023-10-01') {
      // Rate hike peak fears
      netMin = -180; netMax = 30;
    } else if (date < '2024-01-01') {
      // Stabilization
      netMin = -100; netMax = 80;
    } else if (date < '2024-04-01') {
      // Rate cut hopes help EM
      netMin = -60; netMax = 120;
    } else if (date < '2024-07-01') {
      // Mixed, selective buying
      netMin = -50; netMax = 130;
    } else if (date < '2024-10-01') {
      // Growing interest
      netMin = -30; netMax = 150;
    } else if (date < '2025-01-01') {
      // Turning positive
      netMin = 0; netMax = 170;
    } else if (date < '2025-04-01') {
      // Moderate buying
      netMin = -20; netMax = 180;
    } else if (date < '2025-07-01') {
      // Mixed H1 2025
      netMin = -100; netMax = 150;
    } else if (date < '2026-01-01') {
      // Increasingly positive H2 2025
      netMin = 0; netMax = 200;
    } else {
      // Solid buying 2026
      netMin = 30; netMax = 300;
    }

    let net = randInt(netMin, netMax);

    // Some negative days
    if (date >= '2026-01-01' && rand() < 0.1) {
      net = randInt(-80, -10);
    }

    const buyVal = randInt(800, 3000);
    const sellVal = Math.max(50, buyVal - net);

    rows.push({ date, net, buy: buyVal, sell: sellVal, currency: 'USD' });
  }

  writeCSV('em.csv', rows);
  console.log(`  EM date range: ${rows[0].date} to ${rows[rows.length - 1].date}`);
}

// Generate all
generateIndia();
generateJapan();
generateChina();
generateUS();
generateEurope();
generateEM();

console.log('\nAll seed files generated successfully.');
