'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  ReferenceLine,
  Cell,
} from 'recharts';
import type { IndicatorData } from '@/lib/types';

interface IndicatorPanelProps {
  indicators: IndicatorData[];
}

export function IndicatorPanel({ indicators }: IndicatorPanelProps) {
  if (!indicators || indicators.length === 0) return null;

  const data = indicators.map((ind) => ({
    ...ind,
    displayDate: new Date(ind.date).toLocaleString('en-IN', { month: 'short', day: 'numeric' }),
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border p-2 rounded text-xs shadow-md">
          <p className="font-medium mb-1">{label}</p>
          {payload.map((p: any, i: number) => (
            <p key={i} style={{ color: p.color }}>
              {p.name}: {p.value !== undefined && p.value !== null ? p.value.toFixed(2) : 'N/A'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* RSI Chart */}
      <div className="h-[200px] border rounded-lg p-4 bg-card">
        <h4 className="text-xs font-semibold text-muted-foreground mb-2">Relative Strength Index (14)</h4>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="displayDate" hide />
            <YAxis
              domain={[0, 100]}
              stroke="hsl(var(--muted-foreground))"
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={70} stroke="hsl(var(--destructive))" strokeDasharray="3 3" />
            <ReferenceLine y={30} stroke="hsl(var(--primary))" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="rsi" stroke="#a855f7" strokeWidth={1.5} dot={false} name="RSI" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* MACD Chart */}
      <div className="h-[200px] border rounded-lg p-4 bg-card">
        <h4 className="text-xs font-semibold text-muted-foreground mb-2">MACD (12, 26, 9)</h4>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="displayDate" hide />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="macd_histogram" name="Histogram">
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={(entry.macd_histogram || 0) >= 0 ? '#22c55e' : '#ef4444'}
                />
              ))}
            </Bar>
            <Line
              type="monotone"
              dataKey="macd"
              stroke="#3b82f6"
              strokeWidth={1.5}
              dot={false}
              name="MACD"
            />
            <Line
              type="monotone"
              dataKey="macd_signal"
              stroke="#f97316"
              strokeWidth={1.5}
              dot={false}
              name="Signal"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
