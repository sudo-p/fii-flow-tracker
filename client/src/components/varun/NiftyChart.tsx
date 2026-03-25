import { useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, Area, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from 'recharts';
import type { IndiaValuation } from '../../../../shared/types';
import { useVarunIndicators } from '../../hooks/useVarunSignal';

type Timeframe = '1M' | '3M' | '6M' | '1Y' | '2Y' | 'ALL';

function filterByTimeframe(data: IndiaValuation[], tf: Timeframe): IndiaValuation[] {
  if (tf === 'ALL') return data;
  const days = { '1M': 30, '3M': 90, '6M': 180, '1Y': 365, '2Y': 730 }[tf];
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  return data.filter(d => d.date >= cutoff);
}

export default function NiftyChart() {
  const [tf, setTf] = useState<Timeframe>('1Y');
  const { data: allData, loading } = useVarunIndicators();

  const data = filterByTimeframe(allData, tf);

  const chartData = data.map(d => ({
    date: d.date,
    nifty: d.nifty50Level,
    high52w: d.nifty5052wHigh,
    low52w: d.nifty5052wLow,
  }));

  const latest = chartData[chartData.length - 1];
  const high = latest?.high52w ?? 0;
  const current = latest?.nifty ?? 0;
  const distPct = high > 0 ? (((current - high) / high) * 100).toFixed(1) : '0';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Nifty 50 — Price Action</h3>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
            <span>Current: <span className="text-white font-medium">{current.toLocaleString()}</span></span>
            <span>52w High: <span className="text-slate-300">{high.toLocaleString()}</span></span>
            <span className={Number(distPct) < -15 ? 'text-red-400' : Number(distPct) < -5 ? 'text-orange-400' : 'text-green-400'}>
              {distPct}% from high
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1">
          {(['1M', '3M', '6M', '1Y', '2Y', 'ALL'] as Timeframe[]).map(t => (
            <button
              key={t}
              onClick={() => setTf(t)}
              className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                tf === t ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[350px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="date" stroke="#475569"
              tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => {
                const d = new Date(v);
                return tf === '1M' ? `${d.getDate()}/${d.getMonth() + 1}` : `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
              }}
              minTickGap={40}
            />
            <YAxis
              stroke="#475569"
              tick={{ fill: '#64748b', fontSize: 11 }}
              domain={['auto', 'auto']}
              tickFormatter={v => v.toLocaleString()}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number, name: string) => [v.toLocaleString(), name]}
              labelFormatter={l => `Date: ${l}`}
            />
            <Area
              type="monotone" dataKey="nifty" name="Nifty 50"
              stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.1} strokeWidth={2}
            />
            <Line type="monotone" dataKey="high52w" name="52w High" stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={1} dot={false} />
            <Line type="monotone" dataKey="low52w" name="52w Low" stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={1} dot={false} />
            {current > 0 && (
              <ReferenceLine y={current} stroke="#60a5fa" strokeDasharray="3 3" label={{ value: `${current.toLocaleString()}`, fill: '#60a5fa', fontSize: 10, position: 'right' }} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
