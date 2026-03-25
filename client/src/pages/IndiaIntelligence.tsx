import { useVarunCurrent } from '../hooks/useVarunSignal';
import SignalBanner from '../components/varun/SignalBanner';
import ScoreBreakdown from '../components/varun/ScoreBreakdown';
import SignalCommentary from '../components/varun/SignalCommentary';
import NiftyChart from '../components/varun/NiftyChart';
import PEChart from '../components/varun/PEChart';
import McapGdpChart from '../components/varun/McapGdpChart';
import BondComparison from '../components/varun/BondComparison';
import FiiDiiChart from '../components/varun/FiiDiiChart';
import IndiaOverlayChart from '../components/varun/IndiaOverlayChart';
import SegmentTable from '../components/varun/SegmentTable';
import ScenarioCalc from '../components/varun/ScenarioCalc';
import SignalHistory from '../components/varun/SignalHistory';
import HistoricalContext from '../components/varun/HistoricalContext';
import WeightSettings from '../components/varun/WeightSettings';

export default function IndiaIntelligence() {
  const { data, loading, error, refetch } = useVarunCurrent();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-slate-500 text-lg">Loading India Intelligence...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-red-400 text-lg">Failed to load: {error ?? 'No data available'}</div>
      </div>
    );
  }

  const { signal, indicators, segments, scenarios, risks } = data;

  return (
    <div className="space-y-6">
      {/* Section 1: Signal Banner */}
      <SignalBanner signal={signal} />

      {/* Section 2: Score Breakdown */}
      <ScoreBreakdown signal={signal} />

      {/* Section 3: Signal Commentary — WHY this signal */}
      <SignalCommentary signal={signal} risks={risks} />

      {/* Section 4: Nifty 50 Price Action with rolling timeframe */}
      <NiftyChart />

      {/* Section 5: PE Chart with Zone Overlay */}
      <PEChart />

      {/* Section 6: Market Cap / GDP Chart */}
      <McapGdpChart />

      {/* Section 7: PE vs Bond Yield */}
      <BondComparison signal={signal} />

      {/* Section 8: FII vs DII Flows */}
      <FiiDiiChart />

      {/* Section 8b: India Macro Overlay — Cumulative FII + Nifty + Repo + PMI */}
      <IndiaOverlayChart />

      {/* Section 9: Segment Valuation Table */}
      <SegmentTable segments={segments} />

      {/* Section 10: Correction Scenario Calculator */}
      <ScenarioCalc scenarios={scenarios} indicators={indicators} />

      {/* Section 11: Signal History Timeline */}
      <SignalHistory />

      {/* Section 12: Historical Context Table */}
      <HistoricalContext signal={signal} />

      {/* Section 13: Weight Settings & Sentiment Flags */}
      <WeightSettings onUpdate={refetch} />

      {/* Disclaimer */}
      <div className="border-t border-slate-800 pt-4 pb-8">
        <p className="text-xs text-slate-600 text-center max-w-3xl mx-auto">
          This analysis uses the Varun Malhotra/FLIP framework for educational purposes only.
          It is NOT investment advice. The framework is a systematic approach to market analysis
          but cannot predict future market movements with certainty. Past performance of the framework
          does not guarantee future accuracy. Always consult a registered financial advisor
          (SEBI-registered in India) before making investment decisions. Your investment decisions
          are your own responsibility.
        </p>
      </div>
    </div>
  );
}
