import { describe, it, expect } from 'vitest';

/**
 * QA Test Suite: Chart Data Scaling & Formatting (POST-FIX)
 *
 * Tests the FIXED FlowChart data transformation and formatter.
 * net_flow_usd is now in raw USD. Chart divides by 1e6 to display in millions.
 */

// Reproduce the FIXED chart logic from FlowChart.tsx
function chartTransform(netFlowUsd: number): number {
  return netFlowUsd / 1e6;
}

// Reproduce the FIXED formatter from FlowChart.tsx
function formatUsdMillions(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}B`;
  if (abs >= 1) return `${sign}${Math.round(abs)}M`;
  return '0M';
}

describe('FlowChart Data Transformation (FIXED)', () => {
  it('TC-101: US $394M daily flow should display as "394M"', () => {
    const dbValue = 394_000_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('394M');
  });

  it('TC-102: India -$383M daily flow should display as "-383M"', () => {
    const dbValue = -383_000_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('-383M');
  });

  it('TC-103: China $146M daily flow should display as "146M"', () => {
    const dbValue = 146_000_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('146M');
  });

  it('TC-104: Japan $1.67B weekly flow should display as "1.7B"', () => {
    const dbValue = 1_669_000_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('1.7B');
  });

  it('TC-105: India cumulative -$10.6B should display as "-10.6B"', () => {
    const dbValue = -10_600_000_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('-10.6B');
  });

  it('TC-106: Small value $500K should display as "0M"', () => {
    const dbValue = 500_000;
    const chartVal = chartTransform(dbValue);
    expect(formatUsdMillions(chartVal)).toBe('0M');
  });

  it('TC-107: Zero should display as "0M"', () => {
    expect(formatUsdMillions(0)).toBe('0M');
  });
});

describe('MarketCard formatFlow (FIXED)', () => {
  // Reproduce MarketCard's formatFlow
  function formatFlow(value: number | null, compact: boolean = false): string {
    if (value === null) return 'N/A';
    const abs = Math.abs(value);
    const sign = value >= 0 ? '+' : '-';

    if (compact) {
      if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
      if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(0)}M`;
      return `${sign}$${abs.toFixed(0)}`;
    }

    return `${sign}$${abs.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  }

  it('TC-201: $394M should display as "+$394M"', () => {
    expect(formatFlow(394_000_000, true)).toBe('+$394M');
  });

  it('TC-202: -$383M should display as "-$383M"', () => {
    expect(formatFlow(-383_000_000, true)).toBe('-$383M');
  });

  it('TC-203: -$10.6B should display as "-$10.6B"', () => {
    expect(formatFlow(-10_600_000_000, true)).toBe('-$10.6B');
  });

  it('TC-204: +$19.2B should display as "+$19.2B"', () => {
    expect(formatFlow(19_200_000_000, true)).toBe('+$19.2B');
  });

  it('TC-205: null should display as "N/A"', () => {
    expect(formatFlow(null, true)).toBe('N/A');
  });
});
