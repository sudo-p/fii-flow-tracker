import { useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, Line, ReferenceArea,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Legend,
} from 'recharts';
import { useVarunIndicators } from '../../hooks/useVarunSignal';

const PE_ZONES = [
  { y1: 0, y2: 12, fill: '#22c55e', opacity: 0.10, label: 'Crisis' },
  { y1: 12, y2: 15, fill: '#22c55e', opacity: 0.08, label: 'Extremely Cheap' },
  { y1: 15, y2: 17, fill: '#22c55e', opacity: 0.05, label: 'Cheap' },
  { y1: 17, y2: 20, fill: '#f59e0b', opacity: 0.05, label: 'Fair Value' },
  { y1: 20, y2: 22, fill: '#f97316', opacity: 0.05, label: 'Slightly Rich' },
  { y1: 22, y2: 24, fill: '#ef4444', opacity: 0.05, label: 'Expensive' },
  { y1: 24, y2: 40, fill: '#ef4444', opacity: 0.10, label: 'Euphoria' },
];

type Tf = '3M' | '6M' | '1Y' | '2Y' | 'ALL';

function getFrom(tf: Tf): string | undefined {
  if (tf === 'ALL') return undefined;
  const d = new Date();
  const days = { '3M': 90, '6M': 180, '1Y': 365, '2Y': 730 }[tf];
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

export default function PEChart() {
  const [tf, setTf] = useState<Tf>('ALL');
  const { data, loading } = useVarunIndicators(getFrom(tf));

  const chartData = data.map(d => ({
    date: d.date,
    pe: d.nifty50Pe,
  }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Nifty 50 PE Ratio — Zone Map</h3>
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
        <div className="flex items-center justify-center h-[350px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            {PE_ZONES.map(z => (
              <ReferenceArea key={z.label} y1={z.y1} y2={z.y2} fill={z.fill} fillOpacity={z.opacity} />
            ))}
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => { const d = new Date(v); return `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; }}
              minTickGap={60} />
            <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} domain={[10, 30]} />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#94a3b8' }}
              formatter={(v: number) => [v?.toFixed(2), 'PE']}
              labelFormatter={l => `Date: ${l}`} />
            <ReferenceLine y={20} stroke="#f59e0b" strokeDasharray="5 5" label={{ value: 'Fair 20', fill: '#f59e0b', fontSize: 10 }} />
            <ReferenceLine y={15} stroke="#22c55e" strokeDasharray="5 5" label={{ value: 'Cheap 15', fill: '#22c55e', fontSize: 10 }} />
            <ReferenceLine y={24} stroke="#ef4444" strokeDasharray="5 5" label={{ value: 'Euphoria 24', fill: '#ef4444', fontSize: 10 }} />
            <Legend />
            <Line type="monotone" dataKey="pe" name="Nifty 50 PE" stroke="#60a5fa" strokeWidth={2} dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
