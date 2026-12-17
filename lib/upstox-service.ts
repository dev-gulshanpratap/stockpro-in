import upstoxMap from './upstox-map.json';
import type { StockSummary } from './types';

function getUpstoxToken(): string {
  return process.env.UPSTOX_ACCESS_TOKEN || '';
}

// 2-second in-memory quote cache for sub-second performance
const quoteCache = new Map<string, { data: any; expires: number }>();

export function getInstrumentKey(ticker: string): string | null {
  const map = upstoxMap as Record<string, string>;
  const cleanTicker = ticker.toUpperCase().replace(/\.NS$|\.BO$/, '');
  return map[ticker] || map[cleanTicker] || map[cleanTicker + '.NS'] || null;
}

export async function fetchUpstoxQuote(ticker: string): Promise<any | null> {
  const token = getUpstoxToken();
  if (!token) return null;

  const instrumentKey = getInstrumentKey(ticker);
  if (!instrumentKey) return null;

  const now = Date.now();
  const cached = quoteCache.get(instrumentKey);
  if (cached && now < cached.expires) {
    return cached.data;
  }

  try {
    const res = await fetch(
      `https://api.upstox.com/v2/market-quote/quotes?instrument_key=${encodeURIComponent(instrumentKey)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    if (json.status !== 'success' || !json.data) return null;

    const keys = Object.keys(json.data);
    if (keys.length === 0) return null;

    const quoteData = json.data[keys[0]];
    quoteCache.set(instrumentKey, { data: quoteData, expires: now + 2000 });
    return quoteData;
  } catch (err) {
    return null;
  }
}

export async function getUpstoxIndices(): Promise<any[] | null> {
  const token = getUpstoxToken();
  if (!token) return null;

  const indicesKeys = [
    'NSE_INDEX|Nifty 50',
    'NSE_INDEX|Nifty Bank',
    'NSE_INDEX|Nifty Fin Service',
    'NSE_INDEX|NIFTY MID SELECT',
  ];

  try {
    const res = await fetch(
      `https://api.upstox.com/v2/market-quote/quotes?instrument_key=${indicesKeys.join(',')}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    if (json.status !== 'success' || !json.data) return null;

    const result: any[] = [];
    const indexNameMap: Record<string, { symbol: string; name: string }> = {
      'NSE_INDEX:Nifty 50': { symbol: '^NSEI', name: 'NIFTY 50' },
      'NSE_INDEX:Nifty Bank': { symbol: '^NSEBANK', name: 'BANK NIFTY' },
      'NSE_INDEX:Nifty Fin Service': { symbol: 'NIFTY_FIN_SERVICE.NS', name: 'FINNIFTY' },
      'NSE_INDEX:NIFTY MID SELECT': { symbol: '^NSEMDCP50', name: 'MIDCAP NIFTY' },
    };

    for (const [key, val] of Object.entries(json.data as Record<string, any>)) {
      const meta = indexNameMap[key];
      if (!meta) continue;

      const currentPrice = val.last_price || 0;
      const prevClose = val.ohlc?.close || currentPrice;
      const change = val.net_change ?? (currentPrice - prevClose);
      const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;

      result.push({
        symbol: meta.symbol,
        name: meta.name,
        current_price: round(currentPrice),
        previous_close: round(prevClose),
        change: round(change),
        change_pct: round(changePct),
        high: round(val.ohlc?.high || currentPrice),
        low: round(val.ohlc?.low || currentPrice),
        open: round(val.ohlc?.open || currentPrice),
        source: 'UPSTOX_LIVE',
      });
    }

    return result.length > 0 ? result : null;
  } catch (err) {
    return null;
  }
}

const round = (num: number) => Math.round(num * 100) / 100;
