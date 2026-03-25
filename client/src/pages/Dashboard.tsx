import { useState, useEffect } from 'react';
import type { MarketId, Timeframe, ChartType, VarunSignalName } from '../types';
import { useSummary, useAllFlows } from '../hooks/useFlowData';
import { fetchVarunCurrent } from '../lib/api';
import MarketCard from '../components/MarketCard';
import FlowChart from '../components/FlowChart';
import CumulativeChart from '../components/CumulativeChart';
import TimeframeSelector from '../components/TimeframeSelector';
import MarketSelector from '../components/MarketSelector';

const CHART_TYPES: ChartType[] = ['line', 'area', 'bar'];

function SkeletonCard() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 animate-pulse">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 bg-slate-800 rounded-full" />
        <div className="w-24 h-4 bg-slate-800 rounded" />
      </div>
      <div className="w-16 h-6 bg-slate-800 rounded mb-3" />
      <div className="w-full h-10 bg-slate-800 rounded" />
    </div>
  );
}

export default function Dashboard() {
  const [timeframe, setTimeframe] = useState<Timeframe>('3M');
  const [selectedMarkets, setSelectedMarkets] = useState<MarketId[]>([
    'india', 'japan', 'china', 'us', 'europe', 'em',
  ]);
  const [chartType, setChartType] = useState<ChartType>('area');
  const [varunSignal, setVarunSignal] = useState<VarunSignalName | null>(null);

  const { data: summaries, loading: summaryLoading } = useSummary();
  const { data: flowData, loading: flowLoading } = useAllFlows(timeframe);

  useEffect(() => {
    fetchVarunCurrent()
      .then(res => setVarunSignal(res.signal.signalName))
      .catch(() => setVarunSignal(null));
  }, []);

  return (
    <div className="space-y-6">
      {/* Today's Snapshot Cards */}
      <section>
        <h2 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">
          Today's Snapshot
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {summaryLoading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : summaries.map(s => (
                <MarketCard
                  key={s.market}
                  summary={s}
                  varunSignal={s.market === 'india' ? varunSignal : undefined}
                />
              ))
          }
        </div>
      </section>

      {/* Main Chart */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-white">Net FII Flows</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1">
              {CHART_TYPES.map(ct => (
                <button
                  key={ct}
                  onClick={() => setChartType(ct)}
                  className={`px-2 py-1 rounded text-xs font-medium capitalize transition-all ${
                    chartType === ct
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {ct}
                </button>
              ))}
            </div>
            <TimeframeSelector selected={timeframe} onChange={setTimeframe} />
          </div>
        </div>

        <MarketSelector selected={selectedMarkets} onChange={setSelectedMarkets} />

        <div className="mt-4">
          {flowLoading ? (
            <div className="flex items-center justify-center h-[400px]">
              <div className="text-slate-500">Loading chart data...</div>
            </div>
          ) : (
            <FlowChart
              data={flowData}
              selectedMarkets={selectedMarkets}
              chartType={chartType}
            />
          )}
        </div>
      </section>

      {/* Cumulative Flow Chart */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Cumulative Flows</h2>
          <TimeframeSelector selected={timeframe} onChange={setTimeframe} />
        </div>

        {flowLoading ? (
          <div className="flex items-center justify-center h-[350px]">
            <div className="text-slate-500">Loading chart data...</div>
          </div>
        ) : (
          <CumulativeChart
            data={flowData}
            selectedMarkets={selectedMarkets}
            chartType="area"
          />
        )}
      </section>
    </div>
  );
}
