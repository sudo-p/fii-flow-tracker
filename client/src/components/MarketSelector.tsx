import type { MarketId } from '../types';
import { MARKETS } from '../types';

const MARKET_IDS: MarketId[] = ['india', 'japan', 'china', 'us', 'europe', 'em'];

const COLORS: Record<MarketId, string> = {
  india: '#f97316',
  japan: '#ef4444',
  china: '#eab308',
  us: '#3b82f6',
  europe: '#8b5cf6',
  em: '#22c55e',
};

interface MarketSelectorProps {
  selected: MarketId[];
  onChange: (markets: MarketId[]) => void;
}

export default function MarketSelector({ selected, onChange }: MarketSelectorProps) {
  const toggle = (market: MarketId) => {
    if (selected.includes(market)) {
      if (selected.length > 1) {
        onChange(selected.filter(m => m !== market));
      }
    } else {
      onChange([...selected, market]);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {MARKET_IDS.map(id => {
        const meta = MARKETS[id];
        const active = selected.includes(id);
        return (
          <button
            key={id}
            onClick={() => toggle(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              active
                ? 'border-slate-600 text-white'
                : 'border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
            }`}
            style={active ? { borderColor: COLORS[id], color: COLORS[id] } : undefined}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: active ? COLORS[id] : '#475569' }}
            />
            {meta.flag} {meta.name}
          </button>
        );
      })}
    </div>
  );
}

export { COLORS as MARKET_COLORS };
