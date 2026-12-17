import type { PredictionResponse, HistoryResponse } from './types';
import { positive, round } from './quote';
import { istDate } from './sessions';
export type Entry = {
  id: string;
  symbol: string;
  created: number;
  source: string;
  anchor: number;
  due: number;
  minutes: number;
  base: number;
  target: number;
  actual?: number;
  historical: boolean;
  signal: string;
};
export function capture(p: PredictionResponse): Entry {
  const anchor = Date.parse(p.as_of),
    due = anchor + 60000 * p.horizon_minutes,
    created = Date.parse(p.generated_at),
    target = p.trajectory.at(-1)!.predicted_price;
  if (![due, created, target, anchor, p.current_price].every(positive)) throw Error('Incomplete forecast');
  const historical = p.history_only || created >= due || created < anchor || istDate(anchor) !== istDate(due);
  return {
    id: [p.symbol, anchor, p.horizon_minutes, p.source].join('/'),
    symbol: p.symbol,
    source: p.source || 'Yahoo',
    created,
    anchor,
    due,
    minutes: p.horizon_minutes,
    base: p.current_price,
    target,
    historical,
    signal: p.signal.direction,
  };
}
export function settle(entries: Entry[], history: HistoryResponse, now: number) {
  if (history.interval !== '5m') return entries;
  const lookup = new Map(history.bars.map((b) => [Date.parse(b.date) + 300000, b.close]));
  return entries.map((r) => {
    if (
      r.historical ||
      r.actual !== undefined ||
      r.symbol !== history.symbol ||
      r.source !== history.source ||
      r.due > now ||
      r.created >= r.due
    )
      return r;
    const close = lookup.get(r.due);
    return positive(close) ? { ...r, actual: close } : r;
  });
}
export function hit(r: Entry) {
  return r.actual != null && Math.sign(r.target - r.base) === Math.sign(r.actual - r.base);
}
export function score(rows: Entry[]) {
  const done = rows.filter((x) => !x.historical && positive(x.actual)),
    correct = done.filter(hit).length;
  const mean = (fn: (r: Entry) => number) =>
    done.length ? round(done.reduce((v, r) => v + fn(r), 0) / done.length) : null;
  return {
    n: done.length,
    correct,
    accuracy: mean((r) => (hit(r) ? 100 : 0)),
    error: mean((r) => Math.abs(r.target - r.actual!)),
    baseline: mean((r) => Math.abs(r.base - r.actual!)),
  };
}
// Illustrative single-share round trip including costs on both sides.
export function simulation(netSide: 1 | -1, start: number, close: number, bps: number, qty = 1) {
  if (
    !positive(start) ||
    !positive(close) ||
    !Number.isSafeInteger(qty) ||
    qty <= 0 ||
    !Number.isFinite(bps) ||
    bps < 0 ||
    bps > 500
  )
    throw Error('Invalid simulation values');
  return round(qty * ((close - start) * netSide - ((close + start) * bps) / 10000));
}
