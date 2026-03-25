import type { VarunSignal } from '../../../../shared/types';

interface ScoreCardProps {
  label: string;
  score: number;
  subtitle: string;
}

function ScoreCard({ label, score, subtitle }: ScoreCardProps) {
  const color = score > 0 ? 'text-green-400 border-green-500/30 bg-green-500/10'
    : score < 0 ? 'text-red-400 border-red-500/30 bg-red-500/10'
    : 'text-slate-400 border-slate-700 bg-slate-800/50';
  const dot = score > 0 ? '🟢' : score < 0 ? '🔴' : '⚪';

  return (
    <div className={`rounded-lg border p-3 ${color}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        <span className="text-sm">{dot}</span>
      </div>
      <div className="text-xl font-bold">{score >= 0 ? '+' : ''}{score}</div>
      <div className="text-xs text-slate-500 mt-1">{subtitle}</div>
    </div>
  );
}

interface Props { signal: VarunSignal }

export default function ScoreBreakdown({ signal }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      <ScoreCard
        label="PE Score"
        score={signal.peScore}
        subtitle={`PE: ${signal.peValue.toFixed(1)} → ${signal.peZone.replace('_', ' ')}`}
      />
      <ScoreCard
        label="MCap/GDP"
        score={signal.mcapGdpScore}
        subtitle={`Ratio: ${signal.mcapGdpValue?.toFixed(2) ?? 'N/A'}x`}
      />
      <ScoreCard
        label="Trend"
        score={signal.trendScore}
        subtitle={signal.trendDirection.replace('_', ' ')}
      />
      <ScoreCard
        label="PE vs Bond"
        score={signal.peVsBondScore}
        subtitle={`EY: ${signal.equityEarningsYield?.toFixed(1)}% vs Bond: ${signal.fairPeFromBonds ? (100 / signal.fairPeFromBonds).toFixed(1) : '?'}%`}
      />
      <ScoreCard
        label="Earnings"
        score={signal.earningsModifier}
        subtitle="Growth modifier"
      />
      <ScoreCard
        label="Sentiment"
        score={signal.sentimentModifier}
        subtitle="IPO / panic flags"
      />
    </div>
  );
}
