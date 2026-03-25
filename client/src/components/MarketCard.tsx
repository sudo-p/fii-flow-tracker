import { Link } from 'react-router-dom';
import type { MarketSummary, VarunSignalName } from '../types';
import { MARKETS } from '../types';
import Sparkline from './Sparkline';

function formatFlow(value: number | null, compact = false): string {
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

function TrendArrow({ direction }: { direction: 'up' | 'down' | 'flat' }) {
  if (direction === 'up') return <span className="text-green-400 text-sm">&#9650;</span>;
  if (direction === 'down') return <span className="text-red-400 text-sm">&#9660;</span>;
  return <span className="text-slate-500 text-sm">&#9654;</span>;
}

const SIGNAL_BADGE_COLORS: Record<string, string> = {
  JAAN_LAGAO: 'bg-green-500/20 text-green-400 border-green-500/30',
  STRONG_BUY: 'bg-green-500/15 text-green-400 border-green-500/20',
  BUY: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  HOLD: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  RAISE_CASH: 'bg-orange-500/15 text-orange-400 border-orange-500/20',
  MAX_CAUTION: 'bg-red-500/15 text-red-400 border-red-500/20',
  EXTREME_CAUTION: 'bg-red-500/20 text-red-300 border-red-500/30',
};

interface MarketCardProps {
  summary: MarketSummary;
  varunSignal?: VarunSignalName | null;
}

export default function MarketCard({ summary, varunSignal }: MarketCardProps) {
  const meta = MARKETS[summary.market];
  const isPositive = (summary.netFlowUsd ?? 0) >= 0;

  return (
    <Link
      to={`/market/${summary.market}`}
      className="block bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors group"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.flag}</span>
          <span className="font-semibold text-white group-hover:text-blue-400 transition-colors">
            {meta.name}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <TrendArrow direction={summary.trend7d} />
          <span className="text-xs text-slate-500">7d</span>
        </div>
      </div>

      {varunSignal && (
        <div className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded border mb-2 ${SIGNAL_BADGE_COLORS[varunSignal] ?? ''}`}>
          {varunSignal.replace(/_/g, ' ')}
        </div>
      )}

      <div className="mb-3">
        <div className="text-xs text-slate-500 mb-0.5">Latest Net Flow</div>
        <div className={`text-lg font-bold ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {formatFlow(summary.netFlowUsd, true)}
        </div>
      </div>

      <Sparkline data={summary.sparkline} />

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500">YTD Cumulative</div>
          <div className={`text-sm font-medium ${
            (summary.cumulativeYtdUsd ?? 0) >= 0 ? 'text-green-400' : 'text-red-400'
          }`}>
            {formatFlow(summary.cumulativeYtdUsd, true)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">30d</div>
          <TrendArrow direction={summary.trend30d} />
        </div>
      </div>

      {summary.latestDate && (
        <div className="mt-2 text-xs text-slate-600">
          As of {summary.latestDate}
        </div>
      )}
    </Link>
  );
}
