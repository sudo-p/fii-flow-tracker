import type { FlowDataPoint, MarketId, ChartType } from '../types';
import FlowChart from './FlowChart';

interface CumulativeChartProps {
  data: Record<string, FlowDataPoint[]>;
  selectedMarkets: MarketId[];
  chartType: ChartType;
}

export default function CumulativeChart({ data, selectedMarkets, chartType }: CumulativeChartProps) {
  return (
    <FlowChart
      data={data}
      selectedMarkets={selectedMarkets}
      chartType={chartType}
      cumulative
      height={350}
    />
  );
}
