import {
  ResponsiveContainer, ComposedChart, Line, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import type { IndiaValuation, VarunSignal } from '../../../../shared/types';
import { useVarunIndicators } from '../../hooks/useVarunSignal';

interface Props { signal: VarunSignal }

export default function BondComparison({ signal }: Props) {
  const { data, loading } = useVarunIndicators();

  const chartData = data.map(d => {
    const ey = d.nifty50Pe ? Math.round((1 / d.nifty50Pe) * 10000) / 100 : null;
    return {
      date: d.date,
      equityYield: ey,
      bondYield: d.bondYield10y,
      spread: ey && d.bondYield10y ? Math.round((ey - d.bondYield10y) * 100) / 100 : null,
    };
  });

  const fairPe = signal.fairPeFromBonds;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">PE vs Bond Yield — Earnings Yield Comparison</h3>
        {fairPe && (
          <div className="text-sm text-slate-400">
            Fair PE from Bonds: <span className="text-blue-400 font-semibold">{fairPe.toFixed(1)}</span>
            <span className="text-slate-600 ml-1">(100 / bond yield)</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[300px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => { const d = new Date(v); return `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; }}
              minTickGap={60} />
            <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }}
              label={{ value: 'Yield %', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }} />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number, name: string) => [v?.toFixed(2) + '%', name]}
              labelFormatter={l => `Date: ${l}`} />
            <Legend />
            <Area type="monotone" dataKey="spread" name="Spread (EY - Bond)" fill="#22c55e" fillOpacity={0.1} stroke="none" />
            <Line type="monotone" dataKey="equityYield" name="Equity Earnings Yield (1/PE)" stroke="#60a5fa" strokeWidth={2} dot={false} connectNulls />
            <Line type="monotone" dataKey="bondYield" name="10Y Bond Yield" stroke="#fbbf24" strokeWidth={2} dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      <p className="mt-3 text-xs text-slate-500">
        When equity earnings yield exceeds bond yield (green zone), equities are irrationally cheap — "Jaan lagane ka time"
      </p>
    </div>
  );
}
