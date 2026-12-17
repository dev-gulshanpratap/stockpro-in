import { getStockHistory } from './history';
import { istDate, schedule } from './sessions';
import { MARKET_INDICES } from './stocks-db';
import type { HistoryResponse, StockSummary } from './types';
import { quoteNumbers } from './quote';
export function lastIndexClose(h: HistoryResponse, now: number): StockSummary | null {
  const item = MARKET_INDICES.find((i) => i.symbol === h.symbol);
  if (!item || h.interval !== '1d') return null;
  const local = new Date(now + 19800000);
  const completed = h.bars.filter((b) => {
    const d = istDate(Date.parse(b.date));
    return (
      d < istDate(now) || (d === istDate(now) && local.getUTCHours() * 60 + local.getUTCMinutes() >= 930)
    );
  });
  const latest = completed.at(-1),
    previous = completed.at(-2);
  if (!latest || !previous || now - Date.parse(latest.date) > 8 * 86400000) return null;
  return {
    symbol: item.symbol,
    name: item.name,
    currency: 'INR',
    ...quoteNumbers(latest.close, previous.close),
    market_cap: null,
    pe_ratio: null,
    week_52_high: 0,
    week_52_low: 0,
    volume: latest.volume,
    avg_volume: 0,
    open_price: latest.open,
    day_high: latest.high,
    day_low: latest.low,
    market_status: schedule(now, h.symbol).status,
    feed_source: (h.source || 'Index') + ' · Daily close',
    quoted_at: Date.parse(latest.date),
    traded_at: 0,
  };
}
export async function indexClose(symbol: string) {
  if (!MARKET_INDICES.some((s) => s.symbol === symbol)) return null;
  try {
    return lastIndexClose(await getStockHistory(symbol, '5d', '1d'), Date.now());
  } catch {
    return null;
  }
}
