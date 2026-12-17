import { positive, quoteNumbers } from './quote';
import { INDIAN_STOCKS, MARKET_INDICES } from './stocks-db';
import type { SearchResult, StockSummary, HistoryResponse, OHLCVBar } from './types';

export function normalizeTicker(ticker: string): string {
  let sym = ticker.toUpperCase().trim();
  if (sym === 'ZOMATO' || sym === 'ZOMATO.NS' || sym === 'ZOMATO.BO') {
    return sym.endsWith('.BO') ? 'ETERNAL.BO' : 'ETERNAL.NS';
  }
  if (!/^[A-Z0-9^&_.-]{1,48}$/.test(sym)) throw new Error('Invalid ticker');
  if (!sym.endsWith('.NS') && !sym.endsWith('.BO') && !sym.startsWith('^')) {
    sym += '.NS';
  }
  return sym;
}

export function getMarketStatus(): 'open' | 'closed' | 'pre-market' {
  // Indian Standard Time (IST) is UTC+5:30
  const istDate = new Date(Date.now() + 330 * 60000);
  const day = istDate.getUTCDay();
  // Saturday = 6, Sunday = 0
  if (day === 0 || day === 6) {
    return 'closed';
  }

  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const totalMins = hours * 60 + minutes;

  // Pre-market: 09:00 to 09:15
  if (totalMins >= 540 && totalMins < 555) {
    return 'pre-market';
  }

  // Market open: 09:15 to 15:30
  if (totalMins >= 555 && totalMins < 930) {
    return 'open';
  }

  return 'closed';
}

const YAHOO_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
};

const serverChartCache = new Map<string, { data: any; timestamp: number }>();
async function fetchWithFallback(url1: string, url2: string) {
  for (const url of [url1, url2]) {
    try {
      const r = await fetch(url, {
        headers: YAHOO_HEADERS,
        cache: 'no-store',
        signal: AbortSignal.timeout(3200),
      });
      if (r.ok) {
        const payload = await r.json();
        if (payload?.chart?.result?.length) return payload;
      }
    } catch {
      /* Try the other Yahoo host on a transport failure. */
    }
  }
  return null;
}

export async function fetchRawChart(ticker: string, period = '1y', interval = '1d') {
  const sym = normalizeTicker(ticker);
  if (
    !['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y'].includes(period) ||
    !['1m', '5m', '15m', '30m', '1h', '1d'].includes(interval)
  )
    throw new Error('Invalid range');
  const cacheKey = `${sym}_${period}_${interval}`;

  // Check server cache (fresh for 30s)
  const cached = serverChartCache.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < 30000) {
    return { sym, result: cached.data, fetched: cached.timestamp, stale: false };
  }

  // Map periods to valid Yahoo ranges
  let range = period;
  let validInterval = interval;
  if (period === '1d' && interval === '1d') validInterval = '5m';

  const queryPath = `/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${validInterval}&includePrePost=false`;
  const url1 = `https://query1.finance.yahoo.com${queryPath}`;
  const url2 = `https://query2.finance.yahoo.com${queryPath}`;

  let json = await fetchWithFallback(url1, url2);

  const result = json?.chart?.result?.[0];

  if (result) {
    if (serverChartCache.size >= 256) serverChartCache.delete(serverChartCache.keys().next().value!);
    serverChartCache.set(cacheKey, { data: result, timestamp: now });
    return { sym, result, fetched: now, stale: false };
  }

  if (cached && now - cached.timestamp < 300000)
    return { sym, result: cached.data, fetched: cached.timestamp, stale: true };

  throw new Error(`Market data temporarily unavailable for ${sym}`);
}

