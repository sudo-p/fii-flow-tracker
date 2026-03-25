import { useSyncStatus } from '../hooks/useSyncStatus';
import { MARKETS } from '../types';
import type { MarketId } from '../types';

const DATA_SOURCES: Record<MarketId, { name: string; url: string }> = {
  india: { name: 'NSE India (FII/DII Trade)', url: 'https://www.nseindia.com/reports/fii-dii' },
  japan: { name: 'Tokyo Stock Exchange', url: 'https://www.jpx.co.jp/english/markets/statistics-equities/investor-type/index.html' },
  china: { name: 'HKEX Stock Connect', url: 'https://www.hkex.com.hk/Mutual-Market/Stock-Connect/Statistics' },
  us: { name: 'ETF Flow Proxy (Finnhub)', url: 'https://finnhub.io/' },
  europe: { name: 'European ETF Flows', url: 'https://finnhub.io/' },
  em: { name: 'EM ETF Flows', url: 'https://finnhub.io/' },
};

export default function Settings() {
  const { statuses, loading, syncing, sync } = useSyncStatus();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Sync Status & Settings</h1>
        <button
          onClick={() => sync()}
          disabled={syncing}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            syncing
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-500'
          }`}
        >
          {syncing ? 'Syncing...' : 'Sync All Markets'}
        </button>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading sync status...</div>
      ) : (
        <div className="space-y-3">
          {statuses.map(status => {
            const meta = MARKETS[status.market];
            const source = DATA_SOURCES[status.market];
            const statusColor =
              status.status === 'ok' ? 'text-green-400 bg-green-400/10' :
              status.status === 'error' ? 'text-red-400 bg-red-400/10' :
              status.status === 'stale' ? 'text-amber-400 bg-amber-400/10' :
              'text-slate-400 bg-slate-400/10';

            return (
              <div
                key={status.market}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl">{meta.flag}</span>
                  <div>
                    <div className="font-semibold text-white">{meta.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Source: <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">{source.name}</a>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Last Data</div>
                    <div className="text-sm text-slate-300">{status.lastSyncedDate || 'Never'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Last Sync</div>
                    <div className="text-sm text-slate-300">
                      {status.lastSyncTimestamp
                        ? new Date(status.lastSyncTimestamp + 'Z').toLocaleString()
                        : 'Never'}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium uppercase ${statusColor}`}>
                    {status.status}
                  </span>
                  <button
                    onClick={() => sync(status.market)}
                    disabled={syncing}
                    className="text-xs text-blue-400 hover:text-blue-300 disabled:text-slate-600"
                  >
                    Sync
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-3">Configuration</h2>
        <div className="space-y-2 text-sm text-slate-400">
          <p>Sync interval: Every 4 hours (configurable via SYNC_INTERVAL_HOURS env var)</p>
          <p>Database: SQLite (local file at ./data/fii_flows.db)</p>
          <p>Server port: 3001</p>
        </div>
      </div>
    </div>
  );
}
