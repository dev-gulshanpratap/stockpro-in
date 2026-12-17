import type { OHLCVBar, IndicatorData, PricePoint, PredictionResponse } from './types';
import { positive, round } from './quote';

const STEP = 300000;
export const horizons = [5, 10, 15, 30, 60, 120];
type Sample = { i: number; features: number[] };
const session = (time: number) => Math.floor((time + 19800000) / 86400000);
const quantile = (a: number[], p: number) => {
  const seq = a.slice().sort((x, y) => x - y);
  const t = p * (seq.length - 1),
    i = Math.floor(t);
  return seq[i] + (seq[Math.ceil(t)] - seq[i]) * (t - i);
};

// Non-parametric scenario estimated from similar historical five-minute bars.
// Bound ending indices before selecting neighbours. No future data enters a fit.
export function generatePrediction(
  symbol: string,
  bars: OHLCVBar[],
  ind: IndicatorData[],
  minutes: number,
  now = Date.now(),
): PredictionResponse {
  if (!horizons.includes(minutes) || ind.length !== bars.length)
    throw Error('Invalid horizon or indicator inputs');
  const steps = minutes / 5;
  const time = bars.map((b) => Date.parse(b.date));
  if (
    bars.some(
      (b, i) =>
        !positive(b.close) ||
        !Number.isFinite(time[i]) ||
        b.date !== ind[i].date ||
        (i > 0 && time[i] <= time[i - 1]),
    )
  )
    throw Error('Invalid market history');
  // Ignore an in-progress candle or a trailing standalone quote timestamp.
  const end = time.findLastIndex((t) => t + STEP <= now && t % STEP === 0);
  const features = (i: number): Sample | null => {
    const b = bars[i],
      d = ind[i];
    if (
      !b ||
      d.rsi == null ||
      d.ema_9 == null ||
      d.ema_21 == null ||
      d.macd_histogram == null ||
      time[i] - time[i - 3] !== 3 * STEP ||
      session(time[i]) !== session(time[i - 3])
    )
      return null;
    return {
      i,
      features: [
        (d.rsi - 50) / 20,
        (1000 * (d.ema_9 - d.ema_21)) / b.close,
        (1000 * d.macd_histogram) / b.close,
        1000 * (b.close / bars[i - 3].close - 1),
      ],
    };
  };
  const current = features(end);
  if (!current) throw Error('Insufficient recent candles');
  const pool: Sample[] = [];
  for (let i = 33; i + steps <= end; i++) {
    if (time[i + steps] - time[i] !== minutes * 60000 || session(time[i]) !== session(time[i + steps]))
      continue;
    const f = features(i);
    if (f) pool.push(f);
  }
  function nearest(x: Sample) {
    const candidates = pool
      .filter((s) => s.i + steps < x.i)
      .map((s) => ({ i: s.i, d: s.features.reduce((a, f, j) => a + (f - x.features[j]) ** 2, 0) }))
      .sort((a, b) => a.d - b.d);
    const chosen: number[] = [];
    for (const c of candidates) {
      if (chosen.every((i) => Math.abs(c.i - i) >= steps)) chosen.push(c.i);
      if (chosen.length === 30) break;
    }
    return chosen;
  }
  const move = (i: number, n = steps) => bars[i + n].close / bars[i].close - 1;
  const matches = nearest(current);
  if (matches.length < 15) throw Error('Too few comparable observations');
  const base = bars[end].close;
  const anchor = time[end] + STEP;
  const path: PricePoint[] = [];
  for (let n = 0; n <= steps; n++) {
    const returns = matches.map((i) => move(i, n));
    const price = (p: number) => round(base * (1 + quantile(returns, p)));
    path.push({
      timestamp: new Date(anchor + n * STEP).toISOString(),
      predicted_price: price(0.5),
      lower_bound: price(0.1),
      upper_bound: price(0.9),
      change_pct: round((price(0.5) / base - 1) * 100),
    });
  }
  const last = path[steps];
  const up = matches.filter((i) => move(i) > 0).length,
    down = matches.filter((i) => move(i) < 0).length;
  const score = (100 * Math.max(up, down)) / matches.length;
  const minute = (Math.floor(anchor / 60000) + 330) % 1440;
  const expires = anchor + minutes * 60000;
  const historyOnly = minute + minutes > 930 || now >= expires || now < anchor || now - anchor > 10 * 60000;
  const direction =
    historyOnly || score < 85 || last.change_pct === 0
      ? 'NEUTRAL'
      : last.change_pct > 0
        ? 'BULLISH'
        : 'BEARISH';
  const side = direction === 'BULLISH' ? 1 : direction === 'BEARISH' ? -1 : 0;
  const atr =
    bars.slice(end - 13, end + 1).reduce((sum, b, j) => {
      const prev = bars[end - 14 + j].close;
      return sum + Math.max(b.high - b.low, Math.abs(b.high - prev), Math.abs(b.low - prev));
    }, 0) / 14;
  // Evaluate historical targets on later, disjoint test windows using past labels only.
  let samples = 0,
    correct = 0,
    absolute = 0,
    squared = 0,
    baselineError = 0,
    matchedRange = 0,
    limit = end;
  for (let k = pool.length - 1; k >= 0 && samples < 60; k--) {
    const x = pool[k];
    if (x.i + steps > limit) continue;
    const fit = nearest(x);
    if (fit.length < 15) break;
    const predicted = quantile(
        fit.map((i) => move(i)),
        0.5,
      ),
      actual = move(x.i);
    const err = (predicted - actual) * bars[x.i].close;
    absolute += Math.abs(err);
    baselineError += Math.abs(actual * bars[x.i].close);
    const returns = fit.map((i) => move(i));
    matchedRange += Number(actual >= quantile(returns, 0.1) && actual <= quantile(returns, 0.9));
    squared += err * err;
    correct += Number(Math.sign(predicted) === Math.sign(actual));
    samples++;
    limit = x.i;
  }
  const valid = samples >= 20;
  const label = historyOnly
    ? 'Historical view. This window is stale or goes beyond the regular session.'
    : side
      ? 'Pattern agreement reached the 85/100 paper simulation threshold.'
      : 'WAIT. The direction filter did not pass.';
  const risk = round(atr * Math.sqrt(steps));
  return {
    symbol,
    current_price: base,
    horizon_minutes: minutes,
    as_of: new Date(anchor).toISOString(),
    generated_at: new Date(now).toISOString(),
    history_only: historyOnly,
    trajectory: path,
    signal: {
      direction,
      strength: round(score),
      confidence: round(score),
      atr: round(atr),
      support_level: Math.min(...bars.slice(end - 19, end + 1).map((b) => b.low)),
      resistance_level: Math.max(...bars.slice(end - 19, end + 1).map((b) => b.high)),
      ...(side && risk > 0
        ? {
            stop_loss: round(base - side * risk),
            target_1: round(base + side * risk * 1.5),
            target_2: round(base + side * risk * 2.5),
          }
        : {}),
    },
    metrics: {
      model_name: 'Historical neighbours · 5m',
      matches: matches.length,
      samples,
      baseline_mae: valid ? round(baselineError / samples) : null,
      coverage: valid ? round((100 * matchedRange) / samples) : null,
      mae: valid ? round(absolute / samples) : null,
      rmse: valid ? round(Math.sqrt(squared / samples)) : null,
      directional_accuracy: valid ? round((100 * correct) / samples) : null,
    },
    analysis_summary:
      label +
      ' ' +
      up +
      ' up, ' +
      down +
      ' down and ' +
      (matches.length - up - down) +
      ' flat across ' +
      matches.length +
      ' similar periods.',
  };
}
