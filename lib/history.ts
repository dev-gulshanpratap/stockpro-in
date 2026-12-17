import { getInstrumentKey, upstoxData } from './upstox-service';
import { getStockHistory as yahoo, normalizeTicker } from './yahoo-service';
import { positive, round } from './quote';
import type { HistoryResponse, OHLCVBar } from './types';
import { istDate, schedule } from './sessions';

const spans: Record<string, number> = {
  '1d': 9,
  '5d': 14,
  '1mo': 27,
  '3mo': 91,
  '6mo': 182,
  '1y': 365,
  '2y': 729,
  '5y': 1826,
};
const cache = new Map<string, { until: number; p: Promise<HistoryResponse> }>();
export function parseBars(raw: any[], interval: string, now = Date.now()) {
  const rows = new Map<string, OHLCVBar>();
  for (const r of raw) {
    if (!Array.isArray(r)) continue;
    const [stamp, o, h, l, c, v] = r,
      at = Date.parse(stamp);
    if (
      !Number.isFinite(at) ||
      at > now ||
      ![o, h, l, c].every(positive) ||
      l > Math.min(o, c) ||
      h < Math.max(o, c)
    )
      continue;
    const minute = (Math.floor(at / 60000) + 330) % 1440;
    if (interval !== '1d' && (minute < 555 || minute >= 930 || at % 60000)) continue;
    const date = new Date(at).toISOString();
    rows.set(interval === '1d' ? istDate(at) : date, {
      date,
      open: round(o),
      high: round(h),
      low: round(l),
      close: round(c),
      volume: Number.isFinite(v) && v >= 0 ? v : 0,
    });
  }
  return Array.from(rows.values()).sort((a, b) => a.date.localeCompare(b.date));
}
async function load(symbol: string, period: string, interval: string): Promise<HistoryResponse> {
  const key = getInstrumentKey(symbol);
  const now = Date.now(),
    today = istDate(now),
    from = istDate(now - spans[period] * 86400000);
  const daily = interval === '1d';
  const local = new Date(now + 19800000);
  const intraday = local.getUTCDay() % 6 !== 0 && local.getUTCHours() * 60 + local.getUTCMinutes() >= 555;
  if (
    key &&
    process.env.UPSTOX_ACCESS_TOKEN &&
    (daily || (interval === '1h' ? spans[period] <= 91 : spans[period] <= 27))
  ) {
    const suffix =
      encodeURIComponent(key) +
      '/' +
      (daily ? 'days/1' : interval === '1h' ? 'hours/1' : 'minutes/' + parseInt(interval));
    const [past, latest] = await Promise.all([
      upstoxData('v3/historical-candle/' + suffix + '/' + today + '/' + from),
      intraday ? upstoxData('v3/historical-candle/intraday/' + suffix) : null,
    ]);
    let bars = parseBars(
      [
        ...(Array.isArray(past?.candles) ? past.candles : []),
        ...(Array.isArray(latest?.candles) ? latest.candles : []),
      ],
      interval,
      now,
    );
    if (period === '1d' || period === '5d') {
      const dates = Array.from(new Set(bars.map((b) => istDate(Date.parse(b.date))))).slice(
        -parseInt(period),
      );
      bars = bars.filter((b) => dates.includes(istDate(Date.parse(b.date))));
    }
    const last = bars.at(-1),
      open = schedule(now, symbol).status === 'open';
    if (period !== '1d' && (!past?.candles?.length || bars.length < 2))
      return yahoo(symbol, period, interval);
    if (last && (period === '1d' || bars.length >= 2) && (!open || istDate(Date.parse(last.date)) === today))
      return { symbol, period, interval, bars, source: 'Upstox' };
    if (last && symbol === 'BSE-BANK.BO') return { symbol, period, interval, bars, source: 'Upstox' };
  }
  return yahoo(symbol, period, interval);
}
export async function getStockHistory(ticker: string, period = '1y', interval = '1d') {
  const symbol = normalizeTicker(ticker);
  if (!Object.hasOwn(spans, period) || !['1m', '5m', '15m', '30m', '1h', '1d'].includes(interval))
    throw Error('Invalid history');
  const id = [symbol, period, interval].join('/'),
    hit = cache.get(id);
  if (hit && hit.until > Date.now()) return hit.p;
  if (cache.size >= 100) cache.delete(cache.keys().next().value!);
  const p = load(symbol, period, interval).catch((e) => {
    cache.delete(id);
    throw e;
  });
  cache.set(id, {
    p,
    until: Date.now() + (schedule(Date.now(), symbol).status === 'closed' ? 120000 : 20000),
  });
  return p;
}
