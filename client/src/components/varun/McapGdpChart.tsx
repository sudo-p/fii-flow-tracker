import { useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, Line, ReferenceArea,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend,
} from 'recharts';
import { useVarunIndicators } from '../../hooks/useVarunSignal';

const ZONES = [
  { y1: 0, y2: 0.7, fill: '#22c55e', opacity: 0.10 },
  { y1: 0.7, y2: 1.0, fill: '#22c55e', opacity: 0.05 },
  { y1: 1.0, y2: 1.2, fill: '#f59e0b', opacity: 0.05 },
  { y1: 1.2, y2: 1.5, fill: '#f97316', opacity: 0.05 },
  { y1: 1.5, y2: 2.0, fill: '#ef4444', opacity: 0.10 },
];

type Tf = '3M' | '6M' | '1Y' | '2Y' | 'ALL';

function getFrom(tf: Tf): string | undefined {
  if (tf === 'ALL') return undefined;
  const d = new Date();
  const days = { '3M': 90, '6M': 180, '1Y': 365, '2Y': 730 }[tf];
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

export default function McapGdpChart() {
  const [tf, setTf] = useState<Tf>('ALL');
  const from = getFrom(tf);
  const { data, loading } = useVarunIndicators(from);

  const chartData = data.map(d => ({ date: d.date, ratio: d.marketCapGdp }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Market Cap / GDP (Buffett Indicator)</h3>
        <div className="flex gap-1 bg-slate-800/50 rounded-lg p-1">
          {(['3M', '6M', '1Y', '2Y', 'ALL'] as Tf[]).map(t => (
            <button key={t} onClick={() => setTf(t)}
              className={`px-2 py-1 rounded text-xs font-medium ${tf === t ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[300px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            {ZONES.map((z, i) => (
              <ReferenceArea key={i} y1={z.y1} y2={z.y2} fill={z.fill} fillOpacity={z.opacity} />
            ))}
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => { const d = new Date(v); return `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; }}
              minTickGap={60} />
            <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} domain={[0.6, 1.8]} />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => [v?.toFixed(2) + 'x', 'MCap/GDP']}
              labelFormatter={l => `Date: ${l}`} />
            <ReferenceLine y={1.0} stroke="#f59e0b" strokeDasharray="5 5" label={{ value: 'Fair 1.0x', fill: '#f59e0b', fontSize: 10 }} />
            <ReferenceLine y={1.5} stroke="#ef4444" strokeDasharray="5 5" label={{ value: 'Danger 1.5x', fill: '#ef4444', fontSize: 10 }} />
            <Legend />
            <Line type="monotone" dataKey="ratio" name="MCap/GDP" stroke="#a78bfa" strokeWidth={2} dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
