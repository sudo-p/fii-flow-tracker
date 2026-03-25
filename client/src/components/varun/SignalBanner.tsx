import type { VarunSignal, VarunSignalName } from '../../../../shared/types';

const SIGNAL_CONFIG: Record<VarunSignalName, {
  bg: string; text: string; border: string; phrase: string; pulse?: boolean;
}> = {
  JAAN_LAGAO: { bg: 'bg-green-600/20', text: 'text-green-300', border: 'border-green-500/40', phrase: 'Jaan lagane ka time!', pulse: true },
  STRONG_BUY: { bg: 'bg-green-600/15', text: 'text-green-400', border: 'border-green-500/30', phrase: 'Aggressive buying zone — Nifty 50 first' },
  BUY: { bg: 'bg-emerald-600/15', text: 'text-emerald-400', border: 'border-emerald-500/30', phrase: 'Actively add to positions, primarily Nifty 50' },
  HOLD: { bg: 'bg-amber-600/15', text: 'text-amber-400', border: 'border-amber-500/30', phrase: 'Yeh sasta nahi hai, fair value hai' },
  RAISE_CASH: { bg: 'bg-orange-600/15', text: 'text-orange-400', border: 'border-orange-500/30', phrase: 'Cash raise karo, cautious raho' },
  MAX_CAUTION: { bg: 'bg-red-600/15', text: 'text-red-400', border: 'border-red-500/30', phrase: 'Market has gone extreme — protect capital' },
  EXTREME_CAUTION: { bg: 'bg-red-700/20', text: 'text-red-300', border: 'border-red-500/50', phrase: 'Maximum cash. Euphoria or freefall — no support.' },
};

const SIGNAL_LABELS: Record<VarunSignalName, string> = {
  JAAN_LAGAO: 'JAAN LAGAO (ALL-IN)',
  STRONG_BUY: 'STRONG BUY',
  BUY: 'BUY',
  HOLD: 'HOLD',
  RAISE_CASH: 'RAISE CASH',
  MAX_CAUTION: 'MAXIMUM CAUTION',
  EXTREME_CAUTION: 'EXTREME CAUTION',
};

interface Props { signal: VarunSignal }

export default function SignalBanner({ signal }: Props) {
  const cfg = SIGNAL_CONFIG[signal.signalName];
  const trendPhrase = signal.trendDirection === 'downtrend'
    ? ' — Trend reversal ka wait karo'
    : '';

  return (
    <div className={`rounded-xl border ${cfg.border} ${cfg.bg} p-6 ${cfg.pulse ? 'animate-pulse' : ''}`}>
      <div className="flex items-center gap-3 mb-2">
        <span className="text-2xl">🎯</span>
        <h2 className={`text-2xl font-bold ${cfg.text}`}>
          VARUN MALHOTRA SIGNAL: {SIGNAL_LABELS[signal.signalName]}
        </h2>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
        <span>Composite Score: <strong className={cfg.text}>{signal.compositeScore >= 0 ? '+' : ''}{signal.compositeScore}</strong></span>
        <span className="text-slate-600">|</span>
        <span>Cash Target: <strong>{signal.cashTargetLow}–{signal.cashTargetHigh}%</strong></span>
        <span className="text-slate-600">|</span>
        <span>PE Zone: <strong className="capitalize">{signal.peZone.replace('_', ' ')}</strong></span>
      </div>
      <p className={`mt-3 text-sm italic ${cfg.text} opacity-80`}>
        "{cfg.phrase}{trendPhrase}"
      </p>
      <p className="mt-1 text-xs text-slate-500">Last updated: {signal.date}</p>
    </div>
  );
}
