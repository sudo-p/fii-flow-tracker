import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/fii_flows.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS flows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      market TEXT NOT NULL,
      date TEXT NOT NULL,
      net_flow_local REAL,
      net_flow_usd REAL,
      buy_value REAL,
      sell_value REAL,
      dii_buy_value REAL,
      dii_sell_value REAL,
      dii_net_flow_local REAL,
      currency TEXT DEFAULT 'USD',
      source TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(market, date)
    );

    CREATE TABLE IF NOT EXISTS sync_state (
      market TEXT PRIMARY KEY,
      last_synced_date TEXT,
      last_sync_timestamp TEXT,
      status TEXT DEFAULT 'ok'
    );

    CREATE TABLE IF NOT EXISTS exchange_rates (
      date TEXT NOT NULL,
      currency TEXT NOT NULL,
      rate_to_usd REAL NOT NULL,
      UNIQUE(date, currency)
    );

    CREATE INDEX IF NOT EXISTS idx_flows_market_date ON flows(market, date);
    CREATE INDEX IF NOT EXISTS idx_flows_date ON flows(date);

    -- Varun Malhotra / FLIP Framework tables
    CREATE TABLE IF NOT EXISTS india_valuations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      nifty50_pe REAL,
      nifty50_eps REAL,
      nifty50_level REAL,
      nifty50_52w_high REAL,
      nifty50_52w_low REAL,
      nifty_next50_pe REAL,
      midcap150_pe REAL,
      smallcap250_pe REAL,
      bond_yield_10y REAL,
      repo_rate REAL,
      pmi REAL,
      market_cap_gdp REAL,
      earnings_growth_yoy REAL,
      source TEXT DEFAULT 'seed',
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(date)
    );

    CREATE TABLE IF NOT EXISTS varun_signals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      pe_score INTEGER NOT NULL,
      mcap_gdp_score INTEGER NOT NULL,
      trend_score INTEGER NOT NULL,
      pe_vs_bond_score INTEGER NOT NULL,
      earnings_modifier INTEGER NOT NULL,
      sentiment_modifier INTEGER NOT NULL,
      composite_score INTEGER NOT NULL,
      signal_name TEXT NOT NULL,
      cash_target_low INTEGER NOT NULL,
      cash_target_high INTEGER NOT NULL,
      pe_value REAL NOT NULL,
      pe_zone TEXT NOT NULL,
      mcap_gdp_value REAL,
      mcap_gdp_zone TEXT,
      trend_direction TEXT NOT NULL,
      equity_earnings_yield REAL,
      fair_pe_from_bonds REAL,
      nifty50_recommendation TEXT,
      next50_recommendation TEXT,
      midcap_recommendation TEXT,
      smallcap_recommendation TEXT,
      commentary TEXT,
      distance_from_52w_high REAL,
      fii_dii_divergence TEXT,
      consecutive_fii_selling_days INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(date)
    );

    CREATE TABLE IF NOT EXISTS correction_scenarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      scenario_type TEXT NOT NULL,
      label TEXT NOT NULL,
      assumed_price_change REAL,
      assumed_earnings_growth REAL,
      resulting_nifty_level REAL,
      resulting_pe REAL,
      resulting_pe_zone TEXT,
      UNIQUE(date, scenario_type, label)
    );

    CREATE TABLE IF NOT EXISTS varun_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_valuations_date ON india_valuations(date);
    CREATE INDEX IF NOT EXISTS idx_signals_date ON varun_signals(date);
    CREATE INDEX IF NOT EXISTS idx_scenarios_date ON correction_scenarios(date);
  `);
}
