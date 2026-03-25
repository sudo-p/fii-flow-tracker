import type { SegmentValuation, SegmentRec } from '../../../../shared/types';

const REC_COLORS: Record<SegmentRec, string> = {
  buy: 'text-green-400',
  hold: 'text-amber-400',
  reduce: 'text-orange-400',
  avoid: 'text-red-400',
  wait: 'text-slate-400',
};

const REC_DOTS: Record<SegmentRec, string> = {
  buy: '🟢', hold: '🟡', reduce: '🟠', avoid: '🔴', wait: '⚪',
};

interface Props { segments: SegmentValuation[] }

export default function SegmentTable({ segments }: Props) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h3 className="text-lg font-semibold text-white mb-4">Segment Valuation Table</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="text-left py-2 px-3">Segment</th>
              <th className="text-right py-2 px-3">PE</th>
              <th className="text-right py-2 px-3">Hist Avg</th>
              <th className="text-right py-2 px-3">Premium</th>
              <th className="text-center py-2 px-3">Signal</th>
              <th className="text-left py-2 px-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {segments.map(s => (
              <tr key={s.segment} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                <td className="py-2 px-3 text-white font-medium">
                  {REC_DOTS[s.recommendation]} {s.segment}
                </td>
                <td className="py-2 px-3 text-right text-slate-300">
                  {s.currentPe?.toFixed(1) ?? 'N/A'}
                </td>
                <td className="py-2 px-3 text-right text-slate-500">~{s.historicalAvgPe}</td>
                <td className={`py-2 px-3 text-right font-medium ${
                  (s.premium ?? 0) > 0 ? 'text-red-400' : 'text-green-400'
                }`}>
                  {s.premium !== null ? `${s.premium > 0 ? '+' : ''}${s.premium}%` : 'N/A'}
                </td>
                <td className="py-2 px-3 text-center capitalize text-slate-400">
                  {s.peZone.replace('_', ' ')}
                </td>
                <td className={`py-2 px-3 capitalize font-medium ${REC_COLORS[s.recommendation]}`}>
                  {s.recommendation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Rule: Always start with Nifty 50. Add Next 50 only after Nifty position is established. Midcap/Smallcap only at extreme dislocations.
      </p>
    </div>
  );
}
