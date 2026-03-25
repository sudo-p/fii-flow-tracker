import { useState, useMemo } from 'react';
import type { CorrectionScenario, IndiaValuation } from '../../../../shared/types';

function getPeZoneLabel(pe: number): string {
  if (pe < 12) return 'Crisis';
  if (pe < 15) return 'Extremely Cheap';
  if (pe < 17) return 'Cheap';
  if (pe < 20) return 'Fair Value';
  if (pe < 22) return 'Slightly Rich';
  if (pe < 24) return 'Expensive';
  return 'Euphoria';
}

function zoneColor(pe: number): string {
  if (pe < 17) return 'text-green-400';
  if (pe < 20) return 'text-amber-400';
  if (pe < 22) return 'text-orange-400';
  return 'text-red-400';
}

interface Props {
  scenarios: CorrectionScenario[];
  indicators: IndiaValuation;
}

export default function ScenarioCalc({ scenarios, indicators }: Props) {
  const [priceChange, setPriceChange] = useState(-10);
  const [earningsGrowth, setEarningsGrowth] = useState(12);

  const nifty = indicators.nifty50Level ?? 22800;
  const eps = indicators.nifty50Eps ?? 1100;

  const custom = useMemo(() => {
    const newLevel = Math.round(nifty * (1 + priceChange / 100));
    const newEps = eps * (1 + earningsGrowth / 100);
    const newPe = Math.round((newLevel / newEps) * 100) / 100;
    return { newLevel, newPe, zone: getPeZoneLabel(newPe) };
  }, [priceChange, earningsGrowth, nifty, eps]);

  const combined = scenarios.filter(s => s.scenarioType === 'combined');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h3 className="text-lg font-semibold text-white mb-4">Correction Scenario Calculator</h3>

      {/* Preset scenarios */}
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="text-left py-2 px-3">Scenario</th>
              <th className="text-right py-2 px-3">Price Chg</th>
              <th className="text-right py-2 px-3">Earnings Chg</th>
              <th className="text-right py-2 px-3">Nifty Level</th>
              <th className="text-right py-2 px-3">Resulting PE</th>
              <th className="text-left py-2 px-3">Zone</th>
            </tr>
          </thead>
          <tbody>
            {combined.map(s => (
              <tr key={s.label} className="border-b border-slate-800/50">
                <td className="py-2 px-3 text-white">{s.label}</td>
                <td className="py-2 px-3 text-right text-red-400">{s.assumedPriceChange}%</td>
                <td className="py-2 px-3 text-right text-green-400">+{s.assumedEarningsGrowth}%</td>
                <td className="py-2 px-3 text-right text-slate-300">{s.resultingNiftyLevel?.toLocaleString()}</td>
                <td className={`py-2 px-3 text-right font-medium ${zoneColor(s.resultingPe)}`}>{s.resultingPe.toFixed(1)}</td>
                <td className={`py-2 px-3 capitalize ${zoneColor(s.resultingPe)}`}>{s.resultingPeZone.replace('_', ' ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Custom slider calculator */}
      <div className="border-t border-slate-800 pt-4">
        <h4 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">Custom Scenario</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs text-slate-500 block mb-1">
              Price Change: <span className={priceChange < 0 ? 'text-red-400' : 'text-green-400'}>{priceChange}%</span>
            </label>
            <input type="range" min={-30} max={10} value={priceChange}
              onChange={e => setPriceChange(Number(e.target.value))}
              className="w-full accent-blue-500" />
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">
              Earnings Growth: <span className="text-green-400">+{earningsGrowth}%</span>
            </label>
            <input type="range" min={0} max={25} value={earningsGrowth}
              onChange={e => setEarningsGrowth(Number(e.target.value))}
              className="w-full accent-blue-500" />
          </div>
        </div>
        <div className="flex items-center gap-6 bg-slate-800/50 rounded-lg p-4">
          <div>
            <div className="text-xs text-slate-500">Nifty Level</div>
            <div className="text-lg font-bold text-white">{custom.newLevel.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Resulting PE</div>
            <div className={`text-lg font-bold ${zoneColor(custom.newPe)}`}>{custom.newPe.toFixed(1)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Zone</div>
            <div className={`text-lg font-bold capitalize ${zoneColor(custom.newPe)}`}>{custom.zone}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
