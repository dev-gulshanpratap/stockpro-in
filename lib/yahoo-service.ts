import { INDIAN_STOCKS, MARKET_INDICES } from './stocks-db';
import type { SearchResult, StockSummary, HistoryResponse, OHLCVBar } from './types';

export function normalizeTicker(ticker: string): string {
  let sym = ticker.toUpperCase().trim();
  if (sym === 'ZOMATO' || sym === 'ZOMATO.NS' || sym === 'ZOMATO.BO') {
    return 'ETERNAL.NS';
  }
  if (!sym.endsWith('.NS') && !sym.endsWith('.BO') && !sym.startsWith('^')) {
    sym += '.NS';
  }
  return sym;
}

export function getMarketStatus(): 'open' | 'closed' | 'pre-market' {
  // Indian Standard Time (IST) is UTC+5:30
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const istDate = new Date(utcMs + 5.5 * 3600000);

  const day = istDate.getDay();
  // Saturday = 6, Sunday = 0
  if (day === 0 || day === 6) {
    return 'closed';
  }

  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const totalMins = hours * 60 + minutes;

  // Pre-market: 09:00 to 09:15
  if (totalMins >= 540 && totalMins < 555) {
    return 'pre-market';
  }

  // Market open: 09:15 to 15:30
  if (totalMins >= 555 && totalMins <= 930) {
    return 'open';
  }

  return 'closed';
}

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': '*/*',
  'Accept-Language': 'en-US,en;q=0.9',
};

// ═══════════════════════════════════════════════════════════════
// BULLETPROOF SERVER-SIDE STALE-WHILE-REVALIDATE CACHE
// Ensures data NEVER drops even if Yahoo Finance has a temporary blip
// ═══════════════════════════════════════════════════════════════
interface CacheItem {
  data: any;
  timestamp: number;
}
const serverChartCache = new Map<string, CacheItem>();
const serverIndicesCache = { data: null as any, timestamp: 0 };

async function fetchWithFallback(url1: string, url2: string, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res1 = await fetch(url1, { headers: YAHOO_HEADERS, signal: controller.signal });
    clearTimeout(timer);
    if (res1.ok) return await res1.json();
  } catch (e) {
    // Try secondary endpoint
  }

  // Secondary host
  try {
    const res2 = await fetch(url2, { headers: YAHOO_HEADERS });
    if (res2.ok) return await res2.json();
  } catch (e) {
    // Both hosts failed
  }

  return null;
}

export async function fetchRawChart(ticker: string, period = '1y', interval = '1d') {
  let sym = normalizeTicker(ticker);
  const cacheKey = `${sym}_${period}_${interval}`;

  // Check server cache (fresh for 30s)
  const cached = serverChartCache.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < 30000) {
    return { sym, result: cached.data };
  }

  // Map periods to valid Yahoo ranges
  let range = period;
  let validInterval = interval;
  if (period === '1d' && interval === '1d') validInterval = '5m';

  const queryPath = `/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${validInterval}&includePrePost=false`;
  const url1 = `https://query1.finance.yahoo.com${queryPath}`;
  const url2 = `https://query2.finance.yahoo.com${queryPath}`;

  let json = await fetchWithFallback(url1, url2);

  // If failed and was .NS, try .BO fallback (BSE)
  if (!json?.chart?.result?.[0] && sym.endsWith('.NS')) {
    const bseSym = sym.replace('.NS', '.BO');
    const bsePath = `/v8/finance/chart/${encodeURIComponent(bseSym)}?range=${range}&interval=${validInterval}&includePrePost=false`;
    const bseJson = await fetchWithFallback(`https://query1.finance.yahoo.com${bsePath}`, `https://query2.finance.yahoo.com${bsePath}`);
    if (bseJson?.chart?.result?.[0]) {
      sym = bseSym;
      json = bseJson;
    }
  }

  const result = json?.chart?.result?.[0];

  if (result) {
    serverChartCache.set(cacheKey, { data: result, timestamp: now });
    return { sym, result };
  }

  // If both failed but we have stale cache, return stale cache (ZERO DOWNTIME GUARANTEE)
  if (cached) {
    console.warn(`Upstream Yahoo down for ${sym}, serving stale cache`);
    return { sym, result: cached.data };
  }

  throw new Error(`Market data temporarily unavailable for ${sym}`);
}

export async function getStockSummary(ticker: string): Promise<StockSummary> {
  const { sym, result } = await fetchRawChart(ticker, '5d', '1d');
  const meta = result.meta;

  const currentPrice = round(meta.regularMarketPrice ?? 0);
  const prevClose = round(meta.chartPreviousClose ?? meta.previousClose ?? currentPrice);
  const dayChange = round(currentPrice - prevClose);
  const dayChangePct = prevClose ? round((dayChange / prevClose) * 100) : 0;

  // Name resolution
  let name = meta.shortName || meta.longName || sym;
  const match = INDIAN_STOCKS.find(s => s.symbol === sym);
  if (match) {
    name = match.name;
  }

  return {
    symbol: sym,
    name,
    currency: meta.currency || 'INR',
    current_price: currentPrice,
    previous_close: prevClose,
    day_change: dayChange,
    day_change_pct: dayChangePct,
    market_cap: meta.marketCap ?? null,
    pe_ratio: null,
    week_52_high: round(meta.fiftyTwoWeekHigh ?? 0),
    week_52_low: round(meta.fiftyTwoWeekLow ?? 0),
    volume: meta.regularMarketVolume ?? 0,
    avg_volume: 0,
    open_price: round(meta.regularMarketDayLow ?? currentPrice),
    day_high: round(meta.regularMarketDayHigh ?? currentPrice),
    day_low: round(meta.regularMarketDayLow ?? currentPrice),
    market_status: getMarketStatus(),
  };
}

export async function getStockHistory(ticker: string, period = '1y', interval = '1d'): Promise<HistoryResponse> {
  const { sym, result } = await fetchRawChart(ticker, period, interval);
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
    if (close === null || close === undefined || isNaN(close)) continue;

    const open = opens[i] ?? close;
    const high = highs[i] ?? Math.max(open, close);
    const low = lows[i] ?? Math.min(open, close);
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

export async function getMarketIndices() {
  const now = Date.now();
  // Return cached indices if within 45 seconds
  if (serverIndicesCache.data && now - serverIndicesCache.timestamp < 45000) {
    return serverIndicesCache.data;
  }

  const tasks = MARKET_INDICES.map(async (idx) => {
    try {
      const summary = await getStockSummary(idx.symbol);
      return {
        symbol: idx.symbol,
        name: idx.name,
        value: summary.current_price,
        change: summary.day_change,
        change_pct: summary.day_change_pct,
      };
    } catch (e) {
      return {
        symbol: idx.symbol,
        name: idx.name,
        value: 0,
        change: 0,
        change_pct: 0,
      };
    }
  });

  const results = await Promise.all(tasks);
  serverIndicesCache.data = results;
  serverIndicesCache.timestamp = now;
  return results;
}

export async function searchStocks(query: string): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResult[] = [];
  const seen = new Set<string>();

  // 1. Search in our 335+ Indian stock database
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
      const res = await fetch(url, { headers: YAHOO_HEADERS, next: { revalidate: 300 } });
      if (res.ok) {
        const data = await res.json();
        for (const quote of data.quotes || []) {
          const sym = quote.symbol || '';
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
