import { useState, useEffect } from 'react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts';
import { fetchDiiData } from '../../lib/api';

type Timeframe = '1M' | '3M' | '6M' | '1Y' | 'ALL';

const TF_DAYS: Record<Timeframe, number> = { '1M': 30, '3M': 90, '6M': 180, '1Y': 365, ALL: 9999 };

export default function FiiDiiChart() {
  const [tf, setTf] = useState<Timeframe>('3M');
  const [data, setData] = useState<{ date: string; fiiNet: number; diiNet: number; netInstitutional: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const days = TF_DAYS[tf];
    const from = days < 9999
      ? new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
      : undefined;
    fetchDiiData(from)
      .then(d => setData(d))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [tf]);

  const fiiCum = data.reduce((acc, d, i) => {
    const prev = i > 0 ? acc[i - 1].fiiCum : 0;
    acc.push({ ...d, fiiCum: prev + d.fiiNet, diiCum: (i > 0 ? acc[i - 1].diiCum : 0) + d.diiNet });
    return acc;
  }, [] as (typeof data[0] & { fiiCum: number; diiCum: number })[]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">FII vs DII Flows — India</h3>
        <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1">
          {(['1M', '3M', '6M', '1Y', 'ALL'] as Timeframe[]).map(t => (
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
        <div className="flex items-center justify-center h-[300px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={fiiCum} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis
              dataKey="date" stroke="#475569"
              tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => { const d = new Date(v); return `${d.getDate()}/${d.getMonth() + 1}`; }}
              minTickGap={40}
            />
            <YAxis
              yAxisId="daily"
              stroke="#475569"
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={v => `${(v / 1000).toFixed(0)}K`}
              label={{ value: 'Daily (Cr)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }}
            />
            <YAxis
              yAxisId="cum"
              orientation="right"
              stroke="#475569"
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={v => `${(v / 1000).toFixed(0)}K`}
              label={{ value: 'Cumulative (Cr)', angle: 90, position: 'insideRight', fill: '#64748b', fontSize: 10 }}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number, name: string) => [`${Math.round(v).toLocaleString()} Cr`, name]}
              labelFormatter={l => `Date: ${l}`}
            />
            <Legend />
            <ReferenceLine yAxisId="daily" y={0} stroke="#475569" />
            <Bar yAxisId="daily" dataKey="fiiNet" name="FII Daily" fill="#ef4444" fillOpacity={0.6} />
            <Bar yAxisId="daily" dataKey="diiNet" name="DII Daily" fill="#22c55e" fillOpacity={0.6} />
            <Line yAxisId="cum" type="monotone" dataKey="fiiCum" name="FII Cumulative" stroke="#f87171" strokeWidth={2} dot={false} />
            <Line yAxisId="cum" type="monotone" dataKey="diiCum" name="DII Cumulative" stroke="#4ade80" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      <p className="mt-3 text-xs text-slate-500">
        FII selling + DII buying = "floor from below but pressure from above." Both selling = no floor — dangerous.
      </p>
    </div>
  );
}
