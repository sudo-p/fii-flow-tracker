import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { MarketId, Timeframe } from '../types';
import { MARKETS } from '../types';
import { useMarketFlows } from '../hooks/useFlowData';
import TimeframeSelector from '../components/TimeframeSelector';

export default function MarketDetail() {
  const { id } = useParams<{ id: string }>();
  const market = id as MarketId;
  const meta = MARKETS[market];
  const [timeframe, setTimeframe] = useState<Timeframe>('3M');
  const [sortCol, setSortCol] = useState<'date' | 'net'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [search, setSearch] = useState('');

  const { data, loading } = useMarketFlows(market, timeframe);

  const stats = useMemo(() => {
    if (data.length === 0) return null;
    const flows = data.map(d => d.netFlowLocal);
    const avg = flows.reduce((a, b) => a + b, 0) / flows.length;
    const maxInflow = data.reduce((best, d) =>
      d.netFlowLocal > (best?.netFlowLocal ?? -Infinity) ? d : best, data[0]);
    const maxOutflow = data.reduce((best, d) =>
      d.netFlowLocal < (best?.netFlowLocal ?? Infinity) ? d : best, data[0]);

    // Streak calculation
    let streak = 0;
    let streakType: 'buying' | 'selling' | 'none' = 'none';
    for (let i = data.length - 1; i >= 0; i--) {
      const val = data[i].netFlowLocal;
      if (i === data.length - 1) {
        streakType = val >= 0 ? 'buying' : 'selling';
        streak = 1;
      } else if ((streakType === 'buying' && val >= 0) || (streakType === 'selling' && val < 0)) {
        streak++;
      } else {
        break;
      }
    }

    return {
      avgDailyFlow: avg,
      maxInflowDay: { date: maxInflow.date, value: maxInflow.netFlowLocal },
      maxOutflowDay: { date: maxOutflow.date, value: maxOutflow.netFlowLocal },
      currentStreak: { type: streakType, days: streak },
      totalDays: data.length,
    };
  }, [data]);

  const chartData = useMemo(() =>
    data.map(d => ({
      date: d.date,
      net: d.netFlowLocal,
      buy: d.buyValue,
      sell: d.sellValue ? -Math.abs(d.sellValue) : null,
    })), [data]);

  const tableData = useMemo(() => {
    let filtered = [...data];
    if (search) {
      filtered = filtered.filter(d => d.date.includes(search));
    }
    filtered.sort((a, b) => {
      const valA = sortCol === 'date' ? a.date : a.netFlowLocal;
      const valB = sortCol === 'date' ? b.date : b.netFlowLocal;
      const cmp = valA < valB ? -1 : valA > valB ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return filtered;
  }, [data, search, sortCol, sortDir]);

  if (!meta) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-400">Market not found</p>
        <Link to="/" className="text-blue-400 hover:underline mt-2 inline-block">Back to Dashboard</Link>
      </div>
    );
  }

  const fmt = (val: number | null) => {
    if (val === null) return '-';
    return `${meta.currencySymbol}${Math.abs(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-slate-400 hover:text-white text-sm">&larr; Dashboard</Link>
          <span className="text-2xl">{meta.flag}</span>
          <h1 className="text-2xl font-bold text-white">{meta.name}</h1>
          <span className="text-sm text-slate-500">{meta.currency}</span>
        </div>
        <TimeframeSelector selected={timeframe} onChange={setTimeframe} />
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Avg Daily Flow', value: fmt(stats.avgDailyFlow), color: stats.avgDailyFlow >= 0 ? 'text-green-400' : 'text-red-400' },
            { label: 'Max Inflow', value: `${fmt(stats.maxInflowDay.value)} (${stats.maxInflowDay.date})`, color: 'text-green-400' },
            { label: 'Max Outflow', value: `${fmt(stats.maxOutflowDay.value)} (${stats.maxOutflowDay.date})`, color: 'text-red-400' },
            { label: 'Current Streak', value: `${stats.currentStreak.days}d ${stats.currentStreak.type}`, color: stats.currentStreak.type === 'buying' ? 'text-green-400' : 'text-red-400' },
            { label: 'Trading Days', value: String(stats.totalDays), color: 'text-white' },
          ].map(s => (
            <div key={s.label} className="bg-slate-900 border border-slate-800 rounded-lg p-3">
              <div className="text-xs text-slate-500">{s.label}</div>
              <div className={`text-sm font-semibold mt-1 ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Net Flow & Buy/Sell Breakdown</h2>
        {loading ? (
          <div className="flex items-center justify-center h-[400px] text-slate-500">Loading...</div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="date"
                stroke="#475569"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickFormatter={(v: string) => { const d = new Date(v); return `${d.getDate()}/${d.getMonth() + 1}`; }}
                minTickGap={40}
              />
              <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="buy" name="Buy" fill="#22c55e" fillOpacity={0.5} stackId="buysell" />
              <Bar dataKey="sell" name="Sell" fill="#ef4444" fillOpacity={0.5} stackId="buysell" />
              <Line type="monotone" dataKey="net" name="Net Flow" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Raw Data</h2>
          <input
            type="text"
            placeholder="Search by date..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-slate-600"
          />
        </div>
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-900">
              <tr className="text-slate-400 border-b border-slate-800">
                <th
                  className="text-left py-2 px-3 cursor-pointer hover:text-white"
                  onClick={() => { setSortCol('date'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                >
                  Date {sortCol === 'date' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th
                  className="text-right py-2 px-3 cursor-pointer hover:text-white"
                  onClick={() => { setSortCol('net'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                >
                  Net Flow {sortCol === 'net' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="text-right py-2 px-3">Buy</th>
                <th className="text-right py-2 px-3">Sell</th>
                <th className="text-right py-2 px-3">Net USD</th>
              </tr>
            </thead>
            <tbody>
              {tableData.slice(0, 100).map(row => (
                <tr key={row.date} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                  <td className="py-1.5 px-3 text-slate-300">{row.date}</td>
                  <td className={`py-1.5 px-3 text-right font-medium ${row.netFlowLocal >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {fmt(row.netFlowLocal)}
                  </td>
                  <td className="py-1.5 px-3 text-right text-slate-400">{fmt(row.buyValue)}</td>
                  <td className="py-1.5 px-3 text-right text-slate-400">{fmt(row.sellValue)}</td>
                  <td className={`py-1.5 px-3 text-right ${(row.netFlowUsd ?? 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {row.netFlowUsd !== null ? (() => {
                      const abs = Math.abs(row.netFlowUsd);
                      const sign = row.netFlowUsd >= 0 ? '+' : '-';
                      if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
                      if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(0)}M`;
                      return `${sign}$${abs.toFixed(0)}`;
                    })() : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
