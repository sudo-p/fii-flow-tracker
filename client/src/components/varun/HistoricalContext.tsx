import type { VarunSignal } from '../../../../shared/types';

const HISTORICAL_EVENTS = [
  { date: 'Mar 2020', event: 'COVID crash', pe: '~17', mcapGdp: '<1.0', trend: 'Extreme panic', call: 'JAAN LAGAO (All-in)', outcome: 'Nifty doubled in 18 months' },
  { date: 'Sep 2020', event: 'PE >30 but earnings recovering', pe: '~32', mcapGdp: '~0.9', trend: 'Uptrend', call: '"Not as expensive as it looks"', outcome: 'Correct — PE normalized via earnings' },
  { date: 'Dec 2020', event: 'Nifty overvalued debate', pe: '~35+', mcapGdp: '~1.0', trend: 'Uptrend', call: '"Not overvalued yet" — GDP down', outcome: 'Correct — market continued rallying' },
  { date: 'Oct 2024', event: 'Market euphoria peak', pe: '24.2', mcapGdp: '1.5', trend: 'Topping', call: 'MAXIMUM CAUTION — raised 30% cash', outcome: 'Nifty fell ~15% over next months' },
  { date: 'Feb 2025', event: 'Mid/small cap correcting', pe: '~22', mcapGdp: '~1.3', trend: 'Downtrend starting', call: '"Stick to Oct 2024 call"', outcome: 'Correct — more correction followed' },
  { date: 'Mar 2026', event: 'Post-correction', pe: '~20', mcapGdp: '~1.2', trend: 'Downtrend', call: '"Waiting" — need PE 15-17 or reversal', outcome: 'Current' },
];

interface Props { signal: VarunSignal }

export default function HistoricalContext({ signal }: Props) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h3 className="text-lg font-semibold text-white mb-4">Historical Context — Varun's Key Calls</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="text-left py-2 px-3">Date</th>
              <th className="text-left py-2 px-3">Event</th>
              <th className="text-right py-2 px-3">PE</th>
              <th className="text-right py-2 px-3">MCap/GDP</th>
              <th className="text-center py-2 px-3">Trend</th>
              <th className="text-left py-2 px-3">Call</th>
              <th className="text-left py-2 px-3">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {HISTORICAL_EVENTS.map(e => (
              <tr key={e.date} className="border-b border-slate-800/50">
                <td className="py-2 px-3 text-slate-300 whitespace-nowrap">{e.date}</td>
                <td className="py-2 px-3 text-slate-400">{e.event}</td>
                <td className="py-2 px-3 text-right text-slate-300">{e.pe}</td>
                <td className="py-2 px-3 text-right text-slate-300">{e.mcapGdp}</td>
                <td className="py-2 px-3 text-center text-slate-400">{e.trend}</td>
                <td className="py-2 px-3 text-blue-400">{e.call}</td>
                <td className="py-2 px-3 text-green-400">{e.outcome}</td>
              </tr>
            ))}
            {/* Live "Today" row */}
            <tr className="border-b border-slate-800/50 bg-blue-500/5">
              <td className="py-2 px-3 text-white font-bold">Today</td>
              <td className="py-2 px-3 text-white font-medium">Current</td>
              <td className="py-2 px-3 text-right text-white font-bold">{signal.peValue.toFixed(1)}</td>
              <td className="py-2 px-3 text-right text-white font-bold">{signal.mcapGdpValue?.toFixed(2) ?? 'N/A'}</td>
              <td className="py-2 px-3 text-center text-white capitalize">{signal.trendDirection}</td>
              <td className="py-2 px-3 text-blue-400 font-bold">{signal.signalName.replace(/_/g, ' ')}</td>
              <td className="py-2 px-3 text-slate-500">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
