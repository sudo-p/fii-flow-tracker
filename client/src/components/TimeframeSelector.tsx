import type { Timeframe } from '../types';

const TIMEFRAMES: Timeframe[] = ['1W', '1M', '3M', '6M', '1Y', 'ALL'];

interface TimeframeSelectorProps {
  selected: Timeframe;
  onChange: (tf: Timeframe) => void;
}

export default function TimeframeSelector({ selected, onChange }: TimeframeSelectorProps) {
  return (
    <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1">
      {TIMEFRAMES.map(tf => (
        <button
          key={tf}
          onClick={() => onChange(tf)}
          className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
            selected === tf
              ? 'bg-slate-700 text-white shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          {tf}
        </button>
      ))}
    </div>
  );
}
