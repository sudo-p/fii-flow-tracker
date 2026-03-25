import { useState, useEffect } from 'react';
import { fetchVarunWeights, updateVarunSettings } from '../../lib/api';
import type { VarunWeights } from '../../../../shared/types';

const WEIGHT_LABELS: Record<keyof VarunWeights, { label: string; desc: string }> = {
  peWeight: { label: 'PE Score', desc: 'Primary indicator — PE ratio zone weight' },
  mcapGdpWeight: { label: 'MCap/GDP', desc: 'Buffett indicator weight' },
  trendWeight: { label: 'Trend', desc: 'Swing high/low trend detection weight' },
  peVsBondWeight: { label: 'PE vs Bond', desc: 'Equity earnings yield vs bond yield weight' },
  earningsWeight: { label: 'Earnings', desc: 'Earnings growth modifier weight' },
  sentimentWeight: { label: 'Sentiment', desc: 'IPO frenzy / panic selling weight' },
};

interface Props {
  onUpdate: () => void;
}

export default function WeightSettings({ onUpdate }: Props) {
  const [weights, setWeights] = useState<VarunWeights>({
    peWeight: 1, mcapGdpWeight: 1, trendWeight: 1,
    peVsBondWeight: 1, earningsWeight: 1, sentimentWeight: 1,
  });
  const [sentimentFlags, setSentimentFlags] = useState({ hasRecordIpo: false, ipoFrenzy: false });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    fetchVarunWeights().then(w => setWeights(w)).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateVarunSettings({
        weights,
        hasRecordIpo: sentimentFlags.hasRecordIpo,
        ipoFrenzy: sentimentFlags.ipoFrenzy,
      });
      onUpdate();
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setWeights({
      peWeight: 1, mcapGdpWeight: 1, trendWeight: 1,
      peVsBondWeight: 1, earningsWeight: 1, sentimentWeight: 1,
    });
    setSentimentFlags({ hasRecordIpo: false, ipoFrenzy: false });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full"
      >
        <h3 className="text-lg font-semibold text-white">Signal Settings & Weights</h3>
        <span className="text-slate-400 text-sm">{expanded ? '▲ Collapse' : '▼ Expand'}</span>
      </button>

      {expanded && (
        <div className="mt-4 space-y-4">
          {/* Weight sliders */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(WEIGHT_LABELS) as (keyof VarunWeights)[]).map(key => (
              <div key={key} className="bg-slate-800/50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-300">{WEIGHT_LABELS[key].label}</span>
                  <span className={`text-sm font-bold ${
                    weights[key] > 1 ? 'text-blue-400' : weights[key] < 1 ? 'text-orange-400' : 'text-slate-400'
                  }`}>
                    {weights[key].toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range" min={0} max={2} step={0.1}
                  value={weights[key]}
                  onChange={e => setWeights({ ...weights, [key]: parseFloat(e.target.value) })}
                  className="w-full accent-blue-500"
                />
                <div className="text-xs text-slate-600 mt-1">{WEIGHT_LABELS[key].desc}</div>
              </div>
            ))}
          </div>

          {/* Sentiment flags */}
          <div className="border-t border-slate-800 pt-4">
            <h4 className="text-sm font-medium text-slate-400 mb-3">Sentiment Flags</h4>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sentimentFlags.hasRecordIpo}
                  onChange={e => setSentimentFlags({ ...sentimentFlags, hasRecordIpo: e.target.checked })}
                  className="accent-red-500"
                />
                Record IPO recently (-1 sentiment)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sentimentFlags.ipoFrenzy}
                  onChange={e => setSentimentFlags({ ...sentimentFlags, ipoFrenzy: e.target.checked })}
                  className="accent-red-500"
                />
                IPO Frenzy active (-1 sentiment)
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                saving ? 'bg-slate-700 text-slate-400' : 'bg-blue-600 text-white hover:bg-blue-500'
              }`}
            >
              {saving ? 'Recomputing...' : 'Apply & Recompute Signal'}
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Reset to Defaults
            </button>
          </div>

          <p className="text-xs text-slate-600">
            Weights multiply each score component. Default is 1.0x. Set to 0 to disable a component, 2.0 to double its influence.
            Changes recompute the signal immediately.
          </p>
        </div>
      )}
    </div>
  );
}
