import type { VarunSignal, VarunRisks } from '../../../../shared/types';

interface Props {
  signal: VarunSignal;
  risks: VarunRisks;
}

export default function SignalCommentary({ signal, risks }: Props) {
  const paragraphs = (signal.commentary ?? '').split('\n\n').filter(Boolean);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
      <h3 className="text-lg font-semibold text-white">Varun's Analysis — Why This Signal?</h3>

      {/* Commentary paragraphs */}
      <div className="space-y-3">
        {paragraphs.map((p, i) => (
          <p key={i} className="text-sm text-slate-300 leading-relaxed">{p}</p>
        ))}
      </div>

      {/* Additional indicators row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800">
        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="text-xs text-slate-500">52w High Distance</div>
          <div className={`text-lg font-bold ${(signal.distanceFrom52wHigh ?? 0) < -15 ? 'text-red-400' : (signal.distanceFrom52wHigh ?? 0) < -5 ? 'text-orange-400' : 'text-green-400'}`}>
            {signal.distanceFrom52wHigh != null ? `${signal.distanceFrom52wHigh.toFixed(1)}%` : 'N/A'}
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="text-xs text-slate-500">FII/DII Pattern</div>
          <div className={`text-sm font-bold ${
            signal.fiiDiiDivergence === 'both_buying' ? 'text-green-400' :
            signal.fiiDiiDivergence === 'both_selling' ? 'text-red-400' :
            signal.fiiDiiDivergence === 'fii_sell_dii_buy' ? 'text-amber-400' :
            'text-slate-400'
          }`}>
            {formatDivergence(signal.fiiDiiDivergence)}
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="text-xs text-slate-500">FII Selling Streak</div>
          <div className={`text-lg font-bold ${(signal.consecutiveFiiSellingDays ?? 0) >= 15 ? 'text-red-400' : (signal.consecutiveFiiSellingDays ?? 0) >= 10 ? 'text-orange-400' : 'text-slate-300'}`}>
            {signal.consecutiveFiiSellingDays ?? 0} days
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-lg p-3">
          <div className="text-xs text-slate-500">Trend</div>
          <div className={`text-sm font-bold capitalize ${
            signal.trendDirection === 'uptrend' ? 'text-green-400' :
            signal.trendDirection === 'downtrend' ? 'text-red-400' :
            'text-slate-400'
          }`}>
            {signal.trendDirection}
          </div>
        </div>
      </div>

      {/* Risks & What to Watch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
        <div>
          <h4 className="text-sm font-medium text-green-400 mb-2">What Could Turn Bullish</h4>
          <ul className="space-y-1">
            {risks.bullishTriggers.map((t, i) => (
              <li key={i} className="text-xs text-slate-400 flex items-start gap-1.5">
                <span className="text-green-500 mt-0.5">+</span> {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-medium text-red-400 mb-2">What Could Turn Bearish</h4>
          <ul className="space-y-1">
            {risks.bearishTriggers.map((t, i) => (
              <li key={i} className="text-xs text-slate-400 flex items-start gap-1.5">
                <span className="text-red-500 mt-0.5">-</span> {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Key Levels */}
      <div className="pt-3 border-t border-slate-800">
        <h4 className="text-sm font-medium text-blue-400 mb-2">Key Nifty Levels to Watch</h4>
        <div className="flex flex-wrap gap-3">
          {risks.keyLevels.map((l, i) => (
            <div key={i} className="bg-slate-800/50 rounded px-3 py-1.5 text-xs">
              <span className="text-slate-500">{l.label}:</span>{' '}
              <span className="text-white font-medium">{l.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function formatDivergence(d: string | null): string {
  switch (d) {
    case 'fii_sell_dii_buy': return 'FII Sell / DII Buy';
    case 'both_buying': return 'Both Buying';
    case 'both_selling': return 'Both Selling';
    case 'fii_buy_dii_sell': return 'FII Buy / DII Sell';
    default: return 'Neutral';
  }
}
