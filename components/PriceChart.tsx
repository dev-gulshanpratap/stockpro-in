'use client';

import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Line,
} from 'recharts';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { formatINR } from '@/lib/utils';
import type { OHLCVBar, IndicatorData } from '@/lib/types';

interface PriceChartProps {
  bars: OHLCVBar[];
  indicators: IndicatorData[];
  loading: boolean;
  period: string;
  interval: string;
  onPeriodChange: (p: string) => void;
  onIntervalChange: (i: string) => void;
}

const PERIODS = ['1d', '5d', '1mo', '3mo', '1y', '5y'];
const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

export function PriceChart({
  bars,
  indicators,
  loading,
  period,
  interval,
  onPeriodChange,
  onIntervalChange,
}: PriceChartProps) {
  const [activeOverlays, setActiveOverlays] = useState<string[]>([]);

  const toggleOverlay = (overlay: string) => {
    setActiveOverlays((prev) =>
      prev.includes(overlay) ? prev.filter((o) => o !== overlay) : [...prev, overlay],
    );
  };

  const data = useMemo(() => {
    if (!bars || !indicators) return [];
    return bars.map((bar, i) => {
      const ind = indicators.find((ind) => ind.date === bar.date) || {};
      return {
        ...bar,
        ...ind,
        displayDate: new Date(bar.date).toLocaleString('en-IN', {
          month: 'short',
          day: 'numeric',
          hour: interval !== '1d' ? '2-digit' : undefined,
          minute: interval !== '1d' ? '2-digit' : undefined,
        }),
      };
    });
  }, [bars, indicators, interval]);

  if (loading && !data.length) {
    return <Skeleton className="w-full h-[400px]" />;
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border p-3 rounded-md shadow-lg text-sm">
          <p className="font-medium text-foreground mb-2">{label}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span className="text-muted-foreground">
              O: <span className="text-foreground">{formatINR(payload[0].payload.open)}</span>
            </span>
            <span className="text-muted-foreground">
              H: <span className="text-foreground">{formatINR(payload[0].payload.high)}</span>
            </span>
            <span className="text-muted-foreground">
              L: <span className="text-foreground">{formatINR(payload[0].payload.low)}</span>
            </span>
            <span className="text-muted-foreground">
              C: <span className="text-foreground">{formatINR(payload[0].payload.close)}</span>
            </span>
            <span className="col-span-2 text-muted-foreground">
              Vol:{' '}
              <span className="text-foreground">{payload[0].payload.volume.toLocaleString('en-IN')}</span>
            </span>
            {activeOverlays.map((overlay) => {
              const val = payload[0].payload[overlay];
              return val ? (
                <span key={overlay} className="col-span-2 text-muted-foreground">
                  {overlay}: <span className="text-foreground">{formatINR(val)}</span>
                </span>
              ) : null;
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <div className="bg-muted p-1 rounded-md flex gap-1">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => onPeriodChange(p)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors ${period === p ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="bg-muted p-1 rounded-md flex gap-1">
            {INTERVALS.map((i) => {
              if ((period === '1y' || period === '5y') && i !== '1d') return null;
              return (
                <button
                  key={i}
                  onClick={() => onIntervalChange(i)}
                  className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors ${interval === i ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {i.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {['sma_20', 'ema_9', 'vwap', 'supertrend'].map((overlay) => (
            <Badge
              key={overlay}
              variant={activeOverlays.includes(overlay) ? 'default' : 'outline'}
              className="cursor-pointer text-[10px] uppercase"
              onClick={() => toggleOverlay(overlay)}
            >
              {overlay.replace('_', ' ')}
            </Badge>
          ))}
        </div>
      </div>

      <div className="h-[400px] w-full border rounded-lg p-4 bg-card">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="displayDate"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickLine={false}
              minTickGap={30}
            />
            <YAxis
              yAxisId="price"
              domain={['auto', 'auto']}
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={(v) => `₹${v}`}
              tickLine={false}
              axisLine={false}
            />
            <YAxis yAxisId="volume" orientation="right" domain={[0, 'dataMax * 4']} hide />
            <Tooltip content={<CustomTooltip />} />

            <Bar yAxisId="volume" dataKey="volume" fill="hsl(var(--muted-foreground))" opacity={0.3} />

            <Area
              yAxisId="price"
              type="monotone"
              dataKey="close"
              stroke="#3b82f6"
              fillOpacity={1}
              fill="url(#colorClose)"
              strokeWidth={2}
            />

            {activeOverlays.includes('sma_20') && (
              <Line
                yAxisId="price"
                type="monotone"
                dataKey="sma_20"
                stroke="#fbbf24"
                strokeWidth={1.5}
                dot={false}
              />
            )}
            {activeOverlays.includes('ema_9') && (
              <Line
                yAxisId="price"
                type="monotone"
                dataKey="ema_9"
                stroke="#a855f7"
                strokeWidth={1.5}
                dot={false}
              />
            )}
            {activeOverlays.includes('vwap') && (
              <Line
                yAxisId="price"
                type="monotone"
                dataKey="vwap"
                stroke="#ec4899"
                strokeWidth={1.5}
                dot={false}
              />
            )}
            {activeOverlays.includes('supertrend') && (
              <Line
                yAxisId="price"
                type="stepAfter"
                dataKey="supertrend"
                stroke="#22c55e"
                strokeWidth={1.5}
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