export async function getStockSummary(ticker: string): Promise<StockSummary> {
  const { sym, result, fetched, stale } = await fetchRawChart(ticker, '5d', '1d');
  const meta = result.meta;
  const candles = result.indicators?.quote?.[0];
  const current = meta.regularMarketPrice;
  const times: number[] = result.timestamp || [];
  const today = Number(meta.regularMarketTime) || times.at(-1);
  const day = (ts: number) => Math.floor((ts + 19800) / 86400);
  const idx = times.findIndex((t) => today && day(t) === day(today));
  const previous = times
    .map((t, i) => ({ t, close: candles?.close?.[i] }))
    .filter((x) => today && day(x.t) < day(today) && positive(x.close))
    .at(-1)?.close;
  const prev = positive(meta.previousClose) ? meta.previousClose : previous;
  const prices = quoteNumbers(current, prev);
  const open = idx >= 0 ? candles?.open?.[idx] : null;
  // Name resolution
  let name = meta.shortName || meta.longName || sym;
  const match = INDIAN_STOCKS.find((s) => s.symbol === sym);
  if (match) {
    name = match.name;
  }

  return {
    symbol: sym,
    name,
    currency: meta.currency || 'INR',
    ...prices,
    feed_source: 'Yahoo',
    traded_at: Number(meta.regularMarketTime) * 1000 || 0,
    quoted_at: fetched,
    stale,
    market_cap: meta.marketCap ?? null,
    pe_ratio: null,
    week_52_high: round(meta.fiftyTwoWeekHigh ?? 0),
    week_52_low: round(meta.fiftyTwoWeekLow ?? 0),
    volume: meta.regularMarketVolume ?? 0,
    avg_volume: 0,
    open_price: positive(open) ? round(open) : 0,
    day_high: round(meta.regularMarketDayHigh ?? 0),
    day_low: round(meta.regularMarketDayLow ?? 0),
    market_status: getMarketStatus(),
  };
}

export async function getStockHistory(
  ticker: string,
  period = '1y',
  interval = '1d',
): Promise<HistoryResponse> {
  const { sym, result, stale } = await fetchRawChart(ticker, period, interval);
  if (stale) throw new Error('History unavailable');
  const timestamps: number[] = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};

  const opens: (number | null)[] = quote.open || [];
  const highs: (number | null)[] = quote.high || [];
  const lows: (number | null)[] = quote.low || [];
  const closes: (number | null)[] = quote.close || [];
  const volumes: (number | null)[] = quote.volume || [];

  const bars: OHLCVBar[] = [];

  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    const open = opens[i],
      high = highs[i],
      low = lows[i];
    if (
      !positive(close) ||
      !positive(open) ||
      !positive(high) ||
      !positive(low) ||
      !positive(timestamps[i]) ||
      high < Math.max(open, close) ||
      low > Math.min(open, close)
    )
      continue;
    const minute = (Math.floor(timestamps[i] / 60) + 330) % 1440;
    if (interval !== '1d' && (minute < 555 || minute >= 930 || timestamps[i] % 60 !== 0)) continue;
    const volume = volumes[i] ?? 0;
    const date = new Date(timestamps[i] * 1000).toISOString();

    bars.push({
      date,
      open: round(open),
      high: round(high),
      low: round(low),
      close: round(close),
      volume: Math.round(volume),
    });
  }

  return {
    symbol: sym,
    period,
    interval,
    bars,
  };
}

export async function searchStocks(query: string): Promise<SearchResult[]> {
  const raw = query.trim().toLowerCase();
  const q = /^tatamotors(\.ns)?$/.test(raw) ? 'tata motors' : /^zomato(\.ns)?$/.test(raw) ? 'eternal' : raw;
  if (!q) return [];

  const results: SearchResult[] = [];
  const seen = new Set<string>();

  // Search the bundled directory first
  for (const s of INDIAN_STOCKS) {
    if (
      s.symbol.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.sector.toLowerCase().includes(q)
    ) {
      results.push({
        symbol: s.symbol,
        name: s.name,
        exchange: s.exchange,
        sector: s.sector,
      });
      seen.add(s.symbol);
    }
  }

  // 2. Query Yahoo search API if needed
  if (results.length < 15) {
    try {
      const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=20&newsCount=0`;
      const res = await fetch(url, {
        headers: YAHOO_HEADERS,
        signal: AbortSignal.timeout(2000),
        next: { revalidate: 300 },
      });
      if (res.ok) {
        const data = await res.json();
        for (const quote of data.quotes || []) {
          const sym = quote.symbol || '';
          if (!/^[A-Z0-9&_.-]{1,45}\.(NS|BO)$/.test(sym) || /^(ZOMATO|TATAMOTORS)\./.test(sym)) continue;
          if ((sym.endsWith('.NS') || sym.endsWith('.BO')) && !seen.has(sym)) {
            results.push({
              symbol: sym,
              name: quote.shortname || quote.longname || sym,
              exchange: sym.endsWith('.BO') ? 'BSE' : 'NSE',
              sector: quote.industry || quote.sector || 'Equities',
            });
            seen.add(sym);
          }
        }
      }
    } catch (e) {
      // Ignore network errors
    }
  }

  return results.slice(0, 20);
}

const round = (val: number) => Math.round(val * 100) / 100;
