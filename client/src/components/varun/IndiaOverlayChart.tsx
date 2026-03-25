import { useState, useEffect } from 'react';
import {
  ResponsiveContainer, ComposedChart, Area, Line, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts';
import { fetchDiiData, fetchVarunIndicators } from '../../lib/api';
import type { IndiaValuation } from '../../../../shared/types';

type Timeframe = '3M' | '6M' | '1Y' | '2Y' | 'ALL';
type Panel = 'nifty' | 'repo' | 'pmi';

const TF_DAYS: Record<Timeframe, number> = { '3M': 90, '6M': 180, '1Y': 365, '2Y': 730, ALL: 9999 };

function cutoffDate(tf: Timeframe): string | undefined {
  const days = TF_DAYS[tf];
  return days < 9999 ? new Date(Date.now() - days * 86400000).toISOString().slice(0, 10) : undefined;
}

interface MergedRow {
  date: string;
  fiiCum: number;
  diiCum: number;
  nifty: number | null;
  repoRate: number | null;
  pmi: number | null;
}

export default function IndiaOverlayChart() {
  const [tf, setTf] = useState<Timeframe>('1Y');
  const [panels, setPanels] = useState<Record<Panel, boolean>>({ nifty: true, repo: true, pmi: true });
  const [data, setData] = useState<MergedRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const from = cutoffDate(tf);

    Promise.all([
      fetchDiiData(from),
      fetchVarunIndicators(from),
    ]).then(([fiiDii, indicators]) => {
      // Build a date-keyed map from indicators
      const valMap = new Map<string, IndiaValuation>();
      for (const v of indicators) valMap.set(v.date, v);

      // Build cumulative FII/DII and merge with indicators
      let fiiCum = 0;
      let diiCum = 0;
      const merged: MergedRow[] = fiiDii.map(d => {
        fiiCum += d.fiiNet;
        diiCum += d.diiNet;
        const val = valMap.get(d.date);
        return {
          date: d.date,
          fiiCum,
          diiCum,
          nifty: val?.nifty50Level ?? null,
          repoRate: val?.repoRate ?? null,
          pmi: val?.pmi ?? null,
        };
      });
      setData(merged);
    }).catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [tf]);

  const togglePanel = (p: Panel) => setPanels(prev => ({ ...prev, [p]: !prev[p] }));

  const latestNifty = data.length > 0 ? data[data.length - 1].nifty : null;
  const latestRepo = data.length > 0 ? data[data.length - 1].repoRate : null;
  const latestPmi = data.length > 0 ? data[data.length - 1].pmi : null;

  const fmtCr = (v: number) => {
    if (Math.abs(v) >= 100000) return `${(v / 100000).toFixed(1)}L`;
    return `${(v / 1000).toFixed(0)}K`;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-white">India Macro Overlay</h3>
        <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1">
          {(['3M', '6M', '1Y', '2Y', 'ALL'] as Timeframe[]).map(t => (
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

      {/* Toggle pills + latest values */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          onClick={() => togglePanel('nifty')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
            panels.nifty ? 'bg-blue-500/20 border-blue-500/40 text-blue-300' : 'bg-slate-800/50 border-slate-700 text-slate-500'
          }`}
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: panels.nifty ? '#60a5fa' : '#475569' }} />
          Nifty 50 {latestNifty && <span className="text-slate-400 ml-1">{latestNifty.toLocaleString()}</span>}
        </button>
        <button
          onClick={() => togglePanel('repo')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
            panels.repo ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-slate-800/50 border-slate-700 text-slate-500'
          }`}
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: panels.repo ? '#fbbf24' : '#475569' }} />
          Repo Rate {latestRepo && <span className="text-slate-400 ml-1">{latestRepo}%</span>}
        </button>
        <button
          onClick={() => togglePanel('pmi')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
            panels.pmi ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800/50 border-slate-700 text-slate-500'
          }`}
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: panels.pmi ? '#34d399' : '#475569' }} />
          PMI {latestPmi && <span className="text-slate-400 ml-1">{latestPmi}</span>}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[420px] text-slate-500">Loading...</div>
      ) : (
        <div className="space-y-0">
          {/* Main chart: Cumulative FII/DII + Nifty 50 */}
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={data} margin={{ top: 10, right: 50, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="date" stroke="#475569"
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={v => {
                  const d = new Date(v);
                  return tf === '3M' ? `${d.getDate()}/${d.getMonth() + 1}` : `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
                }}
                minTickGap={50}
              />
              <YAxis
                yAxisId="cum"
                stroke="#475569"
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={v => fmtCr(v)}
                label={{ value: 'Cumulative (Cr)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 9 }}
              />
              {panels.nifty && (
                <YAxis
                  yAxisId="nifty"
                  orientation="right"
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={v => v.toLocaleString()}
                  domain={['auto', 'auto']}
                />
              )}
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }}
                formatter={(v: number, name: string) => {
                  if (name === 'Nifty 50') return [v?.toLocaleString() ?? '-', name];
                  return [`${Math.round(v).toLocaleString()} Cr`, name];
                }}
                labelFormatter={l => l}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine yAxisId="cum" y={0} stroke="#475569" />
              <Area yAxisId="cum" type="monotone" dataKey="fiiCum" name="FII Cumulative" stroke="#f87171" fill="#f87171" fillOpacity={0.08} strokeWidth={2} dot={false} />
              <Area yAxisId="cum" type="monotone" dataKey="diiCum" name="DII Cumulative" stroke="#4ade80" fill="#4ade80" fillOpacity={0.08} strokeWidth={2} dot={false} />
              {panels.nifty && (
                <Line yAxisId="nifty" type="monotone" dataKey="nifty" name="Nifty 50" stroke="#60a5fa" strokeWidth={2} dot={false} />
              )}
            </ComposedChart>
          </ResponsiveContainer>

          {/* Repo Rate panel */}
          {panels.repo && (
            <ResponsiveContainer width="100%" height={100}>
              <ComposedChart data={data} margin={{ top: 5, right: 50, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" hide />
                <YAxis
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  domain={['auto', 'auto']}
                  tickFormatter={v => `${v}%`}
                  label={{ value: 'Repo %', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 9 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }}
                  formatter={(v: number) => [`${v}%`, 'Repo Rate']}
                  labelFormatter={l => l}
                />
                <Line type="stepAfter" dataKey="repoRate" name="Repo Rate" stroke="#fbbf24" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}

          {/* PMI panel */}
          {panels.pmi && (
            <ResponsiveContainer width="100%" height={100}>
              <ComposedChart data={data} margin={{ top: 5, right: 50, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="date" stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={v => {
                    const d = new Date(v);
                    return tf === '3M' ? `${d.getDate()}/${d.getMonth() + 1}` : `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
                  }}
                  minTickGap={50}
                />
                <YAxis
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  domain={[48, 62]}
                  label={{ value: 'PMI', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 9 }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }}
                  formatter={(v: number) => [v, 'PMI']}
                  labelFormatter={l => l}
                />
                <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '50', fill: '#ef4444', fontSize: 9, position: 'right' }} />
                <Area type="monotone" dataKey="pmi" name="Mfg PMI" stroke="#34d399" fill="#34d399" fillOpacity={0.1} strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-slate-500">
        Cumulative FII/DII flows (crores) with Nifty 50 overlay. Repo rate shows RBI policy stance. PMI above 50 = manufacturing expansion.
      </p>
    </div>
  );
}
