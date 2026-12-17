import type { OHLCVBar, IndicatorData, PricePoint, PredictionResponse } from './types';
import { positive, round } from './quote';

const STEP = 300000;
export const horizons = [5, 10, 15, 30, 60, 120];
type Sample = { i: number; features: number[]; context: number[] };
const session = (time: number) => Math.floor((time + 19800000) / 86400000);
const quantile = (a: number[], p: number) => {
  const seq = a.slice().sort((x, y) => x - y);
  const t = p * (seq.length - 1),
    i = Math.floor(t);
  return seq[i] + (seq[Math.ceil(t)] - seq[i]) * (t - i);
};

// Fit only to disjoint outcomes known before the forecast origin.
// A small fixed weight grid reduces the effect of noisy historical medians.
export type Outcome = { raw: number; adjusted?: number; actual: number };
export function preferContext(rows: Outcome[]) {
  const recent = rows.slice(-24);
  if (recent.length < 8) return false;
  const loss = (variant: 'adjusted' | 'raw') =>
    recent.reduce((sum, r) => sum + Math.abs((r[variant] ?? r.raw) - r.actual), 0);
  return loss('adjusted') < loss('raw') * 0.98;
}
export function passesValidation(
  n: number,
  mae: number | null,
  baseline: number | null,
  accuracy: number | null,
) {
  return n >= 20 && mae != null && baseline != null && accuracy != null && mae < baseline && accuracy > 50;
}
export function pastWeight(rows: Outcome[]) {
  const recent = rows.slice(-24);
  if (recent.length < 8) return 0.5;
  const losses = [0.25, 0.5, 1].map((weight) => ({
    weight,
    loss: recent.reduce((sum, r) => sum + Math.abs(r.raw * weight - r.actual), 0),
  }));
  return losses.sort((a, b) => a.loss - b.loss)[0].weight;
}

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
        !positive(b.low) ||
        !positive(b.high) ||
        b.low > b.high ||
        !Number.isFinite(time[i]) ||
        b.date !== ind[i].date ||
        (i > 0 && time[i] <= time[i - 1]),
    )
  )
    throw Error('Invalid market history');
  // Ignore an in-progress candle or a trailing standalone quote timestamp.
  const inSession = (t: number) => {
    const minute = (t / 60000 + 330) % 1440;
    return t % STEP === 0 && minute >= 555 && minute < 930;
  };
  const end = time.findLastIndex((t) => t + STEP <= now && inSession(t));
  const features = (i: number): Sample | null => {
    const b = bars[i],
      d = ind[i];
    if (
      !b ||
      i < 3 ||
      !inSession(time[i]) ||
      !inSession(time[i - 3]) ||
      ![d.rsi, d.ema_9, d.ema_21, d.macd_histogram].every(Number.isFinite) ||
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
      context: [
        (((time[i] / 60000 + 330) % 1440) - 735) / 120,
        (b.close / bars[i - 1].close - 1) * 450,
        Math.log1p(
          bars.slice(i - 3, i + 1).reduce((n, row) => n + Math.abs(row.high - row.low) / row.close, 0) * 250,
        ),
      ],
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
    if (
      !inSession(time[i + steps]) ||
      time[i + steps] - time[i] !== minutes * 60000 ||
      session(time[i]) !== session(time[i + steps])
    )
      continue;
    const f = features(i);
    if (f) pool.push(f);
  }
  function nearest(x: Sample, context = false) {
    const candidates = pool
      .filter((s) => s.i + steps < x.i)
      .map((s) => ({
        i: s.i,
        d:
          s.features.reduce((a, f, j) => a + (f - x.features[j]) ** 2, 0) +
          (context ? s.context.reduce((a, f, j) => a + (f - x.context[j]) ** 2, 0) : 0),
      }))
      .sort((a, b) => a.d - b.d);
    const chosen: number[] = [];
    for (const c of candidates) {
      if (chosen.every((i) => Math.abs(c.i - i) >= steps)) chosen.push(c.i);
      if (chosen.length === 30) break;
    }
    return chosen;
  }
  const move = (i: number, n = steps) => bars[i + n].close / bars[i].close - 1;
  let matches = nearest(current);
  if (matches.length < 15) throw Error('Too few comparable observations');
  const base = bars[end].close;
  const anchor = time[end] + STEP;
  // Construct evaluation windows backwards, then simulate them forwards.
  // Never feed an outcome back into its own prediction.
  const windows: Sample[] = [];
  let limit = end;
  for (let k = pool.length - 1; k >= 0 && windows.length < 84; k--) {
    const x = pool[k];
    if (x.i + steps > limit) continue;
    windows.unshift(x);
    limit = x.i;
  }
  const prior: Outcome[] = [];
  const trials: { abs: number; sq: number; baseline: number; raw: number; range: number; hit: number }[] = [];
  for (const x of windows) {
    const fit = nearest(x);
    if (fit.length < 15) continue;
    const original = fit.map((i) => move(i));
    const contextFit = nearest(x, true);
    const comparable = contextFit.length >= 15 ? contextFit.map((i) => move(i)) : original;
    const useContext = preferContext(prior);
    const returns = useContext ? comparable : original;
    const raw = quantile(returns, 0.5);
    const w = pastWeight(useContext ? prior.map((r) => ({ ...r, raw: r.adjusted ?? r.raw })) : prior);
    const start = bars[x.i].close;
    const predicted = round(start * (1 + raw * w));
    const actual = bars[x.i + steps].close;
    const err = predicted - actual;
    const shift = raw * (w - 1);
    trials.push({
      abs: Math.abs(err),
      sq: err * err,
      baseline: Math.abs(start - actual),
      raw: Math.abs(round(start * (1 + quantile(original, 0.5))) - actual),
      range: Number(
        actual >= round(start * (1 + quantile(returns, 0.1) + shift)) &&
          actual <= round(start * (1 + quantile(returns, 0.9) + shift)),
      ),
      hit: Number(Math.sign(predicted - start) === Math.sign(actual - start)),
    });
    prior.push({ raw: quantile(original, 0.5), adjusted: quantile(comparable, 0.5), actual: move(x.i) });
  }
  const validation = trials.slice(-60);
  const samples = validation.length;
  const valid = samples >= 20;
  const mean = (field: keyof (typeof trials)[number]) =>
    valid ? round(validation.reduce((n, r) => n + r[field], 0) / samples) : null;
  const mae = mean('abs'),
    baseline = mean('baseline');
  const accuracy = valid ? round((100 * validation.reduce((n, r) => n + r.hit, 0)) / samples) : null;
  const validated = passesValidation(samples, mae, baseline, accuracy);
  const alternative = nearest(current, true);
  const context = alternative.length >= 15 && preferContext(prior);
  if (context) matches = alternative;
  const weight = pastWeight(context ? prior.map((r) => ({ ...r, raw: r.adjusted ?? r.raw })) : prior);
  const path: PricePoint[] = [];
  for (let n = 0; n <= steps; n++) {
    const returns = matches.map((i) => move(i, n));
    const shift = quantile(returns, 0.5) * (weight - 1);
    const price = (p: number) => Math.max(0.01, round(base * (1 + quantile(returns, p) + shift)));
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
    historyOnly || !validated || score < 85 || last.change_pct === 0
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
  const label = historyOnly
    ? 'Historical view. This window is stale or goes beyond the regular session.'
    : !validated
      ? 'WAIT. Validation needs at least 20 windows, lower error than the baseline and direction above 50%.'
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
      model_name: context ? 'Adaptive neighbours · time & volatility' : 'Adaptive neighbours · technicals',
      matches: matches.length,
      samples,
      weight,
      validated,
      mae,
      baseline_mae: baseline,
      raw_mae: mean('raw'),
      coverage: valid ? round((100 * validation.reduce((n, r) => n + r.range, 0)) / samples) : null,
      rmse: valid ? round(Math.sqrt(validation.reduce((n, r) => n + r.sq, 0) / samples)) : null,
      directional_accuracy: accuracy,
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
