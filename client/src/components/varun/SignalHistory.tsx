import {
  ResponsiveContainer, ComposedChart, Bar, Cell, ReferenceArea,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from 'recharts';
import { useVarunHistory } from '../../hooks/useVarunSignal';

const SIGNAL_BANDS = [
  { y1: 6, y2: 10, fill: '#22c55e', opacity: 0.08, label: 'JAAN LAGAO' },
  { y1: 4, y2: 6, fill: '#22c55e', opacity: 0.05, label: 'STRONG BUY' },
  { y1: 2, y2: 4, fill: '#4ade80', opacity: 0.04, label: 'BUY' },
  { y1: 0, y2: 2, fill: '#f59e0b', opacity: 0.04, label: 'HOLD' },
  { y1: -2, y2: 0, fill: '#f97316', opacity: 0.04, label: 'RAISE CASH' },
  { y1: -4, y2: -2, fill: '#ef4444', opacity: 0.05, label: 'MAX CAUTION' },
  { y1: -7, y2: -4, fill: '#ef4444', opacity: 0.08, label: 'EXTREME CAUTION' },
];

export default function SignalHistory() {
  const { data, loading } = useVarunHistory();

  // Sample weekly to avoid too many bars
  const sampled = data.filter((_, i) => i % 5 === 0 || i === data.length - 1);

  const chartData = sampled.map(s => ({
    date: s.date,
    score: s.compositeScore,
    fill: s.compositeScore >= 2 ? '#22c55e' : s.compositeScore >= 0 ? '#f59e0b' : '#ef4444',
  }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h3 className="text-lg font-semibold text-white mb-4">Signal History Timeline</h3>

      {loading ? (
        <div className="flex items-center justify-center h-[300px] text-slate-500">Loading...</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            {SIGNAL_BANDS.map(z => (
              <ReferenceArea key={z.label} y1={z.y1} y2={z.y2} fill={z.fill} fillOpacity={z.opacity} />
            ))}
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={v => { const d = new Date(v); return `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`; }}
              minTickGap={60} />
            <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} domain={[-7, 10]} />
            <ReferenceLine y={0} stroke="#475569" />
            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => [`Score: ${v}`, 'Composite']}
              labelFormatter={l => `Date: ${l}`} />
            <Bar dataKey="score" name="Composite Score" isAnimationActive={false}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
