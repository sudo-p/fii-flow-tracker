import { useState, useEffect, useCallback } from 'react';
import { fetchAllFlows, fetchFlows, fetchSummary } from '../lib/api';
import type { FlowDataPoint, MarketId, MarketSummary, Timeframe } from '../types';

function getDateRange(timeframe: Timeframe): { from?: string; to?: string } {
  const now = new Date();
  const to = now.toISOString().split('T')[0];
  let from: string | undefined;

  switch (timeframe) {
    case '1W': {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      from = d.toISOString().split('T')[0];
      break;
    }
    case '1M': {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 1);
      from = d.toISOString().split('T')[0];
      break;
    }
    case '3M': {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 3);
      from = d.toISOString().split('T')[0];
      break;
    }
    case '6M': {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 6);
      from = d.toISOString().split('T')[0];
      break;
    }
    case '1Y': {
      const d = new Date(now);
      d.setFullYear(d.getFullYear() - 1);
      from = d.toISOString().split('T')[0];
      break;
    }
    case 'ALL':
      from = undefined;
      break;
  }

  return { from, to };
}

export function useAllFlows(timeframe: Timeframe) {
  const [data, setData] = useState<Record<string, FlowDataPoint[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { from, to } = getDateRange(timeframe);
      const result = await fetchAllFlows(from, to);
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, refetch: load };
}

export function useMarketFlows(market: MarketId, timeframe: Timeframe) {
  const [data, setData] = useState<FlowDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { from, to } = getDateRange(timeframe);
      const result = await fetchFlows(market, from, to);
      setData(result.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [market, timeframe]);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, refetch: load };
}

export function useSummary() {
  const [data, setData] = useState<MarketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchSummary();
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { data, loading, error, refetch: load };
}
