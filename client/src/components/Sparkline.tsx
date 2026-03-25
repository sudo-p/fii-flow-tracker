import { ResponsiveContainer, AreaChart, Area } from 'recharts';

interface SparklineProps {
  data: number[];
  color?: string;
  height?: number;
}

export default function Sparkline({ data, color, height = 40 }: SparklineProps) {
  if (data.length === 0) return <div style={{ height }} className="bg-slate-800/50 rounded animate-pulse" />;

  const avg = data.reduce((a, b) => a + b, 0) / data.length;
  const sparkColor = color || (avg >= 0 ? '#22c55e' : '#ef4444');
  const chartData = data.map((value, i) => ({ i, value }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
        <defs>
          <linearGradient id={`sparkGrad-${sparkColor}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sparkColor} stopOpacity={0.3} />
            <stop offset="100%" stopColor={sparkColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="value"
          stroke={sparkColor}
          strokeWidth={1.5}
          fill={`url(#sparkGrad-${sparkColor})`}
          dot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
