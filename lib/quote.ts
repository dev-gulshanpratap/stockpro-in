import type { StockSummary } from './types';
export const round = (n: number) => Math.round(n * 100) / 100;
export function positive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}
export function quoteNumbers(last: number, close: number) {
  if (!positive(last) || !positive(close) || round(close) <= 0 || round(last) <= 0)
    throw new Error('Incomplete quote');
  const ltp = round(last),
    prev = round(close);
  const change = round(ltp - prev);
  return {
    current_price: ltp,
    previous_close: prev,
    day_change: change,
    day_change_pct: round((100 * change) / prev),
  };
}
export function fromUpstox(q: any, symbol: string, name: string, session: string): StockSummary | null {
  if (!positive(q?.last_price) || round(q.last_price) <= 0) return null;
  // V3 distinguishes the previous session from the current candle's close.
  const prev = positive(q.prev_close_price)
    ? q.prev_close_price
    : Number.isFinite(q.net_change)
      ? round(q.last_price - q.net_change)
      : null;
  if (
    !positive(prev) ||
    round(prev) <= 0 ||
    (Number.isFinite(q.net_change) && Math.abs(round(q.last_price - prev) - round(q.net_change)) > 0.011)
  )
    return null;
  const tradeTime = Number(q.last_trade_time);
  const asOf = /^\d{13}$/.test(String(q.timestamp)) ? Number(q.timestamp) : Date.parse(q.timestamp);
  const val = (v: unknown) => (positive(v) ? round(v) : 0);
  return {
    symbol,
    name,
    currency: 'INR',
    ...quoteNumbers(q.last_price, prev),
    market_cap: null,
    pe_ratio: null,
    week_52_high: val(q.year_high),
    week_52_low: val(q.year_low),
    volume: val(q.volume),
    avg_volume: 0,
    open_price: val(q.ohlc?.open),
    day_high: val(q.ohlc?.high),
    day_low: val(q.ohlc?.low),
    market_status: session,
    feed_source: 'Upstox',
    quoted_at: positive(asOf) ? asOf : 0,
    traded_at: positive(tradeTime) ? tradeTime : 0,
    bid_qty: val(q.total_buy_quantity),
    ask_qty: val(q.total_sell_quantity),
  };
}
export function feedState(q: StockSummary | null, enabled: boolean, failed: boolean, now = Date.now()) {
  if (!enabled) return 'Paused';
  if (failed) return 'Update failed';
  if (!q) return 'Waiting';
  if (q.stale) return 'Cached';
  if (q.market_status !== 'open') return q.market_status === 'pre-market' ? 'Pre-market' : 'Closed';
  if (q.feed_source !== 'Upstox') return 'Delayed';
  const tick = now - (q.traded_at || 0),
    age = now - (q.quoted_at || 0);
  return tick >= 0 && tick <= 60000 && age >= 0 && age <= 15000 ? 'Live' : 'Delayed';
}
export function ist(ms?: number) {
  return ms && Number.isFinite(ms)
    ? new Date(ms).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }) + ' IST'
    : 'Time unavailable';
}

// Never send incomplete batch rows into price and percentage formatters.
export function watchRows(value: unknown): StockSummary[] {
  if (!Array.isArray(value)) throw Error('Invalid watchlist response');
  return value.filter(
    (q) =>
      q &&
      typeof q.symbol === 'string' &&
      positive(q.current_price) &&
      Number.isFinite(q.day_change) &&
      Number.isFinite(q.day_change_pct),
  );
}
