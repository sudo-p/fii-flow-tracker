import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { FlowDataPoint, MarketId, ChartType } from '../types';
import { MARKETS } from '../types';
import { MARKET_COLORS } from './MarketSelector';

interface FlowChartProps {
  data: Record<string, FlowDataPoint[]>;
  selectedMarkets: MarketId[];
  chartType: ChartType;
  cumulative?: boolean;
  height?: number;
}

function formatUsdMillions(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}B`;
  if (abs >= 1) return `${sign}${Math.round(abs)}M`;
  return '0M';
}

export default function FlowChart({
  data,
  selectedMarkets,
  chartType,
  cumulative = false,
  height = 400,
}: FlowChartProps) {
  const chartData = useMemo(() => {
    // Collect all unique dates
    const dateSet = new Set<string>();
    for (const market of selectedMarkets) {
      const points = data[market] || [];
      points.forEach(p => dateSet.add(p.date));
    }
    const dates = Array.from(dateSet).sort();

    // Build cumulative sums if needed
    const cumulativeSums: Record<string, number> = {};

    return dates.map(date => {
      const row: Record<string, string | number | null> = { date };
      for (const market of selectedMarkets) {
        const points = data[market] || [];
        const point = points.find(p => p.date === date);
        const usdValue = point?.netFlowUsd ?? null;

        if (cumulative) {
          if (usdValue !== null) {
            cumulativeSums[market] = (cumulativeSums[market] || 0) + usdValue;
          }
          row[market] = cumulativeSums[market] !== undefined
            ? cumulativeSums[market] / 1e6
            : null;
        } else {
          row[market] = usdValue !== null ? usdValue / 1e6 : null;
        }
      }
      return row;
    });
  }, [data, selectedMarkets, cumulative]);

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center bg-slate-900 rounded-xl border border-slate-800" style={{ height }}>
        <p className="text-slate-500">No data available</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="date"
          stroke="#475569"
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickFormatter={(val: string) => {
            const d = new Date(val);
            return `${d.getDate()}/${d.getMonth() + 1}`;
          }}
          minTickGap={40}
        />
        <YAxis
          stroke="#475569"
          tick={{ fill: '#64748b', fontSize: 11 }}
          tickFormatter={formatUsdMillions}
          label={{
            value: cumulative ? 'Cumulative (USD M)' : 'Net Flow (USD M)',
            angle: -90,
            position: 'insideLeft',
            fill: '#64748b',
            fontSize: 11,
          }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#0f172a',
            border: '1px solid #334155',
            borderRadius: '8px',
            fontSize: 12,
          }}
          labelStyle={{ color: '#94a3b8' }}
          formatter={(value: number, name: string) => {
            const meta = MARKETS[name as MarketId];
            const label = meta ? `${meta.flag} ${meta.name}` : name;
            return [formatUsdMillions(value), label];
          }}
          labelFormatter={(label: string) => `Date: ${label}`}
        />
        <Legend
          formatter={(value: string) => {
            const meta = MARKETS[value as MarketId];
            return meta ? `${meta.flag} ${meta.name}` : value;
          }}
          wrapperStyle={{ fontSize: 12 }}
        />

        {selectedMarkets.map(market => {
          const color = MARKET_COLORS[market];
          if (chartType === 'area') {
            return (
              <Area
                key={market}
                type="monotone"
                dataKey={market}
                stroke={color}
                fill={color}
                fillOpacity={0.1}
                strokeWidth={2}
                dot={false}
                connectNulls
                isAnimationActive
                animationDuration={500}
              />
            );
          }
          if (chartType === 'bar') {
            return (
              <Bar
                key={market}
                dataKey={market}
                fill={color}
                fillOpacity={0.7}
                isAnimationActive
                animationDuration={500}
              />
            );
          }
          return (
            <Line
              key={market}
              type="monotone"
              dataKey={market}
              stroke={color}
              strokeWidth={2}
              dot={false}
              connectNulls
              isAnimationActive
              animationDuration={500}
            />
          );
        })}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
