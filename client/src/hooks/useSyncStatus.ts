import { useState, useEffect, useCallback } from 'react';
import { fetchSyncStatus, triggerSync } from '../lib/api';
import type { SyncStatus } from '../types';

export function useSyncStatus() {
  const [statuses, setStatuses] = useState<SyncStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchSyncStatus();
      setStatuses(result);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const sync = useCallback(async (market?: string) => {
    setSyncing(true);
    try {
      await triggerSync(market);
      await load();
    } finally {
      setSyncing(false);
    }
  }, [load]);

  useEffect(() => { load(); }, [load]);

  return { statuses, loading, syncing, sync, refetch: load };
}
