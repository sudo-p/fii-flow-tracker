import { useState, useEffect, useCallback } from 'react';
import {
  fetchVarunCurrent, fetchVarunHistory, fetchVarunIndicators,
} from '../lib/api';
import type {
  VarunCurrentResponse, VarunSignal, IndiaValuation,
} from '../../../shared/types';

export function useVarunCurrent() {
  const [data, setData] = useState<VarunCurrentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchVarunCurrent();
      setData(result);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, refetch: load };
}

export function useVarunHistory(from?: string, to?: string) {
  const [data, setData] = useState<VarunSignal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchVarunHistory(from, to)
      .then(r => setData(r.signals))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [from, to]);

  return { data, loading };
}

export function useVarunIndicators(from?: string, to?: string) {
  const [data, setData] = useState<IndiaValuation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchVarunIndicators(from, to)
      .then(d => setData(d))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [from, to]);

  return { data, loading };
}
