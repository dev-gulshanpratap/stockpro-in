'use client';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { formatINR, formatPercent } from '@/lib/utils';
import { ist } from '@/lib/quote';
import type { PredictionResponse } from '@/lib/types';

export function PredictionPanel({
  prediction: p,
  loading,
  onGenerate,
  horizonMinutes,
}: {
  prediction: PredictionResponse | null;
  loading: boolean;
  onGenerate: () => void;
  horizonMinutes: number;
}) {
  const action = (
    <Button disabled={loading} onClick={onGenerate}>
      {loading ? 'Checking candles…' : p ? 'Refresh forecast' : 'Generate forecast'}
    </Button>
  );
  if (!p)
    return (
      <div className="panel forecast-start text-center space-y-4 py-10">
        <Sparkles className="mx-auto text-violet-300" size={34} />
        <h3 className="font-semibold text-xl">{horizonMinutes}-minute scenario</h3>
        <p className="text-sm text-muted-foreground">
          Compare recent five-minute candles with similar historical periods.
        </p>
        {action}
      </div>
    );
  const m = p.metrics,
    point = p.trajectory.at(-1)!;
  const data = p.trajectory.map((x) => ({
    ...x,
    time: new Date(x.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
      hour12: false,
    }),
  }));
  return (
    <div className="panel space-y-5">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <div>
          <h3 className="text-lg font-bold">
            {p.symbol} · {p.horizon_minutes} minutes {p.history_only ? '· Historical' : ''}
          </h3>
          <p className="text-xs text-muted-foreground">
            {p.source || 'Market'} candles · {ist(Date.parse(p.as_of))} · {formatINR(p.current_price)}
          </p>
        </div>
        {action}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          ['Adjusted forecast', formatINR(point.predicted_price)],
          ['Change', formatPercent(point.change_pct)],
          ['10th – 90th percentile', formatINR(point.lower_bound) + ' – ' + formatINR(point.upper_bound)],
          ['Pattern agreement', p.signal.strength + '/100'],
        ].map(([k, v]) => (
          <div key={k} className="bg-secondary/40 rounded-xl p-3">
            <span className="text-xs text-muted-foreground">{k}</span>
            <b className="block mt-1 tabular-nums">{v}</b>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {p.analysis_summary} Agreement counts similar past moves. It does not estimate a trade’s chance of
        winning.
      </p>
      <div className="h-60 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ right: 16, left: 0, top: 5 }}>
            <CartesianGrid stroke="#27364c" strokeDasharray="3 4" />
            <XAxis dataKey="time" fontSize={11} minTickGap={30} stroke="#98a9be" />
            <YAxis domain={['auto', 'auto']} width={72} fontSize={11} stroke="#98a9be" />
            <Tooltip
              contentStyle={{ background: '#102032', borderRadius: 10, border: '1px solid #38526b' }}
            />
            <ReferenceLine y={p.current_price} stroke="#94a3b8" strokeDasharray="3 3" />
            <Line
              dataKey="upper_bound"
              name="90th percentile"
              stroke="#60a5fa"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="lower_bound"
              name="10th percentile"
              stroke="#60a5fa"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="predicted_price"
              name="Adjusted forecast"
              stroke="#2dd4bf"
              strokeWidth={2.5}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">
        IST · The green line is the adjusted forecast. Blue lines show the adjusted spread. Beyond closing
        time the horizontal axis represents elapsed scenario minutes only.
      </p>
      <div className="border-t pt-4 text-sm space-y-2">
        <h4 className="font-semibold">Walk-forward evaluation · {m.samples} windows</h4>
        <div className="validation-strip">
          <strong className={m.validated ? 'gain' : 'text-amber-300'}>
            {m.validated ? 'Validation passed' : 'Paper signal held'}
          </strong>
          <span>
            {m.validated
              ? 'Lower MAE than unchanged prices and direction above 50%.'
              : 'Requires 20 windows, lower MAE than unchanged prices and direction above 50%.'}
          </span>
          {m.raw_mae != null && (
            <div>
              Original median MAE {formatINR(m.raw_mae)} · Adjusted MAE {formatINR(m.mae!)} · Current weight{' '}
              {Math.round(100 * (m.weight ?? 1))}%
            </div>
          )}
          <div>{m.model_name}</div>
          <small>
            Time of day, short-term movement and volatility are used when they reduced past error by more than
            2%. Each weight uses up to 24 earlier outcomes. The starting weight is 50%.
          </small>
        </div>
        {m.mae === null ? (
          <p>At least 20 test windows are needed to report accuracy.</p>
        ) : (
          <p>
            Direction {m.directional_accuracy}% · MAE {formatINR(m.mae)} · RMSE {formatINR(m.rmse!)}
          </p>
        )}
        {m.baseline_mae != null && (
          <p className="hint">
            Unchanged-price MAE {formatINR(m.baseline_mae)} · Actual close inside the adjusted range in{' '}
            {m.coverage}% of test windows.
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Each historical test uses earlier examples only. The model compares RSI, the EMA spread, MACD
          histogram and recent returns over roughly one month of five-minute bars. Accuracy covers all tested
          directions, including cases without a paper signal.
        </p>
      </div>
    </div>
  );
}
