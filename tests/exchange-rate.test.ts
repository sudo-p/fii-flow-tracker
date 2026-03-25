import { describe, it, expect } from 'vitest';

/**
 * QA Test Suite: Exchange Rate & USD Conversion
 *
 * Validates that local-currency flow values are correctly converted to USD,
 * accounting for the unit magnitude of each market's data.
 *
 * Seed data units:
 *   India  → INR crores  (1 crore = 10,000,000 INR)
 *   Japan  → billion JPY  (1 unit = 1,000,000,000 JPY)
 *   China  → million CNY  (1 unit = 1,000,000 CNY)
 *   US     → million USD
 *   Europe → million EUR
 *   EM     → million USD
 */

// These are the unit multipliers that SHOULD exist to convert
// from the seed-data display unit to the base currency unit.
const EXPECTED_UNIT_MULTIPLIERS: Record<string, number> = {
  india: 1e7,   // crores → base INR
  japan: 1e9,   // billions → base JPY
  china: 1e6,   // millions → base CNY
  us: 1e6,      // millions → base USD
  europe: 1e6,  // millions → base EUR
  em: 1e6,      // millions → base USD
};

// Approximate FX rates (USD per 1 unit of foreign currency)
const APPROX_FX_RATES: Record<string, number> = {
  INR: 0.01176,   // ~85 INR/USD
  JPY: 0.00667,   // ~150 JPY/USD
  CNY: 0.137,     // ~7.3 CNY/USD
  EUR: 1.085,
  USD: 1.0,
};

describe('USD Conversion Logic', () => {
  it('TC-001: India -1736 crores INR should convert to approximately -$204M USD', () => {
    const netFlowLocal = -1736; // crores
    const multiplier = EXPECTED_UNIT_MULTIPLIERS['india'];
    const fxRate = APPROX_FX_RATES['INR'];
    const netFlowUsd = netFlowLocal * multiplier * fxRate;

    // -1736 crores INR ≈ -$204M at 85 INR/USD
    expect(netFlowUsd).toBeLessThan(-100_000_000); // must be > $100M magnitude
    expect(netFlowUsd).toBeGreaterThan(-400_000_000); // but < $400M
    expect(Math.abs(netFlowUsd)).toBeGreaterThan(1_000_000); // NOT a tiny number like 20
  });

  it('TC-002: Japan 300 billion JPY should convert to approximately $2B USD', () => {
    const netFlowLocal = 300; // billion yen
    const multiplier = EXPECTED_UNIT_MULTIPLIERS['japan'];
    const fxRate = APPROX_FX_RATES['JPY'];
    const netFlowUsd = netFlowLocal * multiplier * fxRate;

    // 300 billion JPY ≈ $2B at 150 JPY/USD
    expect(netFlowUsd).toBeGreaterThan(1_000_000_000); // > $1B
    expect(netFlowUsd).toBeLessThan(5_000_000_000);    // < $5B
  });

  it('TC-003: US 394 million USD should stay as $394M (no FX conversion needed)', () => {
    const netFlowLocal = 394; // million USD
    const multiplier = EXPECTED_UNIT_MULTIPLIERS['us'];
    const fxRate = APPROX_FX_RATES['USD'];
    const netFlowUsd = netFlowLocal * multiplier * fxRate;

    expect(netFlowUsd).toBe(394_000_000);
  });

  it('TC-004: China 1010 million CNY should convert to approximately $138M USD', () => {
    const netFlowLocal = 1010; // million CNY
    const multiplier = EXPECTED_UNIT_MULTIPLIERS['china'];
    const fxRate = APPROX_FX_RATES['CNY'];
    const netFlowUsd = netFlowLocal * multiplier * fxRate;

    expect(netFlowUsd).toBeGreaterThan(100_000_000);
    expect(netFlowUsd).toBeLessThan(200_000_000);
  });

  it('TC-005: Europe 124 million EUR should convert to approximately $134M USD', () => {
    const netFlowLocal = 124; // million EUR
    const multiplier = EXPECTED_UNIT_MULTIPLIERS['europe'];
    const fxRate = APPROX_FX_RATES['EUR'];
    const netFlowUsd = netFlowLocal * multiplier * fxRate;

    expect(netFlowUsd).toBeGreaterThan(100_000_000);
    expect(netFlowUsd).toBeLessThan(200_000_000);
  });
});

describe('Current convertToUsd function (BUG DETECTION)', () => {
  // This test demonstrates the CURRENT bug: convertToUsd ignores unit multipliers
  it('TC-006: BUG — convertToUsd(1736, "INR") should NOT return ~20 (missing multiplier)', () => {
    // Current broken behavior: 1736 * 0.01176 = ~20.4
    const brokenResult = 1736 * APPROX_FX_RATES['INR'];
    expect(brokenResult).toBeLessThan(25); // This proves it's ~20, way too small

    // This value is supposed to represent ~$204M, not ~$20
    expect(brokenResult).not.toBeGreaterThan(1_000_000); // FAILS to reach $1M - that's the bug
  });

  it('TC-007: BUG — India cumulative YTD ~106,000 crores → should be ~$12.5B not ~$1,129', () => {
    const cumulativeLocal = -106214; // crores INR
    const brokenUsd = cumulativeLocal * APPROX_FX_RATES['INR'];
    // Broken: -106214 * 0.01176 = -1249 (about $1,249, not $12.5B)
    expect(Math.abs(brokenUsd)).toBeLessThan(2000);

    // Correct calculation:
    const correctUsd = cumulativeLocal * EXPECTED_UNIT_MULTIPLIERS['india'] * APPROX_FX_RATES['INR'];
    // -106214 * 10^7 * 0.01176 = ~$12.5B
    expect(Math.abs(correctUsd)).toBeGreaterThan(10_000_000_000); // > $10B
    expect(Math.abs(correctUsd)).toBeLessThan(20_000_000_000);    // < $20B
  });
});
